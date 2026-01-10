/**
 * useProfileStats Hook
 *
 * Aggregates all learning statistics for the Profile screen.
 * Pulls data from MetricsContext and provides computed helpers.
 */

import { useState, useEffect, useCallback } from 'react';
import { useMetrics } from '../context/MetricsContext';
import * as Engine from '../services/metrics/engine';

// Re-export types for convenience
export type { VocabVelocity, SkillScores, ConfusionPair, MasterySummary } from '../context/MetricsContext';
export type {
  DailyActivity,
  StreakInfo,
  BucketCounts,
  MeaningfulInsights,
  MonthlyStats,
  MonthlyWrap,
  MonthlyComparison,
  TrendData,
  WordInsight,
  SessionPattern,
  Milestone,
  PersonalRecords,
  JourneyMilestone,
  WordDifficulty,
  AllInsights,
} from '../services/metrics/engine';

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

export interface ProfileStats {
  // Loading state
  isLoading: boolean;

  // Core metrics (from useMetrics)
  retention: number;                    // 0-100 average strength
  dueCount: number;                     // Items due for review
  buckets: Engine.BucketCounts;         // Vocab distribution
  currentLevel: number;                 // HSK level

  // Extended stats
  streak: Engine.StreakInfo;            // Current & longest streak
  totalWords: number;                   // Total words ever learned
  insights: Engine.MeaningfulInsights;  // Meaningful learning insights
  velocity: {
    wordsLearned: number;
    wordsMastered: number;
    wordsDeclined: number;
    periodDays: number;
  };
  skills: {
    vocab: number;
    grammar: number;
    reading: number;
    listening: number;
    speaking: number;
  };
  confusionPairs: Array<{
    targetId: string;
    confusedWithId: string;
    count: number;
    lastOccurred: number;
  }>;
  activity: Engine.DailyActivity[];     // Last 30 days activity (for heatmap)

  // NEW: HSK Mastery + Gaps
  mastery: {
    assumedMastered: number;            // Words assumed mastered (lower HSK levels)
    nearMastered: number;               // Words with boost (1 level below)
    totalGaps: number;                  // Gap words needing attention
    gapWords: string[];                 // List of gap word IDs
    atRiskWords: string[];              // Words close to becoming gaps
  };

  // Computed helpers
  weakWordsCount: number;               // Words needing attention
  todayEvents: number;                  // Events practiced today
  todayDurationMinutes: number;         // Minutes practiced today
  strongestSkill: string | null;        // Best performing skill
  weakestSkill: string | null;          // Needs improvement

  // Monthly Wrapped
  monthlyWrap: Engine.MonthlyWrap | null;
  isLoadingWrap: boolean;

  // Past Summaries
  activeMonths: string[];  // Months with activity (YYYY-MM format)
  loadActiveMonths: () => Promise<void>;
  getPastMonthStats: (monthKey: string) => Promise<Engine.MonthlyStats>;

  // NEW: Advanced Insights
  trends: {
    learningSpeed: Engine.TrendData;
    retention: Engine.TrendData;
    responseTime: Engine.TrendData;
    accuracy: Engine.TrendData;
  } | null;
  wordInsights: {
    fastestRecall: Engine.WordInsight[];
    slowestRecall: Engine.WordInsight[];
    mostPracticed: Engine.WordInsight[];
    mostImproved: Engine.WordInsight[];
    needsAttention: Engine.WordInsight[];
  } | null;
  sessionPatterns: Engine.SessionPattern | null;
  milestones: Engine.Milestone[];
  personalRecords: Engine.PersonalRecords | null;
  journey: Engine.JourneyMilestone[];
  wordDifficulty: Engine.WordDifficulty[];

  // Actions
  refresh: () => Promise<void>;
  clearGap: (targetId: string) => Promise<void>;
  loadMonthlyWrap: () => Promise<void>;
  loadInsights: () => Promise<void>;
}

// HSK word counts per level (approximate)
const HSK_WORD_COUNTS: Record<number, number> = {
  1: 150,
  2: 150,
  3: 300,
  4: 600,
  5: 1300,
  6: 2500,
  7: 5000,
  8: 5000,
  9: 5000,
};

// ═══════════════════════════════════════════════════════════════════════════
// HOOK
// ═══════════════════════════════════════════════════════════════════════════

