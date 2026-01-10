/**
 * Storage - Schedule state CRUD
 */

import { ScheduleState } from '../types';
import { getDb } from './db';

// ═══════════════════════════════════════════════════════════════════════════
// HELPER: Map row to ScheduleState
// ═══════════════════════════════════════════════════════════════════════════

function mapRowToSchedule(r: any): ScheduleState {
  return {
    tid: r.tid,
    tt: r.tt as 0 | 1,
    uid: r.uid,
    iv: r.iv,
    ef: r.ef,
    nd: r.nd,
    cs: r.cs,
    ut: r.ut,
    // Confidence tracking fields (with defaults for migration)
    cf: r.cf ?? 0.5,
    fp: r.fp ?? 0,
    fn: r.fn ?? 0,
    dr: r.dr ?? 1.0,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// SINGLE SCHEDULE OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════

export async function getSchedule(uid: string, tid: string): Promise<ScheduleState | null> {
  const d = getDb();
  const row = await d.getFirstAsync<any>(
    `SELECT * FROM ss WHERE uid = ? AND tid = ?`,
    [uid, tid]
  );

  if (!row) return null;
  return mapRowToSchedule(row);
}

export async function saveSchedule(state: ScheduleState): Promise<void> {
  const d = getDb();
  await d.runAsync(
    `INSERT OR REPLACE INTO ss (uid, tid, tt, iv, ef, nd, cs, ut, cf, fp, fn, dr) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      state.uid,
      state.tid,
      state.tt,
      state.iv,
      state.ef,
      state.nd,
      state.cs,
      state.ut,
      state.cf ?? 0.5,
      state.fp ?? 0,
      state.fn ?? 0,
      state.dr ?? 1.0,
    ]
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// BATCH OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Batch save schedules in a single transaction
 */
export async function batchSaveSchedules(states: ScheduleState[]): Promise<void> {
  if (!states.length) return;
  const d = getDb();

  await d.withTransactionAsync(async () => {
    for (const state of states) {
      await d.runAsync(
        `INSERT OR REPLACE INTO ss (uid, tid, tt, iv, ef, nd, cs, ut, cf, fp, fn, dr) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          state.uid,
          state.tid,
          state.tt,
          state.iv,
          state.ef,
          state.nd,
          state.cs,
          state.ut,
          state.cf ?? 0.5,
          state.fp ?? 0,
          state.fn ?? 0,
          state.dr ?? 1.0,
        ]
      );
    }
  });
}

export async function getAllSchedules(uid: string): Promise<ScheduleState[]> {
  const d = getDb();
  const rows = await d.getAllAsync<any>(
    `SELECT * FROM ss WHERE uid = ?`,
    [uid]
  );
  return rows.map(mapRowToSchedule);
}

// ═══════════════════════════════════════════════════════════════════════════
// DUE ITEMS
// ═══════════════════════════════════════════════════════════════════════════

export async function getDueItems(
  now: number,
  limit: number = 20
): Promise<Array<{ atomId: string; atomType: 0 | 1; dueDate: number }>> {
  const d = getDb();
  const rows = await d.getAllAsync<{ tid: string; tt: number; nd: number }>(
    `SELECT tid, tt, nd FROM ss WHERE nd <= ? ORDER BY nd ASC LIMIT ?`,
    [now, limit]
  );

  return rows.map((r: { tid: string; tt: number; nd: number }) => ({
    atomId: r.tid,
    atomType: r.tt as 0 | 1,
    dueDate: r.nd,
  }));
}

export async function getDueCount(now: number): Promise<number> {
  const d = getDb();
  const result = await d.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) as c FROM ss WHERE nd <= ?`,
    [now]
  );
  return result?.c ?? 0;
}
