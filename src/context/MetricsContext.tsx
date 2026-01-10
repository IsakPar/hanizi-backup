/**
 * Metrics Context
 *
 * React context wrapper for the Smart Layer engine.
 * Provides learning metrics, SRS scheduling, and vocabulary tracking.
 *
 * FIXES FROM AUDIT:
 * - Added ErrorBoundary to prevent app crash if Smart Layer fails
 * - Graceful degradation when engine is disabled
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import * as Crypto from 'expo-crypto';
import * as Engine from '../services/metrics/engine';
import type { StrengthEvent, QueueItem } from '../services/metrics/types';

// ═══════════════════════════════════════════════════════════════════════════
// ERROR BOUNDARY
// ═══════════════════════════════════════════════════════════════════════════

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class MetricsErrorBoundary extends React.Component<
  { children: ReactNode; fallback: ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: ReactNode; fallback: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    if (__DEV__) {
      console.error('[MetricsErrorBoundary] Error caught:', error, errorInfo);
    }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

export interface RecordInput {
  targetId: string;
  targetType: 'word' | 'grammar';
  mode: 'flashcard' | 'quiz' | 'typing' | 'lesson' | 'tutor' | 'story';
  correct: boolean;
  durationMs: number;
  attempts?: number;
  weight?: number;
}

export interface BucketCounts {
  fresh: number;
  stable: number;
  weak: number;
  critical: number;
}

export interface StreakInfo {
  current: number;
  longest: number;
  lastActiveDate: string | null;
}

export interface MeaningfulInsights {
  /** Words with demonstrated retention (metric >= 70) */
  wordsMastered: number;
  /** Words practiced but not yet mastered */
  wordsInProgress: number;
  /** % of practiced words that are stable or better (>= 50) */
  retentionRate: number;
  /** Accuracy from last 7 days (correct / total) */
  recentAccuracy: number;
  /** Total practice events in last 7 days */
  recentEventCount: number;
  /** Whether we have enough data to show insights */
  hasEnoughData: boolean;
}

const DEFAULT_INSIGHTS: MeaningfulInsights = {
  wordsMastered: 0,
  wordsInProgress: 0,
  retentionRate: 0,
  recentAccuracy: 0,
  recentEventCount: 0,
  hasEnoughData: false,
};

export interface VocabVelocity {
  wordsLearned: number;
  wordsMastered: number;
  wordsDeclined: number;
  periodDays: number;
}

const DEFAULT_VELOCITY: VocabVelocity = {
  wordsLearned: 0,
  wordsMastered: 0,
  wordsDeclined: 0,
  periodDays: 7,
};

export interface SkillScores {
  vocab: number;
  grammar: number;
  reading: number;
  listening: number;
  speaking: number;
}

const DEFAULT_SKILLS: SkillScores = {
  vocab: 0,
  grammar: 0,
  reading: 0,
  listening: 0,
  speaking: 0,
};

export interface ConfusionPair {
  targetId: string;
  confusedWithId: string;
  count: number;
  lastOccurred: number;
}

export interface MasterySummary {
  assumedMastered: number;
  nearMastered: number;
  currentLevel: number;
  totalGaps: number;
  gapWords: string[];
}

const DEFAULT_MASTERY_SUMMARY: MasterySummary = {
  assumedMastered: 0,
  nearMastered: 0,
  currentLevel: 1,
  totalGaps: 0,
  gapWords: [],
};

// Re-export Monthly Wrapped types
export type {
  MonthlyStats,
  MonthlyWrap,
  MonthlyComparison,
} from '../services/metrics/engine';

interface MetricsContextValue {
  // State
  isReady: boolean;
  isEnabled: boolean;
  dueCount: number;
  buckets: BucketCounts;
  averageMetric: number;
  totalWordsLearned: number;
  streak: StreakInfo;
  insights: MeaningfulInsights;

  // NEW: Enhanced analytics
  velocity: VocabVelocity;
  skillScores: SkillScores;
  confusionPairs: ConfusionPair[];

  // User position
  currentLevel: number;
  currentLessonIndex: number;

