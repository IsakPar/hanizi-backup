/**
 * Engine Wrapped - Monthly learning summary ("Spotify Wrapped" style)
 *
 * Generates monthly summaries with:
 * - Words learned, mastered, practiced
 * - Time spent learning
 * - Streak performance
 * - Skill improvements
 * - Fun insights (top confused pairs, fastest recalls, etc.)
 * - Comparison with previous month
 */

import { K, TrackingRecord } from '../types';
import * as Storage from '../storage';
import { currentUid, metricsCache, log, logError } from './state';
import { computeMetric } from '../compute';
import { getConfusionPairs } from './confusion';

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

export interface MonthlyStats {
  /** Month identifier (YYYY-MM) */
  month: string;

  // Core metrics
  wordsLearned: number;              // New words encountered
  wordsMastered: number;             // Words that crossed 70% threshold
  wordsReviewed: number;             // Total unique words practiced
  totalPracticeEvents: number;       // Total practice events
  totalTimeMinutes: number;          // Total time spent (minutes)

  // Streaks
  longestStreak: number;             // Best streak this month
  activeDays: number;                // Days with at least 1 event
  perfectWeeks: number;              // Weeks with 7/7 active days

  // Performance
  averageAccuracy: number;           // % correct (0-100)
  averageResponseMs: number;         // Avg response time
  fastestResponseMs: number;         // Best response time

  // Vocabulary state at end of month
  vocabSnapshot: {
    critical: number;
    weak: number;
    stable: number;
    strong: number;
  };

  // Fun insights
  mostPracticedWord: string | null;  // Word with most events
  mostImprovedWord: string | null;   // Biggest metric gain
  mostConfusedPair: [string, string] | null;  // Top confusion pair
}

export interface MonthlyWrap {
  current: MonthlyStats;
  previous: MonthlyStats | null;
  comparison: MonthlyComparison | null;
}

export interface MonthlyComparison {
  wordsLearnedDelta: number;         // +/- compared to last month
  wordsMasteredDelta: number;
  totalTimeDelta: number;            // In minutes
  accuracyDelta: number;             // +/- percentage points
  streakDelta: number;
  activeDaysDelta: number;

  // Highlights
  improved: boolean;                 // Overall improvement?
  highlights: string[];              // Human-readable highlights
}

// ═══════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get month string (YYYY-MM) from timestamp
 */
function getMonthKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Get start and end timestamps for a month
 */
function getMonthBounds(monthKey: string): { start: number; end: number } {
  const [year, month] = monthKey.split('-').map(Number);
  const start = new Date(year, month - 1, 1, 0, 0, 0, 0).getTime();
  const end = new Date(year, month, 0, 23, 59, 59, 999).getTime();
  return { start, end };
}

/**
 * Get previous month key
 */
function getPreviousMonthKey(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  if (month === 1) {
    return `${year - 1}-12`;
  }
  return `${year}-${String(month - 1).padStart(2, '0')}`;
}

/**
 * Get current month key
 */
function getCurrentMonthKey(): string {
  return getMonthKey(Date.now());
}

// ═══════════════════════════════════════════════════════════════════════════
// STATS CALCULATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Calculate monthly stats from records
 */
