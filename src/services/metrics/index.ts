/**
 * Progress Metrics Engine - Public API
 * Main entry point for the metrics system
 */

// Re-export engine functionality
export * from './engine';

// Re-export types
export type {
  TrackingRecord,
  ScheduleState,
  TargetMeta,
  UserPosition,
  QueueItem,
  StrengthEvent,
  AttemptQuality,
  EventSource,
  TargetType,
} from './types';

// Re-export constants
export { K, M, WEIGHT_BY_QUALITY } from './types';

// Re-export assertions (dev only)
export {
  assertQueueValid,
  assertScheduleValid,
  assertMetricValid,
  assertPriorityValid,
} from './assertions';

// Re-export cloud sync
export {
  configure as configureSync,
  startNetworkMonitoring,
  startPeriodicSync,
  stopPeriodicSync,
  syncNow,
  syncOnEvent,
  downloadRecords,
  getSyncStatus,
} from './cloud-sync';
