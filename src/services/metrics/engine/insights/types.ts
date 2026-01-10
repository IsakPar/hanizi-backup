/**
 * Insights Types
 * All type definitions for the insights module
 */

export interface TrendData {
  current: number;
  previous: number;
  delta: number;
  percentChange: number;
  improving: boolean;
}

export interface WordInsight {
  targetId: string;
  value: number;
  label?: string;
}

export interface SessionPattern {
  bestHour: number;           // 0-23, hour with best accuracy
  bestHourAccuracy: number;   // Accuracy at best hour
  worstHour: number;          // Hour with worst accuracy
  avgSessionMinutes: number;  // Average session length
  optimalSessionMinutes: number; // Session length with best retention
  weekendVsWeekday: number;   // Positive = better on weekends
}

export interface Milestone {
  id: string;
  type: MilestoneType;
  achieved: boolean;
  achievedAt?: number;
  progress: number;           // 0-100
  threshold: number;
  label: string;
  emoji: string;
}

export type MilestoneType =
  | 'words_100' | 'words_500' | 'words_1000' | 'words_2000'
  | 'streak_7' | 'streak_30' | 'streak_100'
  | 'perfect_week' | 'perfect_month'
  | 'hsk1' | 'hsk2' | 'hsk3' | 'hsk4' | 'hsk5' | 'hsk6'
  | 'speed_demon' | 'zero_gaps' | 'accuracy_90';

export interface PersonalRecords {
  longestStreak: { value: number; date: string | null };
  fastestRecall: { targetId: string | null; ms: number; date: string | null };
  mostWordsInDay: { count: number; date: string | null };
  longestSession: { minutes: number; date: string | null };
  perfectDays: number;
  bestAccuracyDay: { accuracy: number; date: string | null };
}

export interface JourneyMilestone {
  date: string;
  type: string;
  description: string;
  wordsKnownAtTime: number;
}

export interface WordDifficulty {
  targetId: string;
  attempts: number;
  accuracy: number;
  avgResponseMs: number;
  difficulty: 'easy' | 'medium' | 'hard' | 'very_hard';
  score: number;  // 0-100, higher = harder
}

export interface AllInsights {
  trends: {
    learningSpeed: TrendData;
    retention: TrendData;
    responseTime: TrendData;
    accuracy: TrendData;
  };
  wordInsights: {
    fastestRecall: WordInsight[];
    slowestRecall: WordInsight[];
    mostPracticed: WordInsight[];
    mostImproved: WordInsight[];
    needsAttention: WordInsight[];
  };
  sessionPatterns: SessionPattern;
  milestones: Milestone[];
  records: PersonalRecords;
  journey: JourneyMilestone[];
  wordDifficulty: WordDifficulty[];
}