  // Actions
  record: (input: RecordInput) => Promise<void>;
  recordEvent: (event: StrengthEvent) => Promise<void>;
  recordEvents: (events: StrengthEvent[]) => Promise<void>;
  getStrength: (targetId: string) => number;
  getStrengths: (targetIds: string[]) => Map<string, number>;
  getWeakWords: (limit?: number, minStrength?: number) => string[];
  getQueue: (maxItems?: number) => Promise<QueueItem[]>;
  getVocabDistribution: () => { critical: string[]; weak: string[]; stable: string[]; strong: string[] };

  // NEW: Fetch fresh data
  getVelocity: (days?: number) => Promise<VocabVelocity>;
  getSkills: (days?: number) => Promise<SkillScores>;
  getConfusions: (limit?: number) => Promise<ConfusionPair[]>;

  // NEW: Mastery + Gap Detection
  masterySummary: MasterySummary;
  getGapWords: () => string[];
  getAtRiskWords: () => string[];
  getMasterySummary: () => MasterySummary;
  clearWordGap: (targetId: string) => Promise<void>;
  getActivityHistory: (days?: number) => Promise<Engine.DailyActivity[]>;

  // NEW: Monthly Wrapped
  getMonthlyWrap: () => Promise<Engine.MonthlyWrap>;
  getMonthStats: (month: string) => Promise<Engine.MonthlyStats>;
  getActiveMonths: () => Promise<string[]>;

  // Position
  updatePosition: (level: number, lessonIndex: number) => Promise<void>;

  // Lifecycle
  refreshStats: () => Promise<void>;
}

const MetricsContext = createContext<MetricsContextValue | null>(null);

// ═══════════════════════════════════════════════════════════════════════════
// PROVIDER
// ═══════════════════════════════════════════════════════════════════════════

interface MetricsProviderProps {
  children: ReactNode;
  userId?: string;
  enabled?: boolean;
  debug?: boolean;
}

