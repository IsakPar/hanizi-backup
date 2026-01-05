/**
 * Storage - User position CRUD
 */

import { UserPosition } from '../types';
import { getDb } from './db';

// ═══════════════════════════════════════════════════════════════════════════
// USER POSITION
// ═══════════════════════════════════════════════════════════════════════════

export async function getPosition(uid: string): Promise<UserPosition | null> {
  const d = getDb();
  const row = await d.getFirstAsync<any>(
    `SELECT * FROM up WHERE uid = ?`,
    [uid]
  );

  if (!row) return null;

  return {
    uid: row.uid,
    cl: row.cl,
    cp: row.cp,
    ut: row.ut,
  };
}

export async function savePosition(pos: UserPosition): Promise<void> {
  const d = getDb();
  await d.runAsync(
    `INSERT OR REPLACE INTO up (uid, cl, cp, ut) VALUES (?, ?, ?, ?)`,
    [pos.uid, pos.cl, pos.cp, pos.ut]
  );
}
