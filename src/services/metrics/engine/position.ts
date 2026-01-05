/**
 * Engine Position - Curriculum tracking
 */

import * as Storage from '../storage';
import { currentUid, positionCache, setPositionCache, ensureInit, log } from './state';

// ═══════════════════════════════════════════════════════════════════════════
// CURRICULUM POSITION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Update user's curriculum position
 */
export async function updatePosition(level: number, lessonIndex: number): Promise<void> {
  if (!ensureInit()) return;

  log('updatePosition', { level, lessonIndex });
  const now = Date.now();

  const newPos = {
    uid: currentUid!,
    cl: level,
    cp: lessonIndex,
    ut: now,
  };

  setPositionCache(newPos);
  await Storage.savePosition(newPos);
}

/**
 * Get current position
 */
export function getPosition(): { level: number; lessonIndex: number } | null {
  if (!positionCache) return null;
  return { level: positionCache.cl, lessonIndex: positionCache.cp };
}
