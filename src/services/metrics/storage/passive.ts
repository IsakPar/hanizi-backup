/**
 * Storage - Passive exposure tracking
 * Persists daily passive exposure counts to prevent gaming
 */

import { getDb } from './db';

// ═══════════════════════════════════════════════════════════════════════════
// PASSIVE EXPOSURE TRACKING
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get today's date string for passive counting
 */
function getTodayKey(): string {
  return new Date().toISOString().split('T')[0];
}

/**
 * Get passive exposure count for a target today
 */
export async function getPassiveCount(uid: string, tid: string): Promise<number> {
  const d = getDb();
  const dt = getTodayKey();
  const row = await d.getFirstAsync<{ cnt: number }>(
    `SELECT cnt FROM pc WHERE uid = ? AND tid = ? AND dt = ?`,
    [uid, tid, dt]
  );
  return row?.cnt ?? 0;
}

/**
 * Increment passive exposure count for a target
 * Returns the new count
 */
export async function incrementPassiveCount(uid: string, tid: string): Promise<number> {
  const d = getDb();
  const dt = getTodayKey();

  await d.runAsync(
    `INSERT INTO pc (uid, tid, dt, cnt) VALUES (?, ?, ?, 1)
     ON CONFLICT(uid, tid, dt) DO UPDATE SET cnt = cnt + 1`,
    [uid, tid, dt]
  );

  const row = await d.getFirstAsync<{ cnt: number }>(
    `SELECT cnt FROM pc WHERE uid = ? AND tid = ? AND dt = ?`,
    [uid, tid, dt]
  );
  return row?.cnt ?? 1;
}

/**
 * Clean up old passive counts (keep last 7 days)
 */
export async function cleanupPassiveCounts(): Promise<number> {
  const d = getDb();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 7);
  const cutoffKey = cutoff.toISOString().split('T')[0];

  const result = await d.runAsync(
    `DELETE FROM pc WHERE dt < ?`,
    [cutoffKey]
  );
  return result.changes ?? 0;
}
