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

interface MetricsContextValue {
  // State
  isReady: boolean;
  isEnabled: boolean;
  dueCount: number;
  buckets: BucketCounts;
  averageMetric: number;
  totalWordsLearned: number;
  streak: StreakInfo;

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
  const [position, setPosition] = useState({ level: 1, lessonIndex: 0 });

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

  const value: MetricsContextValue = {
    isReady,
    isEnabled: enabled && Engine.isEnabled(),
    dueCount,
    buckets,
    averageMetric,
    totalWordsLearned,
    streak,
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
      updatePosition: async () => {},
      refreshStats: async () => {},
    };
  }

  return context;
}
