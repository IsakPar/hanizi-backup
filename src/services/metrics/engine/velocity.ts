/**
 * Engine Velocity - Vocabulary progress tracking
 *
 * Tracks how words move through mastery stages over time.
 * Key metric for Monthly Wrapped and profile stats.
 */

import { K } from '../types';
import { computeMetric } from '../compute';
import * as Storage from '../storage';
import { currentUid, metricsCache, logError } from './state';

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

export interface VocabVelocity {
  /** Words with first interaction in this period */
  wordsLearned: number;
  /** Words that crossed 70% threshold in this period */
  wordsMastered: number;
  /** Words that dropped below 50% in this period */
  wordsDeclined: number;
  /** The period measured (in days) */
  periodDays: number;
}

// Thresholds
const MASTERY_THRESHOLD = 70;
const DECLINE_THRESHOLD = 50;

// ═══════════════════════════════════════════════════════════════════════════
// VELOCITY CALCULATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Calculate vocabulary velocity over a period.
 *
 * - wordsLearned: First interaction happened in this period
 * - wordsMastered: Metric crossed from <70 to >=70
 * - wordsDeclined: Metric crossed from >=50 to <50
 */
export async function getVocabVelocity(days: number = 7): Promise<VocabVelocity> {
  if (!currentUid) {
    return { wordsLearned: 0, wordsMastered: 0, wordsDeclined: 0, periodDays: days };
  }

  try {
    const allRecords = await Storage.getAllRecordsForUser(currentUid);
    const now = Date.now();
    const cutoff = now - days * K.D;

    let wordsLearned = 0;
    let wordsMastered = 0;
    let wordsDeclined = 0;

    for (const [tid, records] of allRecords) {
      // Sort chronologically
      const sorted = [...records].sort((a, b) => a.ts - b.ts);

      // Split into before and during period
      const beforePeriod = sorted.filter((r) => r.ts < cutoff);
      const duringPeriod = sorted.filter((r) => r.ts >= cutoff);

      // Skip if no activity in period
      if (duringPeriod.length === 0) continue;

      // New word this period?
      if (beforePeriod.length === 0) {
        wordsLearned++;
      }

      // Calculate metrics before and after
      const metricBefore =
        beforePeriod.length > 0 ? computeMetric(beforePeriod, cutoff) : 0;
      const metricNow = metricsCache.get(tid) ?? computeMetric(sorted, now);

      // Crossed mastery threshold? (< 70 → >= 70)
      if (metricBefore < MASTERY_THRESHOLD && metricNow >= MASTERY_THRESHOLD) {
        wordsMastered++;
      }

      // Crossed decline threshold? (>= 50 → < 50)
      if (metricBefore >= DECLINE_THRESHOLD && metricNow < DECLINE_THRESHOLD) {
        wordsDeclined++;
      }
    }

    return {
      wordsLearned,
      wordsMastered,
      wordsDeclined,
      periodDays: days,
    };
  } catch (err) {
    logError('getVocabVelocity', err);
    return { wordsLearned: 0, wordsMastered: 0, wordsDeclined: 0, periodDays: days };
  }
}

/**
 * Get velocity for a specific month (for Monthly Wrapped).
 *
 * @param year - e.g., 2026
 * @param month - 1-12
 */
export async function getMonthlyVelocity(
  year: number,
  month: number
): Promise<VocabVelocity> {
  if (!currentUid) {
    return { wordsLearned: 0, wordsMastered: 0, wordsDeclined: 0, periodDays: 0 };
  }

  try {
    // Calculate month boundaries
    const startOfMonth = new Date(year, month - 1, 1).getTime();
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999).getTime();
    const daysInMonth = new Date(year, month, 0).getDate();

    const allRecords = await Storage.getAllRecordsForUser(currentUid);

    let wordsLearned = 0;
    let wordsMastered = 0;
    let wordsDeclined = 0;

    for (const [tid, records] of allRecords) {
      const sorted = [...records].sort((a, b) => a.ts - b.ts);

      const beforeMonth = sorted.filter((r) => r.ts < startOfMonth);
      const duringMonth = sorted.filter(
        (r) => r.ts >= startOfMonth && r.ts <= endOfMonth
      );
      const upToEndOfMonth = sorted.filter((r) => r.ts <= endOfMonth);

      if (duringMonth.length === 0) continue;

      // New word this month?
      if (beforeMonth.length === 0) {
        wordsLearned++;
      }

      // Metrics
      const metricBefore =
        beforeMonth.length > 0 ? computeMetric(beforeMonth, startOfMonth) : 0;
      const metricEnd =
        upToEndOfMonth.length > 0 ? computeMetric(upToEndOfMonth, endOfMonth) : 0;

      if (metricBefore < MASTERY_THRESHOLD && metricEnd >= MASTERY_THRESHOLD) {
        wordsMastered++;
      }

      if (metricBefore >= DECLINE_THRESHOLD && metricEnd < DECLINE_THRESHOLD) {
        wordsDeclined++;
      }
    }

    return {
      wordsLearned,
      wordsMastered,
      wordsDeclined,
      periodDays: daysInMonth,
    };
  } catch (err) {
    logError('getMonthlyVelocity', err);
    return { wordsLearned: 0, wordsMastered: 0, wordsDeclined: 0, periodDays: 0 };
  }
}

