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
export { getBuckets, getAverageMetric, getTotalWordsLearned } from './analytics';
export type { BucketCounts } from './analytics';

// Activity
export { getActivityHistory, getStreak } from './activity';
export type { DailyActivity, StreakInfo } from './activity';
