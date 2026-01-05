/**
 * Engine Sync - Record sync operations
 */

import { TrackingRecord } from '../types';
import { computeMetric, initSchedule, updateSchedule } from '../compute';
import * as Storage from '../storage';
import { currentUid, metricsCache, ensureInit, log } from './state';

// ═══════════════════════════════════════════════════════════════════════════
// SYNC OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get records pending sync
 */
export async function getPendingRecords(): Promise<TrackingRecord[]> {
  if (!ensureInit()) return [];
  return Storage.getUnsyncedRecords(currentUid!);
}

/**
 * Mark records as synced
 */
export async function markSynced(recordIds: string[]): Promise<void> {
  await Storage.markRecordsSynced(recordIds);
}

/**
 * Get count of pending sync records
 */
export async function getPendingCount(): Promise<number> {
  if (!ensureInit()) return 0;
  return Storage.getUnsyncedCount(currentUid!);
}

/**
 * Import records from cloud (for new device)
 */
export async function importRecords(records: TrackingRecord[]): Promise<void> {
  await Storage.bulkInsertRecords(records);
}

/**
 * Rebuild all schedules from records (after import)
 */
export async function rebuildSchedules(): Promise<void> {
  if (!ensureInit()) return;

  log('rebuildSchedules', 'starting');
  const now = Date.now();

  const targets = await Storage.getDistinctTargets(currentUid!);

  for (const { tid, tt } of targets) {
    const records = await Storage.getRecordsForTarget(currentUid!, tid);
    if (!records.length) continue;

    const sorted = [...records].sort((a, b) => a.ts - b.ts);

    let schedule = initSchedule(tid, tt, currentUid!, sorted[0].ts);
    for (const rec of sorted) {
      schedule = updateSchedule(schedule, rec.r, rec.d, rec.ts);
    }

    await Storage.saveSchedule(schedule);
    metricsCache.set(tid, computeMetric(records, now));
  }

  log('rebuildSchedules', { targetsRebuilt: targets.length });
}
