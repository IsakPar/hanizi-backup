/**
 * Engine Analytics - Summary statistics
 *
 * Provides meaningful learning insights, not vanity metrics.
 */

import { K, M } from '../types';
import * as Storage from '../storage';
import { metricsCache, currentUid, logError } from './state';

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

export interface BucketCounts {
  fresh: number;
  stable: number;
  weak: number;
  critical: number;
}

export interface MeaningfulInsights {
  /** Words with demonstrated retention (metric >= 70) */
  wordsMastered: number;
  /** Words practiced but not yet mastered */
  wordsInProgress: number;
  /** % of practiced words that are stable or better (>= 50) */
  retentionRate: number;
  /** Accuracy from last 7 days (correct / total) */
  recentAccuracy: number;
  /** Total practice events in last 7 days */
  recentEventCount: number;
  /** Whether we have enough data to show insights */
  hasEnoughData: boolean;
}

// Thresholds for meaningful metrics
const MASTERY_THRESHOLD = 70;      // Metric >= 70 = "learned"
const STABLE_THRESHOLD = 50;       // Metric >= 50 = "stable"
const MIN_WORDS_FOR_INSIGHTS = 5;  // Need at least 5 words practiced
const MIN_EVENTS_FOR_INSIGHTS = 10; // Need at least 10 events

// ═══════════════════════════════════════════════════════════════════════════
// ANALYTICS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get vocabulary bucket distribution
 */
export function getBuckets(): BucketCounts {
  const counts: BucketCounts = { fresh: 0, stable: 0, weak: 0, critical: 0 };

  for (const m of metricsCache.values()) {
    if (m >= 80) counts.fresh++;
    else if (m >= 50) counts.stable++;
    else if (m >= 20) counts.weak++;
    else counts.critical++;
  }

  return counts;
}

/**
 * Get average metric across all targets
 * @deprecated Use getMeaningfulInsights() instead
 */
export function getAverageMetric(): number {
  if (metricsCache.size === 0) return 0;

  let sum = 0;
  for (const m of metricsCache.values()) {
    sum += m;
  }
  return sum / metricsCache.size;
}

/**
 * Get total words learned (any interaction)
 * @deprecated Use getWordsMastered() for meaningful count
 */
export function getTotalWordsLearned(): number {
  return metricsCache.size;
}

// ═══════════════════════════════════════════════════════════════════════════
// MEANINGFUL METRICS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get count of words with demonstrated retention (metric >= 70)
 */
export function getWordsMastered(): number {
  let count = 0;
  for (const m of metricsCache.values()) {
    if (m >= MASTERY_THRESHOLD) count++;
  }
  return count;
}

/**
 * Get count of words in progress (practiced but not mastered)
 */
export function getWordsInProgress(): number {
  let count = 0;
  for (const m of metricsCache.values()) {
    if (m > 0 && m < MASTERY_THRESHOLD) count++;
  }
  return count;
}

/**
 * Get retention rate: % of practiced words that are stable or better
 */
export function getRetentionRate(): number {
  if (metricsCache.size === 0) return 0;

  let stableOrBetter = 0;
  for (const m of metricsCache.values()) {
    if (m >= STABLE_THRESHOLD) stableOrBetter++;
  }

  return Math.round((stableOrBetter / metricsCache.size) * 100);
}

/**
 * Get accuracy from recent activity (last N days)
 */
export async function getRecentAccuracy(days: number = 7): Promise<{ accuracy: number; eventCount: number }> {
  if (!currentUid) return { accuracy: 0, eventCount: 0 };

  try {
    const now = Date.now();
    const cutoff = now - (days * K.D);

    const records = await Storage.getActivityHistory(currentUid, cutoff, now);

    if (records.length === 0) return { accuracy: 0, eventCount: 0 };

    let correct = 0;
    for (const rec of records) {
      if (rec.r) correct++;
    }

    return {
      accuracy: Math.round((correct / records.length) * 100),
      eventCount: records.length,
    };
  } catch {
    return { accuracy: 0, eventCount: 0 };
  }
}

/**
 * Check if we have enough data to show meaningful insights
 */
export function hasEnoughDataForInsights(): boolean {
  return metricsCache.size >= MIN_WORDS_FOR_INSIGHTS;
}

/**
 * Get all meaningful insights in one call
 */