function MetricsProviderInner({
  children,
  userId,
  enabled = true,
  debug = false,
}: MetricsProviderProps) {
  const [isReady, setIsReady] = useState(false);
  const [dueCount, setDueCount] = useState(0);
  const [buckets, setBuckets] = useState<BucketCounts>({ fresh: 0, stable: 0, weak: 0, critical: 0 });
  const [averageMetric, setAverageMetric] = useState(0);
  const [totalWordsLearned, setTotalWordsLearned] = useState(0);
  const [streak, setStreak] = useState<StreakInfo>({ current: 0, longest: 0, lastActiveDate: null });
  const [insights, setInsights] = useState<MeaningfulInsights>(DEFAULT_INSIGHTS);
  const [position, setPosition] = useState({ level: 1, lessonIndex: 0 });

  // NEW: Enhanced analytics state
  const [velocity, setVelocity] = useState<VocabVelocity>(DEFAULT_VELOCITY);
  const [skillScores, setSkillScores] = useState<SkillScores>(DEFAULT_SKILLS);
  const [confusionPairs, setConfusionPairs] = useState<ConfusionPair[]>([]);
  const [masterySummary, setMasterySummary] = useState<MasterySummary>(DEFAULT_MASTERY_SUMMARY);

  // Initialize engine
  useEffect(() => {
    let mounted = true;

    const init = async () => {
      try {
        // Generate anonymous user ID if not provided
        const uid = userId || `anon_${Crypto.randomUUID()}`;

        await Engine.initialize(uid, { enabled, debug });

        if (!mounted) return;

        // Load initial stats
        const pos = Engine.getPosition();
        if (pos) {
          setPosition(pos);
        }

        setBuckets(Engine.getBuckets());
        setAverageMetric(Engine.getAverageMetric());
        setTotalWordsLearned(Engine.getTotalWordsLearned());

        const due = await Engine.getDueCount();
        setDueCount(due);

        const streakInfo = await Engine.getStreak();
        setStreak(streakInfo);

        // Load meaningful insights
        const insightsData = await Engine.getMeaningfulInsights();
        setInsights(insightsData);

        // Load enhanced analytics
        const velocityData = await Engine.getVocabVelocity(7);
        setVelocity(velocityData);

        const skillsData = await Engine.getSkillScores(30);
        setSkillScores(skillsData);

        const confusionsData = await Engine.getConfusionPairs(10);
        setConfusionPairs(confusionsData);

        // Load mastery summary
        const masterySummaryData = Engine.getMasterySummary();
        setMasterySummary(masterySummaryData);

        setIsReady(true);
      } catch (err) {
        if (__DEV__) {
          console.error('[MetricsContext] Initialization error:', err);
        }
        // Still mark as ready so app doesn't hang
        if (mounted) {
          setIsReady(true);
        }
      }
    };

    init();

    return () => {
      mounted = false;
    };
  }, [userId, enabled, debug]);

  // Refresh stats
  const refreshStats = useCallback(async () => {
    if (!Engine.isEnabled()) return;

    try {
      setBuckets(Engine.getBuckets());
      setAverageMetric(Engine.getAverageMetric());
      setTotalWordsLearned(Engine.getTotalWordsLearned());

      const due = await Engine.getDueCount();
      setDueCount(due);

      const streakInfo = await Engine.getStreak();
      setStreak(streakInfo);

      // Refresh meaningful insights
      const insightsData = await Engine.getMeaningfulInsights();
      setInsights(insightsData);

      // Refresh enhanced analytics
      const velocityData = await Engine.getVocabVelocity(7);
      setVelocity(velocityData);

      const skillsData = await Engine.getSkillScores(30);
      setSkillScores(skillsData);

      const confusionsData = await Engine.getConfusionPairs(10);
      setConfusionPairs(confusionsData);

      // Refresh mastery summary
      const masterySummaryData = Engine.getMasterySummary();
      setMasterySummary(masterySummaryData);
    } catch (err) {
      if (__DEV__) {
        console.error('[MetricsContext] refreshStats error:', err);
      }
    }
  }, []);

  // Record using old RecordInput format
  const record = useCallback(async (input: RecordInput) => {
    if (!Engine.isEnabled()) return;

    try {
      await Engine.recordPractice({
        targetId: input.targetId,
        targetType: input.targetType,
        mode: input.mode as Engine.PracticeMode,
        correct: input.correct,
        durationMs: input.durationMs,
        attempts: input.attempts,
        weight: input.weight,
      });

      // Refresh stats after recording
      await refreshStats();
    } catch (err) {
      if (__DEV__) {
        console.error('[MetricsContext] record error:', err);
      }
    }
  }, [refreshStats]);

  // Record using new StrengthEvent format
  const recordEvent = useCallback(async (event: StrengthEvent) => {
    if (!Engine.isEnabled()) return;

    try {
      await Engine.recordStrengthEvent(event);
      await refreshStats();
    } catch (err) {
      if (__DEV__) {
        console.error('[MetricsContext] recordEvent error:', err);
      }
    }
  }, [refreshStats]);

  // Batch record events
  const recordEvents = useCallback(async (events: StrengthEvent[]) => {
    if (!Engine.isEnabled() || events.length === 0) return;

    try {
      await Engine.recordStrengthEvents(events);
      await refreshStats();
    } catch (err) {
      if (__DEV__) {
        console.error('[MetricsContext] recordEvents error:', err);
      }
    }
  }, [refreshStats]);

  // Get strength for single target
  const getStrength = useCallback((targetId: string): number => {
    return Engine.getMetric(targetId);
  }, []);

  // Get strengths for multiple targets
  const getStrengths = useCallback((targetIds: string[]): Map<string, number> => {
    return Engine.getMetrics(targetIds);
  }, []);

  // Get weak words
  const getWeakWords = useCallback((limit = 10, minStrength = 50): string[] => {
    return Engine.getWeakestWords(limit, minStrength);
  }, []);

  // Get vocab distribution
  const getVocabDistribution = useCallback(() => {
    return Engine.getVocabDistribution();
  }, []);

  // Get study queue
  const getQueue = useCallback(async (maxItems = 20): Promise<QueueItem[]> => {
    if (!Engine.isEnabled()) return [];
    return Engine.getQueue(maxItems);
  }, []);

  // Update position
  const updatePositionFn = useCallback(async (level: number, lessonIndex: number) => {
    if (!Engine.isEnabled()) return;

    try {
      await Engine.updatePosition(level, lessonIndex);
      setPosition({ level, lessonIndex });
    } catch (err) {
      if (__DEV__) {
        console.error('[MetricsContext] updatePosition error:', err);
      }
    }
  }, []);

  // NEW: On-demand fetchers for fresh data
  const getVelocity = useCallback(async (days: number = 7): Promise<VocabVelocity> => {
    if (!Engine.isEnabled()) return DEFAULT_VELOCITY;
    try {
      return await Engine.getVocabVelocity(days);
    } catch (err) {
      if (__DEV__) console.error('[MetricsContext] getVelocity error:', err);
      return DEFAULT_VELOCITY;
    }
  }, []);

  const getSkills = useCallback(async (days: number = 30): Promise<SkillScores> => {
    if (!Engine.isEnabled()) return DEFAULT_SKILLS;
    try {
      return await Engine.getSkillScores(days);
    } catch (err) {
      if (__DEV__) console.error('[MetricsContext] getSkills error:', err);
      return DEFAULT_SKILLS;
    }
  }, []);

  const getConfusions = useCallback(async (limit: number = 10): Promise<ConfusionPair[]> => {
    if (!Engine.isEnabled()) return [];
    try {
      return await Engine.getConfusionPairs(limit);
    } catch (err) {
      if (__DEV__) console.error('[MetricsContext] getConfusions error:', err);
      return [];
    }
  }, []);

  // NEW: Mastery + Gap Detection functions
  const getGapWords = useCallback((): string[] => {
    if (!Engine.isEnabled()) return [];
    return Engine.getGapWords();
  }, []);

  const getAtRiskWords = useCallback((): string[] => {
    if (!Engine.isEnabled()) return [];
    return Engine.getAtRiskWords();
  }, []);

  const getMasterySummaryFn = useCallback((): MasterySummary => {
    if (!Engine.isEnabled()) return DEFAULT_MASTERY_SUMMARY;
    return Engine.getMasterySummary();
  }, []);

  const clearWordGap = useCallback(async (targetId: string): Promise<void> => {
    if (!Engine.isEnabled()) return;
    try {
      await Engine.clearGap(targetId);
      await refreshStats();
    } catch (err) {
      if (__DEV__) console.error('[MetricsContext] clearWordGap error:', err);
    }
  }, [refreshStats]);

  const getActivityHistory = useCallback(async (days: number = 30): Promise<Engine.DailyActivity[]> => {
    if (!Engine.isEnabled()) return [];
    try {
      return await Engine.getActivityHistory(days);
    } catch (err) {
      if (__DEV__) console.error('[MetricsContext] getActivityHistory error:', err);
      return [];
    }
  }, []);

  // NEW: Monthly Wrapped functions
  const getMonthlyWrap = useCallback(async (): Promise<Engine.MonthlyWrap> => {
    if (!Engine.isEnabled()) {
      return {
        current: {
          month: '',
          wordsLearned: 0,
          wordsMastered: 0,
          wordsReviewed: 0,
          totalPracticeEvents: 0,
          totalTimeMinutes: 0,
          longestStreak: 0,
          activeDays: 0,
          perfectWeeks: 0,
          averageAccuracy: 0,
          averageResponseMs: 0,
          fastestResponseMs: 0,
          vocabSnapshot: { critical: 0, weak: 0, stable: 0, strong: 0 },
          mostPracticedWord: null,
          mostImprovedWord: null,
          mostConfusedPair: null,
        },
        previous: null,
        comparison: null,
      };
    }
    try {
      return await Engine.getMonthlyWrap();
    } catch (err) {
      if (__DEV__) console.error('[MetricsContext] getMonthlyWrap error:', err);
      throw err;
    }
  }, []);

  const getMonthStats = useCallback(async (month: string): Promise<Engine.MonthlyStats> => {
    if (!Engine.isEnabled()) {
      return {
        month,
        wordsLearned: 0,
        wordsMastered: 0,
        wordsReviewed: 0,
        totalPracticeEvents: 0,
        totalTimeMinutes: 0,
        longestStreak: 0,
        activeDays: 0,
        perfectWeeks: 0,
        averageAccuracy: 0,
        averageResponseMs: 0,
        fastestResponseMs: 0,
        vocabSnapshot: { critical: 0, weak: 0, stable: 0, strong: 0 },
        mostPracticedWord: null,
        mostImprovedWord: null,
        mostConfusedPair: null,
      };
    }
    try {
      return await Engine.getMonthStats(month);
    } catch (err) {
      if (__DEV__) console.error('[MetricsContext] getMonthStats error:', err);
      throw err;
    }
  }, []);

  const getActiveMonths = useCallback(async (): Promise<string[]> => {
    if (!Engine.isEnabled()) return [];
    try {
      return await Engine.getActiveMonths();
    } catch (err) {
      if (__DEV__) console.error('[MetricsContext] getActiveMonths error:', err);
      return [];
    }
  }, []);

  const value: MetricsContextValue = {
    isReady,
    isEnabled: enabled && Engine.isEnabled(),
    dueCount,
    buckets,
    averageMetric,
    totalWordsLearned,
    streak,
    insights,

    // Enhanced analytics
    velocity,
    skillScores,
    confusionPairs,

    currentLevel: position.level,
    currentLessonIndex: position.lessonIndex,

    record,
    recordEvent,
    recordEvents,
    getStrength,
    getStrengths,
    getWeakWords,
    getVocabDistribution,
    getQueue,

    // On-demand fetchers
    getVelocity,
    getSkills,
    getConfusions,

    // Mastery + Gap Detection
    masterySummary,
    getGapWords,
    getAtRiskWords,
    getMasterySummary: getMasterySummaryFn,
    clearWordGap,
    getActivityHistory,

    // Monthly Wrapped
    getMonthlyWrap,
    getMonthStats,
    getActiveMonths,

    updatePosition: updatePositionFn,
    refreshStats,
  };

  return (
    <MetricsContext.Provider value={value}>
      {children}
    </MetricsContext.Provider>
  );
}

