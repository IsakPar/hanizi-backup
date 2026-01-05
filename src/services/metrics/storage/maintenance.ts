/**
 * Storage - Maintenance and pruning
 */

import { K } from '../types';
import { getDb } from './db';
import { getUnsyncedCount } from './records';

// ═══════════════════════════════════════════════════════════════════════════
// PRUNING
// ═══════════════════════════════════════════════════════════════════════════

export async function pruneRecords(uid: string, t: number): Promise<number> {
  const d = getDb();

  // Skip if there are unsynced records
  const unsyncedCount = await getUnsyncedCount(uid);
  if (unsyncedCount > 0) {
    return 0;
  }

  const cutoff = t - K.MD;

  // Delete old records
  const r1 = await d.runAsync(
    `DELETE FROM tr WHERE uid = ? AND ts < ?`,
    [uid, cutoff]
  );

  // Delete excess per target (keep newest K.ME)
  const r2 = await d.runAsync(`
    DELETE FROM tr WHERE uid = ? AND id IN (
      SELECT e1.id FROM tr e1
      WHERE e1.uid = ?
        AND (
          SELECT COUNT(*) FROM tr e2
          WHERE e2.uid = e1.uid
            AND e2.tid = e1.tid
            AND e2.ts > e1.ts
        ) >= ?
    )
  `, [uid, uid, K.ME]);

  return (r1.changes ?? 0) + (r2.changes ?? 0);
}
