/**
 * Trend Calculations
 * Learning speed, retention, response time, and accuracy trends
 */

import * as Storage from '../../storage';
import { currentUid, logError } from '../state';
import { computeMetric } from '../../compute';
import { TrendData } from './types';
import { DAY, WEEK } from './helpers';

/**
 * Calculate learning speed trend (words learned this week vs last week)
 */
export async function getLearningSpeedTrend(): Promise<TrendData> {
  if (!currentUid) return createEmptyTrend();

  try {
    const now = Date.now();
    const allRecords = await Storage.getAllRecordsForUser(currentUid);

    const thisWeekStart = now - WEEK;
    const lastWeekStart = now - 2 * WEEK;

    let thisWeekNew = 0;
    let lastWeekNew = 0;

    for (const [, records] of allRecords) {
      const sorted = [...records].sort((a, b) => a.ts - b.ts);
      if (sorted.length === 0) continue;

      const firstSeen = sorted[0].ts;
      if (firstSeen >= thisWeekStart) {
        thisWeekNew++;
      } else if (firstSeen >= lastWeekStart && firstSeen < thisWeekStart) {
        lastWeekNew++;
      }
    }

    return createTrend(thisWeekNew, lastWeekNew);
  } catch (err) {
    logError('getLearningSpeedTrend', err);
    return createEmptyTrend();
  }
}

/**
 * Calculate retention trend (average metric now vs 30 days ago)
 */
export async function getRetentionTrend(): Promise<TrendData> {
  if (!currentUid) return createEmptyTrend();

  try {
    const now = Date.now();
    const allRecords = await Storage.getAllRecordsForUser(currentUid);

    let currentSum = 0;
    let previousSum = 0;
    let count = 0;

    for (const [, records] of allRecords) {
      if (records.length === 0) continue;

      const currentMetric = computeMetric(records, now);
      const previousMetric = computeMetric(
        records.filter(r => r.ts < now - 30 * DAY),
        now - 30 * DAY
      );

      currentSum += currentMetric;
      previousSum += previousMetric;
      count++;
    }

    const current = count > 0 ? currentSum / count : 0;
    const previous = count > 0 ? previousSum / count : 0;

    return createTrend(current, previous);
  } catch (err) {
    logError('getRetentionTrend', err);
    return createEmptyTrend();
  }
}

/**
 * Calculate response time trend (average ms this week vs last week)
 */
export async function getResponseTimeTrend(): Promise<TrendData> {
  if (!currentUid) return createEmptyTrend();

  try {
    const now = Date.now();
    const allRecords = await Storage.getAllRecordsForUser(currentUid);

    let thisWeekSum = 0;
    let thisWeekCount = 0;
    let lastWeekSum = 0;
    let lastWeekCount = 0;

    for (const [, records] of allRecords) {
      for (const r of records) {
        if (!r.r || r.d <= 0) continue;

        if (r.ts >= now - WEEK) {
          thisWeekSum += r.d;
          thisWeekCount++;
        } else if (r.ts >= now - 2 * WEEK) {
          lastWeekSum += r.d;
          lastWeekCount++;
        }
      }
    }

    const current = thisWeekCount > 0 ? thisWeekSum / thisWeekCount : 0;
    const previous = lastWeekCount > 0 ? lastWeekSum / lastWeekCount : 0;

    const trend = createTrend(current, previous);
    trend.improving = trend.delta < 0; // Faster = improving

    return trend;
  } catch (err) {
    logError('getResponseTimeTrend', err);
    return createEmptyTrend();
  }
}

/**
 * Calculate accuracy trend (this month vs last month)
 */
export async function getAccuracyTrend(): Promise<TrendData> {
  if (!currentUid) return createEmptyTrend();

  try {
    const now = Date.now();
    const allRecords = await Storage.getAllRecordsForUser(currentUid);

    let thisMonthCorrect = 0;
    let thisMonthTotal = 0;
    let lastMonthCorrect = 0;
    let lastMonthTotal = 0;

    for (const [, records] of allRecords) {
      for (const r of records) {
        if (r.ts >= now - 30 * DAY) {
          thisMonthTotal++;
          if (r.r) thisMonthCorrect++;
        } else if (r.ts >= now - 60 * DAY) {
          lastMonthTotal++;
          if (r.r) lastMonthCorrect++;
        }
      }
    }

    const current = thisMonthTotal > 0 ? (thisMonthCorrect / thisMonthTotal) * 100 : 0;
    const previous = lastMonthTotal > 0 ? (lastMonthCorrect / lastMonthTotal) * 100 : 0;

    return createTrend(current, previous);
  } catch (err) {
    logError('getAccuracyTrend', err);
    return createEmptyTrend();
  }
}

export function createTrend(current: number, previous: number): TrendData {
  const delta = current - previous;
  const percentChange = previous > 0 ? (delta / previous) * 100 : current > 0 ? 100 : 0;

  return {
    current: Math.round(current * 10) / 10,
    previous: Math.round(previous * 10) / 10,
    delta: Math.round(delta * 10) / 10,
    percentChange: Math.round(percentChange),
    improving: delta > 0,
  };
}

export function createEmptyTrend(): TrendData {
  return { current: 0, previous: 0, delta: 0, percentChange: 0, improving: false };
}

