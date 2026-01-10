/**
 * Mock Profile Data for Onboarding
 *
 * Impressive demo data to showcase what the Profile screen looks like
 * when populated with real learning data.
 */

import type { ProfileStats } from '../hooks/useProfileStats';
import type {
  DailyActivity,
  BucketCounts,
  StreakInfo,
  MeaningfulInsights,
  TrendData,
  PersonalRecords,
  Milestone,
  JourneyMilestone,
  MonthlyComparison,
} from '../services/metrics/engine';

// Generate a rich activity heatmap (18 weeks of data)
function generateMockHeatmap(): number[][] {
  const heatmap: number[][] = [];
  
  // Create realistic-looking activity pattern
  // More activity in recent weeks, some gaps, occasional hot streaks
  for (let week = 0; week < 18; week++) {
    const weekData: number[] = [];
    const recency = (18 - week) / 18; // Recent weeks more active
    
    for (let day = 0; day < 7; day++) {
      // Weekends slightly more active
      const isWeekend = day === 0 || day === 6;
      const baseChance = recency * 0.8;
      const chance = isWeekend ? baseChance + 0.1 : baseChance;
      
      if (Math.random() < chance) {
        // Random intensity 1-3
        const intensity = Math.min(3, Math.floor(Math.random() * 3) + 1);
        weekData.push(intensity);
      } else {
        weekData.push(0);
      }
    }
    heatmap.push(weekData);
  }
  
  // Ensure last 7 days have good activity (current streak)
  const lastWeek = heatmap[heatmap.length - 1];
  for (let i = 0; i < 7; i++) {
    if (i < 5) { // Last 5 days active (streak)
      lastWeek[6 - i] = Math.floor(Math.random() * 2) + 2; // 2 or 3
    }
  }
  
  return heatmap;
}

// Generate mock daily activity for the last 30 days
function generateMockActivity(): DailyActivity[] {
  const activity: DailyActivity[] = [];
  const today = new Date();
  
  for (let i = 29; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    
    // More activity in recent days
    const recency = (30 - i) / 30;
    const hasActivity = Math.random() < (recency * 0.8 + 0.2);
    
    if (hasActivity) {
      const eventCount = Math.floor(Math.random() * 20) + 5;
      const correctCount = Math.floor(eventCount * (0.7 + Math.random() * 0.25));
      const durationMs = eventCount * (Math.random() * 60000 + 30000); // 30-90 sec per event
      const uniqueWords = Math.floor(eventCount * 0.7);
      activity.push({ date: dateStr, eventCount, correctCount, durationMs, uniqueWords });
    }
  }
  
  return activity;
}

/**
 * Get mock profile stats for onboarding demo
 */
