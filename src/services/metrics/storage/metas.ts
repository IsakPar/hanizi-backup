/**
 * Storage - Target metadata CRUD
 */

import { TargetMeta } from '../types';
import { getDb } from './db';

// ═══════════════════════════════════════════════════════════════════════════
// HELPER: Map row to TargetMeta
// ═══════════════════════════════════════════════════════════════════════════

function mapRowToMeta(r: any): TargetMeta {
  return {
    tid: r.tid,
    tt: r.tt as 0 | 1,
    lv: r.lv,
    pi: r.pi,
    cr: r.cr === 1,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// SINGLE META OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════

export async function getMeta(tid: string): Promise<TargetMeta | null> {
  const d = getDb();
  const row = await d.getFirstAsync<any>(
    `SELECT * FROM tm WHERE tid = ?`,
    [tid]
  );

  if (!row) return null;
  return mapRowToMeta(row);
}

export async function saveMeta(meta: TargetMeta, syncedAt: number): Promise<void> {
  const d = getDb();
  await d.runAsync(
    `INSERT OR REPLACE INTO tm (tid, tt, lv, pi, cr, sa) VALUES (?, ?, ?, ?, ?, ?)`,
    [meta.tid, meta.tt, meta.lv, meta.pi, meta.cr ? 1 : 0, syncedAt]
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// BULK OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════

export async function bulkSaveMeta(metas: TargetMeta[], syncedAt: number): Promise<void> {
  const d = getDb();

  await d.withTransactionAsync(async () => {
    for (const meta of metas) {
      await d.runAsync(
        `INSERT OR REPLACE INTO tm (tid, tt, lv, pi, cr, sa) VALUES (?, ?, ?, ?, ?, ?)`,
        [meta.tid, meta.tt, meta.lv, meta.pi, meta.cr ? 1 : 0, syncedAt]
      );
    }
  });
}

export async function getAllMetas(): Promise<Map<string, TargetMeta>> {
  const d = getDb();
  const rows = await d.getAllAsync<any>(`SELECT * FROM tm`);

  const map = new Map<string, TargetMeta>();
  for (const r of rows) {
    map.set(r.tid, mapRowToMeta(r));
  }
  return map;
}