async function calculateMonthlyStats(monthKey: string): Promise<MonthlyStats> {
  if (!currentUid) {
    return createEmptyStats(monthKey);
  }

  try {
    const { start, end } = getMonthBounds(monthKey);
    const allRecords = await Storage.getAllRecordsForUser(currentUid);

    // Filter to this month's records
    const monthRecords: TrackingRecord[] = [];
    const wordEvents = new Map<string, TrackingRecord[]>();

    for (const [tid, records] of allRecords) {
      const monthlyForWord = records.filter(r => r.ts >= start && r.ts <= end);
      if (monthlyForWord.length > 0) {
        monthRecords.push(...monthlyForWord);
        wordEvents.set(tid, monthlyForWord);
      }
    }

    if (monthRecords.length === 0) {
      return createEmptyStats(monthKey);
    }

    // Core metrics
    const wordsReviewed = wordEvents.size;
    const totalPracticeEvents = monthRecords.length;

    // Words learned (first event in this month AND no events before)
    let wordsLearned = 0;
    for (const [tid, records] of allRecords) {
      const allSorted = [...records].sort((a, b) => a.ts - b.ts);
      if (allSorted.length > 0 && allSorted[0].ts >= start && allSorted[0].ts <= end) {
        wordsLearned++;
      }
    }

    // Words mastered (crossed 70% this month)
    let wordsMastered = 0;
    for (const [tid, records] of allRecords) {
      const before = records.filter(r => r.ts < start);
      const during = records.filter(r => r.ts >= start && r.ts <= end);

      if (during.length === 0) continue;

      const metricBefore = before.length > 0 ? computeMetric(before, start) : 0;
      const metricAfter = computeMetric([...before, ...during], end);

      if (metricBefore < 70 && metricAfter >= 70) {
        wordsMastered++;
      }
    }

    // Time and performance
    let totalDurationMs = 0;
    let correctCount = 0;
    let fastestMs = Infinity;
    let totalResponseMs = 0;

    for (const r of monthRecords) {
      totalDurationMs += r.d;
      totalResponseMs += r.d;
      if (r.r) correctCount++;
      if (r.d > 0 && r.d < fastestMs) fastestMs = r.d;
    }

    const totalTimeMinutes = Math.round(totalDurationMs / 60000);
    const averageAccuracy = Math.round((correctCount / totalPracticeEvents) * 100);
    const averageResponseMs = Math.round(totalResponseMs / totalPracticeEvents);

    // Active days and streaks
    const activeDates = new Set<string>();
    for (const r of monthRecords) {
      const date = new Date(r.ts).toISOString().split('T')[0];
      activeDates.add(date);
    }
    const activeDays = activeDates.size;

    // Calculate longest streak in month
    const sortedDates = [...activeDates].sort();
    let longestStreak = 0;
    let currentStreak = 0;
    let lastDate: Date | null = null;

    for (const dateStr of sortedDates) {
      const date = new Date(dateStr);
      if (lastDate) {
        const diffDays = (date.getTime() - lastDate.getTime()) / K.D;
        if (diffDays === 1) {
          currentStreak++;
        } else {
          currentStreak = 1;
        }
      } else {
        currentStreak = 1;
      }
      longestStreak = Math.max(longestStreak, currentStreak);
      lastDate = date;
    }

    // Perfect weeks (7 consecutive days)
    let perfectWeeks = 0;
    let weekStreak = 0;
    lastDate = null;

    for (const dateStr of sortedDates) {
      const date = new Date(dateStr);
      if (lastDate) {
        const diffDays = (date.getTime() - lastDate.getTime()) / K.D;
        if (diffDays === 1) {
          weekStreak++;
          if (weekStreak >= 7) {
            perfectWeeks++;
            weekStreak = 0;
          }
        } else {
          weekStreak = 1;
        }
      } else {
        weekStreak = 1;
      }
      lastDate = date;
    }

    // Most practiced word
    let mostPracticedWord: string | null = null;
    let maxEvents = 0;
    for (const [tid, events] of wordEvents) {
      if (events.length > maxEvents) {
        maxEvents = events.length;
        mostPracticedWord = tid;
      }
    }

    // Most improved word
    let mostImprovedWord: string | null = null;
    let maxImprovement = 0;
    for (const [tid, records] of allRecords) {
      const before = records.filter(r => r.ts < start);
      const during = records.filter(r => r.ts >= start && r.ts <= end);

      if (during.length === 0) continue;

      const metricBefore = before.length > 0 ? computeMetric(before, start) : 0;
      const metricAfter = computeMetric([...before, ...during], end);
      const improvement = metricAfter - metricBefore;

      if (improvement > maxImprovement) {
        maxImprovement = improvement;
        mostImprovedWord = tid;
      }
    }

    // Vocab snapshot (current state at end of month)
    let critical = 0, weak = 0, stable = 0, strong = 0;
    for (const [tid] of wordEvents) {
      const metric = metricsCache.get(tid) ?? 0;
      if (metric < 30) critical++;
      else if (metric < 50) weak++;
      else if (metric < 70) stable++;
      else strong++;
    }

    // Most confused pair (from confusion table)
    let mostConfusedPair: [string, string] | null = null;
    try {
      const confusions = await getConfusionPairs(1);
      if (confusions.length > 0) {
        mostConfusedPair = [confusions[0].targetId, confusions[0].confusedWithId];
      }
    } catch {
      // Ignore if table doesn't exist yet
    }

    return {
      month: monthKey,
      wordsLearned,
      wordsMastered,
      wordsReviewed,
      totalPracticeEvents,
      totalTimeMinutes,
      longestStreak,
      activeDays,
      perfectWeeks,
      averageAccuracy,
      averageResponseMs,
      fastestResponseMs: fastestMs === Infinity ? 0 : fastestMs,
      vocabSnapshot: { critical, weak, stable, strong },
      mostPracticedWord,
      mostImprovedWord,
      mostConfusedPair,
    };
  } catch (err) {
    logError('calculateMonthlyStats', err);
    return createEmptyStats(monthKey);
  }
}