export function useProfileStats(): ProfileStats {
  const {
    isReady,
    averageMetric,
    dueCount,
    buckets,
    currentLevel,
    streak,
    totalWordsLearned,
    insights,
    velocity,
    skillScores,
    confusionPairs,
    masterySummary,
    getAtRiskWords,
    clearWordGap,
    refreshStats,
    getMonthlyWrap,
  } = useMetrics();

  const [isLoading, setIsLoading] = useState(true);
  const [activity, setActivity] = useState<Engine.DailyActivity[]>([]);
  const [atRiskWords, setAtRiskWords] = useState<string[]>([]);
  const [monthlyWrap, setMonthlyWrap] = useState<Engine.MonthlyWrap | null>(null);
  const [isLoadingWrap, setIsLoadingWrap] = useState(false);
  const [activeMonths, setActiveMonths] = useState<string[]>([]);

  // Advanced insights state
  const [trends, setTrends] = useState<ProfileStats['trends']>(null);
  const [wordInsights, setWordInsights] = useState<ProfileStats['wordInsights']>(null);
  const [sessionPatterns, setSessionPatterns] = useState<Engine.SessionPattern | null>(null);
  const [milestones, setMilestones] = useState<Engine.Milestone[]>([]);
  const [personalRecords, setPersonalRecords] = useState<Engine.PersonalRecords | null>(null);
  const [journey, setJourney] = useState<Engine.JourneyMilestone[]>([]);
  const [wordDifficulty, setWordDifficulty] = useState<Engine.WordDifficulty[]>([]);

  // Load activity history and at-risk words on mount
  useEffect(() => {
    let mounted = true;

    const loadData = async () => {
      if (!isReady) return;

      try {
        const [activityData, atRiskData] = await Promise.all([
          Engine.getActivityHistory(30),
          Promise.resolve(getAtRiskWords()),
        ]);

        if (mounted) {
          setActivity(activityData);
          setAtRiskWords(atRiskData);
          setIsLoading(false);
        }
      } catch (err) {
        if (__DEV__) {
          console.error('[useProfileStats] Error loading data:', err);
        }
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    loadData();

    return () => {
      mounted = false;
    };
  }, [isReady, getAtRiskWords]);

  // Refresh function
  const refresh = useCallback(async () => {
    setIsLoading(true);

    try {
      await refreshStats();
      const [activityData, atRiskData] = await Promise.all([
        Engine.getActivityHistory(30),
        Promise.resolve(getAtRiskWords()),
      ]);
      setActivity(activityData);
      setAtRiskWords(atRiskData);
    } catch (err) {
      if (__DEV__) {
        console.error('[useProfileStats] Error refreshing:', err);
      }
    } finally {
      setIsLoading(false);
    }
  }, [refreshStats, getAtRiskWords]);

  // Clear gap and refresh
  const clearGap = useCallback(async (targetId: string) => {
    await clearWordGap(targetId);
    await refresh();
  }, [clearWordGap, refresh]);

  // Load monthly wrapped (lazy - only when requested)
  const loadMonthlyWrap = useCallback(async () => {
    setIsLoadingWrap(true);
    try {
      const wrap = await getMonthlyWrap();
      setMonthlyWrap(wrap);
    } catch (err) {
      if (__DEV__) {
        console.error('[useProfileStats] Error loading monthly wrap:', err);
      }
    } finally {
      setIsLoadingWrap(false);
    }
  }, [getMonthlyWrap]);

  // Load active months for past summaries
  const loadActiveMonths = useCallback(async () => {
    try {
      const months = await Engine.getActiveMonths();
      setActiveMonths(months);
    } catch (err) {
      if (__DEV__) {
        console.error('[useProfileStats] Error loading active months:', err);
      }
    }
  }, []);

  // Get stats for a specific past month
  const getPastMonthStats = useCallback(async (monthKey: string): Promise<Engine.MonthlyStats> => {
    try {
      return await Engine.getMonthStats(monthKey);
    } catch (err) {
      if (__DEV__) {
        console.error('[useProfileStats] Error loading past month stats:', err);
      }
      // Return empty stats on error
      return {
        month: monthKey,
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
  }, []);

  // Load advanced insights (lazy - computationally expensive)
  const loadInsights = useCallback(async () => {
    try {
      const allInsights = await Engine.getAllInsights();

      setTrends(allInsights.trends);
      setWordInsights(allInsights.wordInsights);
      setSessionPatterns(allInsights.sessionPatterns);
      setMilestones(allInsights.milestones);
      setPersonalRecords(allInsights.records);
      setJourney(allInsights.journey);
      setWordDifficulty(allInsights.wordDifficulty);
    } catch (err) {
      if (__DEV__) {
        console.error('[useProfileStats] Error loading insights:', err);
      }
    }
  }, []);

  // Compute today's stats from activity
  const today = new Date().toISOString().split('T')[0];
  const todayActivity = activity.find((a) => a.date === today);
  const todayEvents = todayActivity?.eventCount ?? 0;
  const todayDurationMinutes = Math.round((todayActivity?.durationMs ?? 0) / 60000);

  // Count weak words
  const weakWordsCount = buckets.weak + buckets.critical;

  // Find strongest and weakest skills (with data)
  const skillEntries = Object.entries(skillScores).filter(([, v]) => v > 0) as Array<
    [string, number]
  >;
  let strongestSkill: string | null = null;
  let weakestSkill: string | null = null;

  if (skillEntries.length > 0) {
    const sorted = skillEntries.sort((a, b) => b[1] - a[1]);
    strongestSkill = sorted[0][0];
    weakestSkill = sorted[sorted.length - 1][0];
  }

  return {
    isLoading: isLoading || !isReady,
    retention: Math.round(averageMetric),
    dueCount,
    buckets,
    currentLevel,
    streak,
    totalWords: totalWordsLearned,
    insights,
    velocity,
    skills: skillScores,
    confusionPairs,
    activity,
    mastery: {
      assumedMastered: masterySummary.assumedMastered,
      nearMastered: masterySummary.nearMastered,
      totalGaps: masterySummary.totalGaps,
      gapWords: masterySummary.gapWords,
      atRiskWords,
    },
    monthlyWrap,
    isLoadingWrap,
    // Past summaries
    activeMonths,
    loadActiveMonths,
    getPastMonthStats,
    // NEW: Advanced insights
    trends,
    wordInsights,
    sessionPatterns,
    milestones,
    personalRecords,
    journey,
    wordDifficulty,
    // Computed helpers
    weakWordsCount,
    todayEvents,
    todayDurationMinutes,
    strongestSkill,
    weakestSkill,
    // Actions
    refresh,
    clearGap,
    loadMonthlyWrap,
    loadInsights,
  };
}

