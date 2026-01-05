/**
 * Engine Query - Metric lookups and queue
 */

import { QueueItem } from '../types';
import { buildQueue } from '../compute';
import * as Storage from '../storage';
import { currentUid, metricsCache, metasCache, positionCache, ensureInit, log } from './state';

// ═══════════════════════════════════════════════════════════════════════════
// METRIC QUERIES
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get metric (0-100) for a target
 */
export function getMetric(targetId: string): number {
  return metricsCache.get(targetId) ?? 0;
}

/**
 * Get metrics for multiple targets
 */
export function getMetrics(targetIds: string[]): Map<string, number> {
  const result = new Map<string, number>();
  for (const id of targetIds) {
    result.set(id, metricsCache.get(id) ?? 0);
  }
  return result;
}

// ═══════════════════════════════════════════════════════════════════════════
// QUEUE OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get study queue (ordered by priority)
 */
export async function getQueue(maxItems: number = 20): Promise<QueueItem[]> {
  if (!ensureInit()) return [];

  const now = Date.now();
  const schedules = await Storage.getAllSchedules(currentUid!);

  const queue = buildQueue(
    schedules,
    metricsCache,
    metasCache,
    positionCache!,
    now,
    maxItems
  );

  log('getQueue', { requested: maxItems, received: queue.length });
  return queue;
}

/**
 * Get count of due items
 */
export async function getDueCount(): Promise<number> {
  if (!ensureInit()) return 0;

  const now = Date.now();
  const schedules = await Storage.getAllSchedules(currentUid!);
  const count = schedules.filter(s => now >= s.nd).length;

  log('getDueCount', { count });
  return count;
}
