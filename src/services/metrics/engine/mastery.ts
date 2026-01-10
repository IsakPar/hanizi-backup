/**
 * Engine Mastery - HSK level assumptions and gap detection
 *
 * Core assumptions:
 * - If user is at HSK 4, HSK 1-2 words are assumed mastered (never show)
 * - HSK 3 words get a 75% boost (rarely show)
 * - HSK 4 words track normally
 * - HSK 5+ words are gated (existing behavior)
 *
 * Gap Detection:
 * - If a "should be mastered" word fails 2+ times, mark as gap
 * - Gap words show in review despite level mastery
 * - Gaps clear after explicit mastery
 */

import { TargetMeta, K } from '../types';
import * as Storage from '../storage';
import { currentUid, metasCache, positionCache, log, logError } from './state';
import { getEffectiveMetric } from './confidence';

// ═══════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════

export const MASTERY_CONFIG = {
  /** Level difference for full mastery assumption (2+ levels below) */
  fullyMasteredLevelDiff: 2,
  /** Boost percentage for near-mastered words (1 level below) */
  nearMasteredBoost: 0.75,
  /** Number of failures to mark as gap */
  gapThreshold: 2,
  /** Metric threshold for showing in review */
  reviewThreshold: 70,
  /** Metric threshold for near-mastered to show */
  nearMasteredReviewThreshold: 80,
} as const;

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

export interface EffectiveStrength {
  /** Original metric from records */
  rawMetric: number;
  /** Metric after confidence and level adjustments */
  effectiveMetric: number;
  /** Whether this word should appear in review queue */
  shouldShowInReview: boolean;
  /** Whether this word has a detected gap */
  hasGap: boolean;
  /** Why this strength was calculated this way */
  reason: 'normal' | 'level_mastered' | 'level_boosted' | 'gap_override';
}

// ═══════════════════════════════════════════════════════════════════════════
// STRENGTH CALCULATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Calculate effective strength accounting for HSK level mastery assumptions.
 *
 * @param rawMetric - The raw metric from practice records
 * @param confidence - Confidence factor (0-1)
 * @param wordHskLevel - HSK level of the word (1-9)
 * @param userCurrentLevel - User's current HSK level (1-9)
 * @param meta - Target metadata (optional, for gap detection)
 */
export function getEffectiveStrength(
  rawMetric: number,
  confidence: number,
  wordHskLevel: number,
  userCurrentLevel: number,
  meta?: TargetMeta
): EffectiveStrength {
  const levelDiff = userCurrentLevel - wordHskLevel;
  const hasGap = meta?.gap ?? false;

  // Gap override: if gap detected, track normally regardless of level
  if (hasGap) {
    const effective = getEffectiveMetric(rawMetric, confidence);
    return {
      rawMetric,
      effectiveMetric: effective,
      shouldShowInReview: effective < MASTERY_CONFIG.reviewThreshold,
      hasGap: true,
      reason: 'gap_override',
    };
  }

  // 2+ levels below: Fully mastered (e.g., HSK 1-2 for HSK 4 user)
  if (levelDiff >= MASTERY_CONFIG.fullyMasteredLevelDiff) {
    return {
      rawMetric,
      effectiveMetric: 100,
      shouldShowInReview: false,
      hasGap: false,
      reason: 'level_mastered',
    };
  }

  // 1 level below: Near mastered (75% boost)
  if (levelDiff === 1) {
    const boosted = Math.min(
      100,
      rawMetric + (100 - rawMetric) * MASTERY_CONFIG.nearMasteredBoost
    );
    const effective = getEffectiveMetric(boosted, confidence);
    return {
      rawMetric,
      effectiveMetric: effective,
      shouldShowInReview: effective < MASTERY_CONFIG.nearMasteredReviewThreshold,
      hasGap: false,
      reason: 'level_boosted',
    };
  }

  // Current level or above: Normal tracking
  const effective = getEffectiveMetric(rawMetric, confidence);
  return {
    rawMetric,
    effectiveMetric: effective,
    shouldShowInReview: effective < MASTERY_CONFIG.reviewThreshold,
    hasGap: false,
    reason: 'normal',
  };
}

/**
 * Check if a word should be assumed mastered based on level.
 */
export function isAssumedMastered(
  wordHskLevel: number,
  userCurrentLevel: number
): boolean {
  return userCurrentLevel - wordHskLevel >= MASTERY_CONFIG.fullyMasteredLevelDiff;
}

// ═══════════════════════════════════════════════════════════════════════════
// GAP DETECTION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Check if a word should be marked as a gap and update if needed.
 * Called when user fails a word that should be mastered.
 *
 * @param targetId - The word ID
 * @param wordHskLevel - HSK level of the word
 * @param userCurrentLevel - User's current HSK level
 * @param wasCorrect - Whether the user got it correct
 */
