/**
 * Session Patterns
 * Analyze optimal learning times and session behavior
 */

import { TrackingRecord } from '../../types';
import * as Storage from '../../storage';
import { currentUid, logError } from '../state';
import { SessionPattern } from './types';
import { getHour, isWeekend } from './helpers';

/**
 * Analyze session patterns to find optimal learning times
 */
export async function getSessionPatterns(): Promise<SessionPattern> {
  if (!currentUid) return createEmptySessionPattern();

  try {
    const allRecords = await Storage.getAllRecordsForUser(currentUid);

    // Group by hour
    const hourStats = new Map<number, { correct: number; total: number }>();
    for (let h = 0; h < 24; h++) {
      hourStats.set(h, { correct: 0, total: 0 });
    }

    // Weekend vs weekday
    let weekendCorrect = 0, weekendTotal = 0;
    let weekdayCorrect = 0, weekdayTotal = 0;

    // Session tracking
    const sessions: number[] = [];
    let currentSessionStart = 0;
    let lastEventTime = 0;
    const SESSION_GAP = 30 * 60 * 1000; // 30 min gap = new session

    const allEvents: TrackingRecord[] = [];
    for (const [, records] of allRecords) {
      allEvents.push(...records);
    }
    allEvents.sort((a, b) => a.ts - b.ts);

    for (const r of allEvents) {
      // Hour stats
      const hour = getHour(r.ts);
      const stats = hourStats.get(hour)!;
      stats.total++;
      if (r.r) stats.correct++;

      // Weekend vs weekday
      if (isWeekend(r.ts)) {
        weekendTotal++;
        if (r.r) weekendCorrect++;
      } else {
        weekdayTotal++;
        if (r.r) weekdayCorrect++;
      }

      // Session tracking
      if (lastEventTime === 0 || r.ts - lastEventTime > SESSION_GAP) {
        if (currentSessionStart > 0) {
          sessions.push(lastEventTime - currentSessionStart);
        }
        currentSessionStart = r.ts;
      }
      lastEventTime = r.ts;
    }

    // Close last session
    if (currentSessionStart > 0 && lastEventTime > currentSessionStart) {
      sessions.push(lastEventTime - currentSessionStart);
    }

    // Find best/worst hours
    let bestHour = 9, bestAcc = 0;
    let worstHour = 9, worstAcc = 100;

    for (const [hour, stats] of hourStats) {
      if (stats.total < 10) continue;

      const acc = (stats.correct / stats.total) * 100;
      if (acc > bestAcc) {
        bestHour = hour;
        bestAcc = acc;
      }
      if (acc < worstAcc) {
        worstHour = hour;
        worstAcc = acc;
      }
    }

    // Average session length
    const avgSessionMs = sessions.length > 0
      ? sessions.reduce((a, b) => a + b, 0) / sessions.length
      : 0;

    // Weekend vs weekday difference
    const weekendAcc = weekendTotal > 0 ? (weekendCorrect / weekendTotal) * 100 : 0;
    const weekdayAcc = weekdayTotal > 0 ? (weekdayCorrect / weekdayTotal) * 100 : 0;

    return {
      bestHour,
      bestHourAccuracy: Math.round(bestAcc),
      worstHour,
      avgSessionMinutes: Math.round(avgSessionMs / 60000),
      optimalSessionMinutes: 15,
      weekendVsWeekday: Math.round(weekendAcc - weekdayAcc),
    };
  } catch (err) {
    logError('getSessionPatterns', err);
    return createEmptySessionPattern();
  }
}

export function createEmptySessionPattern(): SessionPattern {
  return {
    bestHour: 9,
    bestHourAccuracy: 0,
    worstHour: 22,
    avgSessionMinutes: 0,
    optimalSessionMinutes: 15,
    weekendVsWeekday: 0,
  };
}

