/**
 * Storage - Tracking records CRUD
 */

import { TrackingRecord, K } from '../types';
import { getDb } from './db';

// ═══════════════════════════════════════════════════════════════════════════
// HELPER: Map row to TrackingRecord
// ═══════════════════════════════════════════════════════════════════════════

function mapRowToRecord(r: any): TrackingRecord {
  return {
    id: r.id,
    uid: r.uid,
    tid: r.tid,
    tt: r.tt as 0 | 1,
    m: r.m,
    r: r.r === 1,
    d: r.d,
    ts: r.ts,
    w: r.w,
    s: r.s === 1,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// SINGLE RECORD OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════

export async function insertRecord(rec: TrackingRecord): Promise<void> {
  const d = getDb();
  await d.runAsync(
    `INSERT INTO tr (id, uid, tid, tt, m, r, d, ts, w, s) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [rec.id, rec.uid, rec.tid, rec.tt, rec.m, rec.r ? 1 : 0, rec.d, rec.ts, rec.w, rec.s ? 1 : 0]
  );
}

export async function getRecordsForTarget(uid: string, tid: string): Promise<TrackingRecord[]> {
  const d = getDb();
  const rows = await d.getAllAsync<any>(
    `SELECT * FROM tr WHERE uid = ? AND tid = ? ORDER BY ts DESC LIMIT ?`,
    [uid, tid, K.ME]
  );
  return rows.map(mapRowToRecord);
}

// ═══════════════════════════════════════════════════════════════════════════
// BATCH OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Batch insert records in a single transaction
 */
export async function batchInsertRecords(records: TrackingRecord[]): Promise<void> {
  if (!records.length) return;
  const d = getDb();

  await d.withTransactionAsync(async () => {
    for (const rec of records) {
      await d.runAsync(
        `INSERT INTO tr (id, uid, tid, tt, m, r, d, ts, w, s) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [rec.id, rec.uid, rec.tid, rec.tt, rec.m, rec.r ? 1 : 0, rec.d, rec.ts, rec.w, rec.s ? 1 : 0]
      );
    }
  });
}

/**
 * Get records for multiple targets in one query
 */
export async function getRecordsForTargets(
  uid: string,
  tids: string[]
): Promise<Map<string, TrackingRecord[]>> {
  if (!tids.length) return new Map();

  const d = getDb();
  const placeholders = tids.map(() => '?').join(',');
  const rows = await d.getAllAsync<any>(
    `SELECT * FROM tr WHERE uid = ? AND tid IN (${placeholders}) ORDER BY tid, ts DESC`,
    [uid, ...tids]
  );

  const map = new Map<string, TrackingRecord[]>();

  for (const r of rows) {
    const rec = mapRowToRecord(r);
    const existing = map.get(r.tid) || [];
    // Limit per target
    if (existing.length < K.ME) {
      existing.push(rec);
      map.set(r.tid, existing);
    }
  }

  return map;
}

export async function getAllRecordsForUser(uid: string): Promise<Map<string, TrackingRecord[]>> {
  const d = getDb();
  const rows = await d.getAllAsync<any>(
    `SELECT * FROM tr WHERE uid = ? ORDER BY tid, ts`,
    [uid]
  );

  const map = new Map<string, TrackingRecord[]>();

  for (const r of rows) {
    const rec = mapRowToRecord(r);
    const existing = map.get(r.tid) || [];
    existing.push(rec);
    map.set(r.tid, existing);
  }

  return map;
}

export async function getDistinctTargets(uid: string): Promise<Array<{ tid: string; tt: 0 | 1 }>> {
  const d = getDb();
  const rows = await d.getAllAsync<{ tid: string; tt: number }>(
    `SELECT DISTINCT tid, tt FROM tr WHERE uid = ?`,
    [uid]
  );
  return rows.map((r: { tid: string; tt: number }) => ({ tid: r.tid, tt: r.tt as 0 | 1 }));
}

// ═══════════════════════════════════════════════════════════════════════════
// SYNC OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════

export async function getUnsyncedRecords(uid: string): Promise<TrackingRecord[]> {
  const d = getDb();
  const rows = await d.getAllAsync<any>(
    `SELECT * FROM tr WHERE uid = ? AND s = 0 ORDER BY ts`,
    [uid]
  );
  return rows.map((r: any) => ({ ...mapRowToRecord(r), s: false }));
}

export async function markRecordsSynced(ids: string[]): Promise<void> {
  if (!ids.length) return;
  const d = getDb();
  const placeholders = ids.map(() => '?').join(',');
  await d.runAsync(
    `UPDATE tr SET s = 1 WHERE id IN (${placeholders})`,
    ids
  );
}

export async function getUnsyncedCount(uid: string): Promise<number> {
  const d = getDb();
  const result = await d.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) as c FROM tr WHERE uid = ? AND s = 0`,
    [uid]
  );
  return result?.c ?? 0;
}

/**
 * Bulk insert from cloud (marks as synced)
 */
export async function bulkInsertRecords(records: TrackingRecord[]): Promise<void> {
  if (!records.length) return;
  const d = getDb();

  await d.withTransactionAsync(async () => {
    for (const rec of records) {
      await d.runAsync(
        `INSERT OR IGNORE INTO tr (id, uid, tid, tt, m, r, d, ts, w, s) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [rec.id, rec.uid, rec.tid, rec.tt, rec.m, rec.r ? 1 : 0, rec.d, rec.ts, rec.w]
      );
    }
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// ACTIVITY HISTORY
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get activity history for analytics (uses idx_tr_uid_ts index)
 */
export async function getActivityHistory(
  uid: string,
  startTs: number,
  endTs: number,
  limit: number = 1000
): Promise<TrackingRecord[]> {
  const d = getDb();
  const rows = await d.getAllAsync<any>(
    `SELECT * FROM tr WHERE uid = ? AND ts >= ? AND ts <= ? ORDER BY ts DESC LIMIT ?`,
    [uid, startTs, endTs, limit]
  );
  return rows.map(mapRowToRecord);
}
