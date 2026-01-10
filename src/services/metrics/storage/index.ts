/**
 * Storage - Main export barrel
 * Re-exports all storage functionality
 */

// Database utilities
export { initStorage, getDb, withTransaction, resetDatabase } from './db';

// Passive exposure
export { getPassiveCount, incrementPassiveCount, cleanupPassiveCounts } from './passive';

// Tracking records
export {
  insertRecord,
  batchInsertRecords,
  getRecordsForTarget,
  getRecordsForTargets,
  getAllRecordsForUser,
  getDistinctTargets,
  getUnsyncedRecords,
  markRecordsSynced,
  getUnsyncedCount,
  bulkInsertRecords,
  getActivityHistory,
} from './records';

// Schedules
export {
  getSchedule,
  saveSchedule,
  batchSaveSchedules,
  getAllSchedules,
  getDueItems,
  getDueCount,
} from './schedules';

// Target metadata
export { getMeta, saveMeta, bulkSaveMeta, getAllMetas, updateMetaGap } from './metas';

// User position
export { getPosition, savePosition } from './position';

// Maintenance
export { pruneRecords } from './maintenance';