// Fallback component when error boundary catches
function MetricsFallback({ children }: { children: ReactNode }) {
  // Provide safe fallback values
  const fallbackValue: MetricsContextValue = {
    isReady: true,
    isEnabled: false,
    dueCount: 0,
    buckets: { fresh: 0, stable: 0, weak: 0, critical: 0 },
    averageMetric: 0,
    totalWordsLearned: 0,
    streak: { current: 0, longest: 0, lastActiveDate: null },
    insights: DEFAULT_INSIGHTS,
    velocity: DEFAULT_VELOCITY,
    skillScores: DEFAULT_SKILLS,
    confusionPairs: [],
    masterySummary: DEFAULT_MASTERY_SUMMARY,
    currentLevel: 1,
    currentLessonIndex: 0,

    record: async () => {},
    recordEvent: async () => {},
    recordEvents: async () => {},
    getStrength: () => 0,
    getStrengths: () => new Map(),
    getWeakWords: () => [],
    getVocabDistribution: () => ({ critical: [], weak: [], stable: [], strong: [] }),
    getQueue: async () => [],
    getVelocity: async () => DEFAULT_VELOCITY,
    getSkills: async () => DEFAULT_SKILLS,
    getConfusions: async () => [],
    getGapWords: () => [],
    getAtRiskWords: () => [],
    getMasterySummary: () => DEFAULT_MASTERY_SUMMARY,
    clearWordGap: async () => {},
    getActivityHistory: async () => [],
    getMonthlyWrap: async () => ({
      current: {
        month: '',
        wordsLearned: 0,
        wordsMastered: 0,
        wordsReviewed: 0,
        totalPracticeEvents: 0,
        totalTimeMinutes: 0,
        longestStreak: 0,
        activeDays: 0,
        perfectWeeks: 0,
        averageAccuracy: 0,
        averageResponseMs: 0,
        fastestResponseMs: 0,
        vocabSnapshot: { critical: 0, weak: 0, stable: 0, strong: 0 },
        mostPracticedWord: null,
        mostImprovedWord: null,
        mostConfusedPair: null,
      },
      previous: null,
      comparison: null,
    }),
    getMonthStats: async () => ({
      month: '',
      wordsLearned: 0,
      wordsMastered: 0,
      wordsReviewed: 0,
      totalPracticeEvents: 0,
      totalTimeMinutes: 0,
      longestStreak: 0,
      activeDays: 0,
      perfectWeeks: 0,
      averageAccuracy: 0,
      averageResponseMs: 0,
      fastestResponseMs: 0,
      vocabSnapshot: { critical: 0, weak: 0, stable: 0, strong: 0 },
      mostPracticedWord: null,
      mostImprovedWord: null,
      mostConfusedPair: null,
    }),
    getActiveMonths: async () => [],
    updatePosition: async () => {},
    refreshStats: async () => {},
  };

  return (
    <MetricsContext.Provider value={fallbackValue}>
      {children}
    </MetricsContext.Provider>
  );
}

