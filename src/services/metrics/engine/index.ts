/**
 * Engine - Main export barrel
 * Re-exports all engine functionality for external use
 */

// State checks
export { isReady as isEnabled } from './state';

// Initialization
export { initialize, reset } from './init';
export type { InitOptions } from './init';

// Recording
export { recordPractice, recordStrengthEvent } from './record';
export type { PracticeMode, RecordInput } from './record';

// Batch recording
export { recordStrengthEvents } from './batch';

// Queries
export { getMetric, getMetrics, getQueue, getDueCount } from './query';

// Weak words
export { getWeakestWords, getVocabDistribution } from './weak';

// Position
export { updatePosition, getPosition } from './position';

// Metadata
export { syncMetas } from './metadata';
export type { MetaInput } from './metadata';

// Sync operations
export {
  getPendingRecords,
  markSynced,
  getPendingCount,
  importRecords,
  rebuildSchedules,
} from './sync';

// Maintenance
export { prune, refreshMetrics } from './maintenance';

// Analytics
export {
  getBuckets,
  getAverageMetric,
  getTotalWordsLearned,
  getWordsMastered,
  getWordsInProgress,
  getRetentionRate,
  getRecentAccuracy,
  hasEnoughDataForInsights,
  getMeaningfulInsights,
  getSkillScores,
  getSkillSummary,
} from './analytics';
export type { BucketCounts, MeaningfulInsights, SkillScores } from './analytics';

// Activity
export { getActivityHistory, getStreak } from './activity';
export type { DailyActivity, StreakInfo } from './activity';

// Velocity
export { getVocabVelocity, getMonthlyVelocity } from './velocity';
export type { VocabVelocity } from './velocity';

// Confusion tracking
export {
  recordConfusion,
  getConfusionPairs,
  getConfusionsForWord,
  getTotalConfusionCount,
  clearConfusionsForWord,
  getMostConfusedTargets,
  ensureConfusionTable,
} from './confusion';
export type { ConfusionPair } from './confusion';

// Confidence tracking
export {
  predictedWeak,
  actuallyWeak,
  classifyPrediction,
  calculateConfidenceUpdate,
  getEffectiveMetric,
  updateScheduleConfidence,
  applyConfidenceUpdate,
  getConfidenceStats,
} from './confidence';
export type { PredictionOutcome, ConfidenceUpdate } from './confidence';

// HSK Mastery + Gap Detection
export {
  MASTERY_CONFIG,
  getEffectiveStrength,
  isAssumedMastered,
  checkAndMarkGap,
  clearGap,
  maybeAutoClearGap,
  getGapWords,
  getGapStats,
  getAtRiskWords,
  getMasterySummary,
} from './mastery';
export type { EffectiveStrength } from './mastery';

// Monthly Wrapped
export {
  getMonthlyWrap,
  getMonthStats,
  getActiveMonths,
  compareMonthStats,
} from './wrapped';
export type { MonthlyStats, MonthlyWrap, MonthlyComparison } from './wrapped';

// Advanced Insights (modular)
export {
  // Trends
  getLearningSpeedTrend,
  getRetentionTrend,
  getResponseTimeTrend,
  getAccuracyTrend,
  // Word insights
  getFastestRecallWords,
  getSlowestRecallWords,
  getMostPracticedWords,
  getMostImprovedWords,
  getNeedsAttentionWords,
  // Session patterns
  getSessionPatterns,
  // Milestones
  getMilestones,
  // Records
  getPersonalRecords,
  // Journey
  getLearningJourney,
  // Difficulty
  getWordDifficulty,
  // All in one
  getAllInsights,
} from './insights/index';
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
} from './insights/index';
