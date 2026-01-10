/**
 * Storage - Database initialization and utilities
 */

import * as SQLite from 'expo-sqlite';

// ═══════════════════════════════════════════════════════════════════════════
// DATABASE INSTANCE
// ═══════════════════════════════════════════════════════════════════════════

let db: SQLite.SQLiteDatabase | null = null;

export async function initStorage(): Promise<void> {
  if (db) return;

  db = await SQLite.openDatabaseAsync('metrics.db');

  await db.execAsync(`
    -- Tracking records table
    CREATE TABLE IF NOT EXISTS tr (
      id TEXT PRIMARY KEY,
      uid TEXT NOT NULL,
      tid TEXT NOT NULL,
      tt INTEGER NOT NULL,
      m INTEGER NOT NULL,
      r INTEGER NOT NULL,
      d INTEGER NOT NULL,
      ts INTEGER NOT NULL,
      w REAL DEFAULT 1.0,
      s INTEGER DEFAULT 0
    );

    -- Schedule state table
    CREATE TABLE IF NOT EXISTS ss (
      uid TEXT NOT NULL,
      tid TEXT NOT NULL,
      tt INTEGER NOT NULL,
      iv REAL NOT NULL,
      ef REAL NOT NULL,
      nd INTEGER NOT NULL,
      cs INTEGER NOT NULL,
      ut INTEGER NOT NULL,
      cf REAL DEFAULT 0.5,
      fp INTEGER DEFAULT 0,
      fn INTEGER DEFAULT 0,
      dr REAL DEFAULT 1.0,
      PRIMARY KEY (uid, tid)
    );

    -- Target metadata table
    CREATE TABLE IF NOT EXISTS tm (
      tid TEXT PRIMARY KEY,
      tt INTEGER NOT NULL,
      lv INTEGER NOT NULL,
      pi INTEGER,
      cr INTEGER DEFAULT 0,
      sa INTEGER NOT NULL,
      gap INTEGER DEFAULT 0,
      gc INTEGER DEFAULT 0
    );

    -- User position table
    CREATE TABLE IF NOT EXISTS up (
      uid TEXT PRIMARY KEY,
      cl INTEGER NOT NULL DEFAULT 1,
      cp INTEGER NOT NULL DEFAULT 0,
      ut INTEGER NOT NULL
    );

    -- Passive exposure counts (persisted instead of in-memory)
    CREATE TABLE IF NOT EXISTS pc (
      uid TEXT NOT NULL,
      tid TEXT NOT NULL,
      dt TEXT NOT NULL,
      cnt INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (uid, tid, dt)
    );

    -- Confusion pairs table (tracks MCQ mistakes)
    CREATE TABLE IF NOT EXISTS confusion (
      uid TEXT NOT NULL,
      target_id TEXT NOT NULL,
      confused_with_id TEXT NOT NULL,
      count INTEGER DEFAULT 1,
      last_occurred INTEGER NOT NULL,
      PRIMARY KEY (uid, target_id, confused_with_id)
    );

    -- Indexes
    CREATE INDEX IF NOT EXISTS idx_tr_ut ON tr(uid, tid);
    CREATE INDEX IF NOT EXISTS idx_tr_ts ON tr(ts);
    CREATE INDEX IF NOT EXISTS idx_tr_s ON tr(s);
    CREATE INDEX IF NOT EXISTS idx_tr_uid_ts ON tr(uid, ts);
    CREATE INDEX IF NOT EXISTS idx_ss_nd ON ss(uid, nd);
    CREATE INDEX IF NOT EXISTS idx_tm_lv ON tm(lv);
    CREATE INDEX IF NOT EXISTS idx_pc_dt ON pc(dt);
    CREATE INDEX IF NOT EXISTS idx_confusion_uid ON confusion(uid);
  `);
}

export function getDb(): SQLite.SQLiteDatabase {
  if (!db) throw new Error('Storage not initialized');
  return db;
}

/**
 * Execute multiple operations in a single transaction
 */
export async function withTransaction<T>(fn: () => Promise<T>): Promise<T> {
  const d = getDb();
  let result: T;
  await d.withTransactionAsync(async () => {
    result = await fn();
  });
  return result!;
}

/**
 * Reset database (for testing/dev)
 */
export async function resetDatabase(): Promise<void> {
  const d = getDb();
  await d.execAsync(`
    DELETE FROM tr;
    DELETE FROM ss;
    DELETE FROM tm;
    DELETE FROM up;
    DELETE FROM pc;
    DELETE FROM confusion;
  `);
}