// Wrapped provider with error boundary
export function MetricsProvider(props: MetricsProviderProps) {
  return (
    <MetricsErrorBoundary fallback={<MetricsFallback>{props.children}</MetricsFallback>}>
      <MetricsProviderInner {...props} />
    </MetricsErrorBoundary>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// HOOK
// ═══════════════════════════════════════════════════════════════════════════

export function useMetrics(): MetricsContextValue {
  const context = useContext(MetricsContext);

  if (!context) {
    // Return safe fallback if used outside provider
    return {
      isReady: true,
      isEnabled: false,
      dueCount: 0,
      buckets: { fresh: 0, stable: 0, weak: 0, critical: 0 },
      averageMetric: 0,
      totalWordsLearned: 0,
      streak: { current: 0, longest: 0, lastActiveDate: null },
      insights: DEFAULT_INSIGHTS,
      velocity: DEFAULT_VELOCITY,
      skillScores: DEFAULT_SKILLS,
      confusionPairs: [],
      masterySummary: DEFAULT_MASTERY_SUMMARY,
      currentLevel: 1,
      currentLessonIndex: 0,
      record: async () => {},
      recordEvent: async () => {},
      recordEvents: async () => {},
      getStrength: () => 0,
      getStrengths: () => new Map(),
      getWeakWords: () => [],
      getVocabDistribution: () => ({ critical: [], weak: [], stable: [], strong: [] }),
      getQueue: async () => [],
      getVelocity: async () => DEFAULT_VELOCITY,
      getSkills: async () => DEFAULT_SKILLS,
      getConfusions: async () => [],
      getGapWords: () => [],
      getAtRiskWords: () => [],
      getMasterySummary: () => DEFAULT_MASTERY_SUMMARY,
      clearWordGap: async () => {},
      getActivityHistory: async () => [],
      getMonthlyWrap: async () => ({
        current: {
          month: '',
          wordsLearned: 0,
          wordsMastered: 0,
          wordsReviewed: 0,
          totalPracticeEvents: 0,
          totalTimeMinutes: 0,
          longestStreak: 0,
          activeDays: 0,
          perfectWeeks: 0,
          averageAccuracy: 0,
          averageResponseMs: 0,
          fastestResponseMs: 0,
          vocabSnapshot: { critical: 0, weak: 0, stable: 0, strong: 0 },
          mostPracticedWord: null,
          mostImprovedWord: null,
          mostConfusedPair: null,
        },
        previous: null,
        comparison: null,
      }),
      getMonthStats: async () => ({
        month: '',
        wordsLearned: 0,
        wordsMastered: 0,
        wordsReviewed: 0,
        totalPracticeEvents: 0,
        totalTimeMinutes: 0,
        longestStreak: 0,
        activeDays: 0,
        perfectWeeks: 0,
        averageAccuracy: 0,
        averageResponseMs: 0,
        fastestResponseMs: 0,
        vocabSnapshot: { critical: 0, weak: 0, stable: 0, strong: 0 },
        mostPracticedWord: null,
        mostImprovedWord: null,
        mostConfusedPair: null,
      }),
      getActiveMonths: async () => [],
      updatePosition: async () => {},
      refreshStats: async () => {},
    };
  }

  return context;
}
