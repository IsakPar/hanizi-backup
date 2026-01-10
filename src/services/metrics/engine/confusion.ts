/**
 * Engine Confusion - Confusion pair tracking
 *
 * Tracks when users confuse similar words in MCQ.
 * Powers "Your Weak Spots" and targeted discrimination training.
 */

import { getDb } from '../storage/db';
import { currentUid, log, logError } from './state';

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

export interface ConfusionPair {
  /** The word being tested (target) */
  targetId: string;
  /** What the user picked instead (wrong answer) */
  confusedWithId: string;
  /** How many times this confusion occurred */
  count: number;
  /** Last time this confusion happened */
  lastOccurred: number;
}

// ═══════════════════════════════════════════════════════════════════════════
// TABLE SCHEMA
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Create confusion pairs table if it doesn't exist.
 * Called during storage initialization.
 */
export async function ensureConfusionTable(): Promise<void> {
  const d = getDb();
  await d.execAsync(`
    CREATE TABLE IF NOT EXISTS confusion (
      uid TEXT NOT NULL,
      target_id TEXT NOT NULL,
      confused_with_id TEXT NOT NULL,
      count INTEGER DEFAULT 1,
      last_occurred INTEGER NOT NULL,
      PRIMARY KEY (uid, target_id, confused_with_id)
    );
    CREATE INDEX IF NOT EXISTS idx_confusion_uid ON confusion(uid);
  `);
}

// ═══════════════════════════════════════════════════════════════════════════
// RECORDING
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Record a confusion event when user picks wrong MCQ option.
 *
 * @param targetId - The word being tested
 * @param confusedWithId - The wrong option user selected
 */
export async function recordConfusion(
  targetId: string,
  confusedWithId: string
): Promise<void> {
  if (!currentUid) return;
  if (!targetId || !confusedWithId) return;
  if (targetId === confusedWithId) return; // Sanity check

  try {
    const d = getDb();
    const now = Date.now();

    // Upsert: insert or increment count
    await d.runAsync(
      `
      INSERT INTO confusion (uid, target_id, confused_with_id, count, last_occurred)
      VALUES (?, ?, ?, 1, ?)
      ON CONFLICT(uid, target_id, confused_with_id) DO UPDATE SET
        count = count + 1,
        last_occurred = excluded.last_occurred
      `,
      [currentUid, targetId, confusedWithId, now]
    );

    log('recordConfusion', { targetId, confusedWithId });
  } catch (err) {
    logError('recordConfusion', err);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// QUERIES
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get top confusion pairs for current user.
 * Sorted by count descending (most confused first).
 */
export async function getConfusionPairs(limit: number = 10): Promise<ConfusionPair[]> {
  if (!currentUid) return [];

  try {
    const d = getDb();
    const rows = await d.getAllAsync<{
      target_id: string;
      confused_with_id: string;
      count: number;
      last_occurred: number;
    }>(
      `
      SELECT target_id, confused_with_id, count, last_occurred
      FROM confusion
      WHERE uid = ?
      ORDER BY count DESC, last_occurred DESC
      LIMIT ?
      `,
      [currentUid, limit]
    );

    return rows.map((r) => ({
      targetId: r.target_id,
      confusedWithId: r.confused_with_id,
      count: r.count,
      lastOccurred: r.last_occurred,
    }));
  } catch (err) {
    logError('getConfusionPairs', err);
    return [];
  }
}

/**
 * Get confusion pairs for a specific target word.
 * Useful for showing "You often confuse X with Y and Z".
 */
export async function getConfusionsForWord(targetId: string): Promise<ConfusionPair[]> {
  if (!currentUid) return [];

  try {
    const d = getDb();
    const rows = await d.getAllAsync<{
      target_id: string;
      confused_with_id: string;
      count: number;
      last_occurred: number;
    }>(
      `
      SELECT target_id, confused_with_id, count, last_occurred
      FROM confusion
      WHERE uid = ? AND target_id = ?
      ORDER BY count DESC
      `,
      [currentUid, targetId]
    );

    return rows.map((r) => ({
      targetId: r.target_id,
      confusedWithId: r.confused_with_id,
      count: r.count,
      lastOccurred: r.last_occurred,
    }));
  } catch (err) {
    logError('getConfusionsForWord', err);
    return [];
  }
}

/**
 * Get total confusion count for current user.
 * Used for profile stats.
 */
export async function getTotalConfusionCount(): Promise<number> {
  if (!currentUid) return 0;

  try {
    const d = getDb();
    const result = await d.getFirstAsync<{ total: number }>(
      `SELECT SUM(count) as total FROM confusion WHERE uid = ?`,
      [currentUid]
    );
    return result?.total ?? 0;
  } catch (err) {
    logError('getTotalConfusionCount', err);
    return 0;
  }
}

/**
 * Clear confusion data for a word (after user masters discrimination).
 */
export async function clearConfusionsForWord(targetId: string): Promise<void> {
  if (!currentUid) return;

  try {
    const d = getDb();
    await d.runAsync(
      `DELETE FROM confusion WHERE uid = ? AND target_id = ?`,
      [currentUid, targetId]
    );
    log('clearConfusionsForWord', { targetId });
  } catch (err) {
    logError('clearConfusionsForWord', err);
  }
}

/**
 * Get words that are most commonly confused with others.
 * These are "problem words" that need attention.
 */
export async function getMostConfusedTargets(limit: number = 5): Promise<
  Array<{ targetId: string; totalConfusions: number }>
> {
  if (!currentUid) return [];

  try {
    const d = getDb();
    const rows = await d.getAllAsync<{ target_id: string; total: number }>(
      `
      SELECT target_id, SUM(count) as total
      FROM confusion
      WHERE uid = ?
      GROUP BY target_id
      ORDER BY total DESC
      LIMIT ?
      `,
      [currentUid, limit]
    );

    return rows.map((r) => ({
      targetId: r.target_id,
      totalConfusions: r.total,
    }));
  } catch (err) {
    logError('getMostConfusedTargets', err);
    return [];
  }
}