export async function getMeaningfulInsights(): Promise<MeaningfulInsights> {
  const wordsMastered = getWordsMastered();
  const wordsInProgress = getWordsInProgress();
  const retentionRate = getRetentionRate();
  const { accuracy: recentAccuracy, eventCount: recentEventCount } = await getRecentAccuracy(7);

  const hasEnoughData = metricsCache.size >= MIN_WORDS_FOR_INSIGHTS &&
                        recentEventCount >= MIN_EVENTS_FOR_INSIGHTS;

  return {
    wordsMastered,
    wordsInProgress,
    retentionRate,
    recentAccuracy,
    recentEventCount,
    hasEnoughData,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// SKILL SCORES
// ═══════════════════════════════════════════════════════════════════════════

export interface SkillScores {
  /** Vocabulary recognition and recall (0-100) */
  vocab: number;
  /** Grammar pattern accuracy (0-100) */
  grammar: number;
  /** Reading comprehension from stories (0-100) */
  reading: number;
  /** Listening comprehension (0-100) */
  listening: number;
  /** Speech/pronunciation practice (0-100) */
  speaking: number;
}

/**
 * Get skill scores aggregated by practice mode.
 * Returns 0-100 accuracy for each skill category based on recent activity.
 *
 * Mapping:
 * - vocab: flashcard (FC), quiz (MC), typing (TP) with word targets
 * - grammar: lesson events with grammar targets
 * - reading: story context (ST)
 * - listening: lesson listening mode (approximated)
 * - speaking: speech practice (SP)
 */
export async function getSkillScores(days: number = 30): Promise<SkillScores> {
  if (!currentUid) {
    return { vocab: 0, grammar: 0, reading: 0, listening: 0, speaking: 0 };
  }

  try {
    const now = Date.now();
    const cutoff = now - days * K.D;

    const records = await Storage.getActivityHistory(currentUid, cutoff, now);

    if (records.length === 0) {
      return { vocab: 0, grammar: 0, reading: 0, listening: 0, speaking: 0 };
    }

    // Aggregate by skill category
    const skillData: Record<string, { correct: number; total: number }> = {
      vocab: { correct: 0, total: 0 },
      grammar: { correct: 0, total: 0 },
      reading: { correct: 0, total: 0 },
      listening: { correct: 0, total: 0 },
      speaking: { correct: 0, total: 0 },
    };

    for (const rec of records) {
      const mode = rec.m;
      let skill: string | null = null;

      // Map mode flags to skill categories
      if (mode & M.SP) {
        // Speech practice
        skill = 'speaking';
      } else if (mode & M.ST) {
        // Story context = reading comprehension
        skill = 'reading';
      } else if (mode & M.FC || mode & M.MC || mode & M.TP) {
        // Direct practice (flashcard, quiz, typing)
        if (rec.tt === 0) {
          skill = 'vocab';
        } else {
          skill = 'grammar';
        }
      } else if (mode & M.LS) {
        // Lesson context
        if (rec.tt === 1) {
          skill = 'grammar';
        } else {
          skill = 'vocab';
        }
      }

      if (skill && skillData[skill]) {
        skillData[skill].total++;
        if (rec.r) skillData[skill].correct++;
      }
    }

    // Calculate percentages
    const calcScore = (data: { correct: number; total: number }): number => {
      if (data.total === 0) return 0;
      return Math.round((data.correct / data.total) * 100);
    };

    return {
      vocab: calcScore(skillData.vocab),
      grammar: calcScore(skillData.grammar),
      reading: calcScore(skillData.reading),
      listening: calcScore(skillData.listening),
      speaking: calcScore(skillData.speaking),
    };
  } catch (err) {
    logError('getSkillScores', err);
    return { vocab: 0, grammar: 0, reading: 0, listening: 0, speaking: 0 };
  }
}

/**
 * Get the user's strongest and weakest skills.
 */
export async function getSkillSummary(days: number = 30): Promise<{
  strongest: keyof SkillScores | null;
  weakest: keyof SkillScores | null;
  scores: SkillScores;
}> {
  const scores = await getSkillScores(days);

  // Find skills with data (non-zero)
  const entries = Object.entries(scores).filter(([, v]) => v > 0) as Array<
    [keyof SkillScores, number]
  >;

  if (entries.length === 0) {
    return { strongest: null, weakest: null, scores };
  }

  const sorted = entries.sort((a, b) => b[1] - a[1]);
  const strongest = sorted[0][0];
  const weakest = sorted[sorted.length - 1][0];

  return { strongest, weakest, scores };
}
