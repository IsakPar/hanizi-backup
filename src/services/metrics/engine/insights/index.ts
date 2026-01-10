/**
 * Insights Module - Barrel Export
 * Advanced analytics and derived metrics
 */

// Types
export type {
  TrendData,
  WordInsight,
  SessionPattern,
  Milestone,
  MilestoneType,
  PersonalRecords,
  JourneyMilestone,
  WordDifficulty,
  AllInsights,
} from './types';

// Trends
export {
  getLearningSpeedTrend,
  getRetentionTrend,
  getResponseTimeTrend,
  getAccuracyTrend,
  createTrend,
  createEmptyTrend,
} from './trends';

// Word insights
export {
  getFastestRecallWords,
  getSlowestRecallWords,
  getMostPracticedWords,
  getMostImprovedWords,
  getNeedsAttentionWords,
} from './words';

// Session patterns
export { getSessionPatterns, createEmptySessionPattern } from './patterns';

// Milestones
export { getMilestones } from './milestones';

// Personal records
export { getPersonalRecords, createEmptyRecords } from './records';

// Journey
export { getLearningJourney } from './journey';

// Word difficulty
export { getWordDifficulty } from './difficulty';

// Helpers (internal use mostly)
export { DAY, WEEK, getDateString, getHour, isWeekend } from './helpers';

// Aggregate function
import { AllInsights } from './types';
import {
  getLearningSpeedTrend,
  getRetentionTrend,
  getResponseTimeTrend,
  getAccuracyTrend,
} from './trends';
import {
  getFastestRecallWords,
  getSlowestRecallWords,
  getMostPracticedWords,
  getMostImprovedWords,
  getNeedsAttentionWords,
} from './words';
import { getSessionPatterns } from './patterns';
import { getMilestones } from './milestones';
import { getPersonalRecords } from './records';
import { getLearningJourney } from './journey';
import { getWordDifficulty } from './difficulty';

/**
 * Get all insights in one call
 */
export async function getAllInsights(): Promise<AllInsights> {
  const [
    learningSpeed,
    retention,
    responseTime,
    accuracy,
    fastestRecall,
    slowestRecall,
    mostPracticed,
    mostImproved,
    needsAttention,
    sessionPatterns,
    milestones,
    records,
    journey,
    wordDifficulty,
  ] = await Promise.all([
    getLearningSpeedTrend(),
    getRetentionTrend(),
    getResponseTimeTrend(),
    getAccuracyTrend(),
    getFastestRecallWords(),
    getSlowestRecallWords(),
    getMostPracticedWords(),
    getMostImprovedWords(),
    getNeedsAttentionWords(),
    getSessionPatterns(),
    getMilestones(),
    getPersonalRecords(),
    getLearningJourney(),
    getWordDifficulty(),
  ]);

  return {
    trends: {
      learningSpeed,
      retention,
      responseTime,
      accuracy,
    },
    wordInsights: {
      fastestRecall,
      slowestRecall,
      mostPracticed,
      mostImproved,
      needsAttention,
    },
    sessionPatterns,
    milestones,
    records,
    journey,
    wordDifficulty,
  };
}