function createEmptyStats(monthKey: string): MonthlyStats {
  return {
    month: monthKey,
    wordsLearned: 0,
    wordsMastered: 0,
    wordsReviewed: 0,
    totalPracticeEvents: 0,
    totalTimeMinutes: 0,
    longestStreak: 0,
    activeDays: 0,
    perfectWeeks: 0,
    averageAccuracy: 0,
    averageResponseMs: 0,
    fastestResponseMs: 0,
    vocabSnapshot: { critical: 0, weak: 0, stable: 0, strong: 0 },
    mostPracticedWord: null,
    mostImprovedWord: null,
    mostConfusedPair: null,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// COMPARISON
// ═══════════════════════════════════════════════════════════════════════════

function compareMonths(current: MonthlyStats, previous: MonthlyStats): MonthlyComparison {
  const wordsLearnedDelta = current.wordsLearned - previous.wordsLearned;
  const wordsMasteredDelta = current.wordsMastered - previous.wordsMastered;
  const totalTimeDelta = current.totalTimeMinutes - previous.totalTimeMinutes;
  const accuracyDelta = current.averageAccuracy - previous.averageAccuracy;
  const streakDelta = current.longestStreak - previous.longestStreak;
  const activeDaysDelta = current.activeDays - previous.activeDays;

  // Determine if overall improved
  const positives = [
    wordsLearnedDelta > 0,
    wordsMasteredDelta > 0,
    accuracyDelta > 0,
    streakDelta > 0,
    activeDaysDelta > 0,
  ].filter(Boolean).length;

  const improved = positives >= 3;

  // Generate highlights
  const highlights: string[] = [];

  if (wordsLearnedDelta > 0) {
    highlights.push(`You learned ${wordsLearnedDelta} more words than last month!`);
  } else if (wordsLearnedDelta < 0) {
    highlights.push(`Focus on new words - you learned ${Math.abs(wordsLearnedDelta)} fewer than last month.`);
  }

  if (wordsMasteredDelta > 0) {
    highlights.push(`${wordsMasteredDelta} more words mastered - great retention!`);
  }

  if (accuracyDelta >= 5) {
    highlights.push(`Your accuracy improved by ${accuracyDelta}%! 🎯`);
  } else if (accuracyDelta <= -5) {
    highlights.push(`Accuracy dropped ${Math.abs(accuracyDelta)}% - try slowing down.`);
  }

  if (streakDelta > 0) {
    highlights.push(`New streak record: ${current.longestStreak} days! 🔥`);
  }

  if (current.perfectWeeks > 0) {
    highlights.push(`${current.perfectWeeks} perfect week${current.perfectWeeks > 1 ? 's' : ''} this month!`);
  }

  if (totalTimeDelta > 60) {
    highlights.push(`You studied ${Math.round(totalTimeDelta / 60)} more hours than last month!`);
  }

  // Add a fallback if no highlights
  if (highlights.length === 0) {
    if (current.totalPracticeEvents > 0) {
      highlights.push(`Keep going! You practiced ${current.wordsReviewed} words this month.`);
    } else {
      highlights.push(`Start your learning journey this month!`);
    }
  }

  return {
    wordsLearnedDelta,
    wordsMasteredDelta,
    totalTimeDelta,
    accuracyDelta,
    streakDelta,
    activeDaysDelta,
    improved,
    highlights,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// PUBLIC API
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get the full monthly wrap for current month
 */
export async function getMonthlyWrap(): Promise<MonthlyWrap> {
  const currentMonth = getCurrentMonthKey();
  const previousMonth = getPreviousMonthKey(currentMonth);

  log('getMonthlyWrap', { currentMonth, previousMonth });

  const [current, previous] = await Promise.all([
    calculateMonthlyStats(currentMonth),
    calculateMonthlyStats(previousMonth),
  ]);

  const hasPreviousData = previous.totalPracticeEvents > 0;

  return {
    current,
    previous: hasPreviousData ? previous : null,
    comparison: hasPreviousData ? compareMonths(current, previous) : null,
  };
}

/**
 * Get stats for a specific month
 */
export async function getMonthStats(monthKey: string): Promise<MonthlyStats> {
  return calculateMonthlyStats(monthKey);
}

/**
 * Get list of months with activity
 */
export async function getActiveMonths(): Promise<string[]> {
  if (!currentUid) return [];

  try {
    const allRecords = await Storage.getAllRecordsForUser(currentUid);
    const months = new Set<string>();

    for (const [, records] of allRecords) {
      for (const r of records) {
        months.add(getMonthKey(r.ts));
      }
    }

    return [...months].sort().reverse(); // Most recent first
  } catch (err) {
    logError('getActiveMonths', err);
    return [];
  }
}

/**
 * Get comparison between any two months
 */
export async function compareMonthStats(
  month1: string,
  month2: string
): Promise<MonthlyComparison | null> {
  const [stats1, stats2] = await Promise.all([
    calculateMonthlyStats(month1),
    calculateMonthlyStats(month2),
  ]);

  if (stats1.totalPracticeEvents === 0 || stats2.totalPracticeEvents === 0) {
    return null;
  }

  return compareMonths(stats1, stats2);
}