export async function checkAndMarkGap(
  targetId: string,
  wordHskLevel: number,
  userCurrentLevel: number,
  wasCorrect: boolean
): Promise<boolean> {
  // Only check for gaps in "should be mastered" words
  if (!isAssumedMastered(wordHskLevel, userCurrentLevel)) {
    return false;
  }

  // Get current meta
  const meta = metasCache.get(targetId);
  if (!meta) return false;

  // If they got it correct, don't increment gap count
  if (wasCorrect) {
    return meta.gap;
  }

  // Increment gap count
  const newGc = (meta.gc ?? 0) + 1;

  // Check if threshold reached
  const shouldMarkGap = newGc >= MASTERY_CONFIG.gapThreshold;

  // Update meta
  meta.gc = newGc;
  if (shouldMarkGap && !meta.gap) {
    meta.gap = true;
    log('checkAndMarkGap', `Gap detected for ${targetId} (HSK ${wordHskLevel}, failed ${newGc} times)`);
  }

  // Persist to storage
  try {
    await Storage.updateMetaGap(targetId, meta.gap, meta.gc);
    metasCache.set(targetId, meta);
  } catch (err) {
    logError('checkAndMarkGap', err);
  }

  return meta.gap;
}

/**
 * Clear gap status for a word (after user demonstrates mastery).
 */
export async function clearGap(targetId: string): Promise<void> {
  const meta = metasCache.get(targetId);
  if (!meta) return;

  if (!meta.gap && meta.gc === 0) return; // Already clear

  meta.gap = false;
  meta.gc = 0;

  try {
    await Storage.updateMetaGap(targetId, false, 0);
    metasCache.set(targetId, meta);
    log('clearGap', { targetId });
  } catch (err) {
    logError('clearGap', err);
  }
}

/**
 * Automatically clear gap if word shows strong performance.
 * Call after successful practice of a gap word.
 *
 * @param targetId - The word ID
 * @param metric - Current metric after practice
 * @param wasCorrect - Whether practice was correct
 * @param wasQuick - Whether response was quick (< 2s)
 */
export async function maybeAutoClearGap(
  targetId: string,
  metric: number,
  wasCorrect: boolean,
  wasQuick: boolean
): Promise<void> {
  const meta = metasCache.get(targetId);
  if (!meta || !meta.gap) return;

  // Auto-clear if: correct, quick, and metric is strong
  if (wasCorrect && wasQuick && metric >= 80) {
    await clearGap(targetId);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// QUERIES
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get all words with detected gaps.
 */
export function getGapWords(): string[] {
  const gaps: string[] = [];
  for (const [tid, meta] of metasCache) {
    if (meta.gap) {
      gaps.push(tid);
    }
  }
  return gaps;
}

/**
 * Get gap count for all words (for analytics).
 */
export function getGapStats(): {
  totalGaps: number;
  gapsByLevel: Record<number, number>;
} {
  const gapsByLevel: Record<number, number> = {};
  let totalGaps = 0;

  for (const [, meta] of metasCache) {
    if (meta.gap) {
      totalGaps++;
      const level = meta.lv;
      gapsByLevel[level] = (gapsByLevel[level] ?? 0) + 1;
    }
  }

  return { totalGaps, gapsByLevel };
}

/**
 * Get words that are close to becoming gaps (1 failure away).
 */
export function getAtRiskWords(): string[] {
  const atRisk: string[] = [];
  const userLevel = positionCache?.cl ?? 1;

  for (const [tid, meta] of metasCache) {
    // Only check words that should be mastered
    if (!isAssumedMastered(meta.lv, userLevel)) continue;

    // At risk if gc is 1 below threshold and not yet a gap
    if (!meta.gap && meta.gc === MASTERY_CONFIG.gapThreshold - 1) {
      atRisk.push(tid);
    }
  }

  return atRisk;
}

/**
 * Get mastery summary for current user level.
 */
export function getMasterySummary(): {
  assumedMastered: number;
  nearMastered: number;
  currentLevel: number;
  totalGaps: number;
  gapWords: string[];
} {
  const userLevel = positionCache?.cl ?? 1;
  let assumedMastered = 0;
  let nearMastered = 0;
  let totalGaps = 0;
  const gapWords: string[] = [];

  for (const [tid, meta] of metasCache) {
    const levelDiff = userLevel - meta.lv;

    if (meta.gap) {
      totalGaps++;
      gapWords.push(tid);
    } else if (levelDiff >= MASTERY_CONFIG.fullyMasteredLevelDiff) {
      assumedMastered++;
    } else if (levelDiff === 1) {
      nearMastered++;
    }
  }

  return {
    assumedMastered,
    nearMastered,
    currentLevel: userLevel,
    totalGaps,
    gapWords,
  };
}

