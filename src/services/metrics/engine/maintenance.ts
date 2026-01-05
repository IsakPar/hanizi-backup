/**
 * Engine Maintenance - Housekeeping operations
 */

import { computeMetric } from '../compute';
import * as Storage from '../storage';
import { currentUid, metricsCache, ensureInit, log } from './state';

// ═══════════════════════════════════════════════════════════════════════════
// MAINTENANCE
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Prune old records (call after sync)
 */
export async function prune(): Promise<number> {
  if (!ensureInit()) return 0;

  const pruned = await Storage.pruneRecords(currentUid!, Date.now());
  log('prune', { recordsPruned: pruned });
  return pruned;
}

/**
 * Force refresh metrics from storage
 */
export async function refreshMetrics(): Promise<void> {
  if (!ensureInit()) return;

  const now = Date.now();
  const allRecords = await Storage.getAllRecordsForUser(currentUid!);

  metricsCache.clear();
  for (const [tid, records] of allRecords) {
    metricsCache.set(tid, computeMetric(records, now));
  }

  log('refreshMetrics', { count: metricsCache.size });
}