export function getMockProfileStats(): Partial<ProfileStats> {
  const today = new Date().toISOString().split('T')[0];
  const lastMonth = new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0];
  
  const mockBuckets: BucketCounts = {
    fresh: 15,
    weak: 8,
    stable: 45,
    critical: 3,
  };
  
  const mockStreak: StreakInfo = {
    current: 23,
    longest: 31,
    lastActiveDate: today,
  };
  
  const mockInsights: MeaningfulInsights = {
    wordsMastered: 67,
    wordsInProgress: 80,
    retentionRate: 89,
    recentAccuracy: 87,
    recentEventCount: 156,
    hasEnoughData: true,
  };
  
  const mockTrends: {
    learningSpeed: TrendData;
    retention: TrendData;
    responseTime: TrendData;
    accuracy: TrendData;
  } = {
    learningSpeed: { current: 24, previous: 18, delta: 6, percentChange: 33, improving: true },
    retention: { current: 89, previous: 82, delta: 7, percentChange: 8, improving: true },
    responseTime: { current: 1850, previous: 2100, delta: -250, percentChange: -12, improving: true },
    accuracy: { current: 87, previous: 82, delta: 5, percentChange: 6, improving: true },
  };
  
  const mockRecords: PersonalRecords = {
    longestStreak: { value: 31, date: lastMonth },
    fastestRecall: { targetId: '你', ms: 420, date: today },
    mostWordsInDay: { count: 42, date: lastMonth },
    longestSession: { minutes: 45, date: lastMonth },
    perfectDays: 8,
    bestAccuracyDay: { accuracy: 98, date: lastMonth },
  };
  
  const mockMilestones: Milestone[] = [
    { id: '100-words', type: 'words_100', achieved: true, achievedAt: Date.now() - 604800000, progress: 100, threshold: 100, label: '100 Words', emoji: '📚' },
    { id: '7-streak', type: 'streak_7', achieved: true, achievedAt: Date.now() - 1209600000, progress: 100, threshold: 7, label: '7 Day Streak', emoji: '🔥' },
    { id: '21-streak', type: 'streak_30', achieved: false, progress: 77, threshold: 30, label: '30 Day Streak', emoji: '🔥' },
  ];
  
  const mockJourney: JourneyMilestone[] = [
    { date: new Date(Date.now() - 2592000000).toISOString().split('T')[0], type: 'started', description: 'Began learning Chinese', wordsKnownAtTime: 0 },
    { date: new Date(Date.now() - 2160000000).toISOString().split('T')[0], type: 'milestone', description: 'Learned 50 words', wordsKnownAtTime: 50 },
    { date: new Date(Date.now() - 1296000000).toISOString().split('T')[0], type: 'milestone', description: 'First 7-day streak', wordsKnownAtTime: 75 },
    { date: new Date(Date.now() - 604800000).toISOString().split('T')[0], type: 'milestone', description: 'Learned 100 words', wordsKnownAtTime: 100 },
  ];
  
  const mockComparison: MonthlyComparison = {
    wordsLearnedDelta: 23,
    wordsMasteredDelta: 15,
    totalTimeDelta: 45,
    accuracyDelta: 5,
    streakDelta: 8,
    activeDaysDelta: 4,
    improved: true,
    highlights: ['Great progress!', '23 more words than last month'],
  };

  return {
    isLoading: false,
    
    // Core metrics
    retention: 89,
    dueCount: 12,
    currentLevel: 1,
    
    buckets: mockBuckets,
    streak: mockStreak,
    totalWords: 147,
    insights: mockInsights,
    
    velocity: {
      wordsLearned: 24,
      wordsMastered: 18,
      wordsDeclined: 2,
      periodDays: 7,
    },
    
    skills: {
      vocab: 85,
      grammar: 72,
      reading: 78,
      listening: 65,
      speaking: 58,
    },
    
    confusionPairs: [
      { targetId: '买', confusedWithId: '卖', count: 5, lastOccurred: Date.now() - 86400000 },
      { targetId: '大', confusedWithId: '太', count: 3, lastOccurred: Date.now() - 172800000 },
      { targetId: '那', confusedWithId: '哪', count: 2, lastOccurred: Date.now() - 259200000 },
    ],
    
    activity: generateMockActivity(),
    
    mastery: {
      assumedMastered: 0,
      nearMastered: 12,
      totalGaps: 3,
      gapWords: ['书', '读', '学'],
      atRiskWords: ['习', '中'],
    },
    
    // Monthly wrap with impressive stats
    monthlyWrap: {
      current: {
        month: new Date().toISOString().slice(0, 7),
        wordsLearned: 89,
        wordsMastered: 67,
        wordsReviewed: 423,
        totalPracticeEvents: 156,
        totalTimeMinutes: 342,
        longestStreak: 23,
        activeDays: 26,
        perfectWeeks: 2,
        averageAccuracy: 87,
        averageResponseMs: 1850,
        fastestResponseMs: 420,
        vocabSnapshot: {
          critical: mockBuckets.critical,
          weak: mockBuckets.weak,
          stable: mockBuckets.stable,
          strong: mockBuckets.fresh, // Use fresh as strong equivalent
        },
        mostPracticedWord: '你好',
        mostImprovedWord: '谢谢',
        mostConfusedPair: ['买', '卖'],
      },
      previous: null,
      comparison: mockComparison,
    },
    isLoadingWrap: false,
    
    activeMonths: [
      new Date().toISOString().slice(0, 7),
      new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 7),
    ],
    
    // Computed helpers
    weakWordsCount: 11,
    todayEvents: 18,
    todayDurationMinutes: 23,
    strongestSkill: 'vocab',
    weakestSkill: 'speaking',
    
    // Advanced insights
    trends: mockTrends,
    personalRecords: mockRecords,
    milestones: mockMilestones,
    journey: mockJourney,
    wordDifficulty: [],
    wordInsights: null,
    sessionPatterns: null,
  };
}

/**
 * Pre-generated heatmap for instant display
 */
export const MOCK_HEATMAP = generateMockHeatmap();
