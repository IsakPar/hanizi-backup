/**
 * Personal Records
 * Track user's best achievements
 */

import * as Storage from '../../storage';
import { currentUid, logError } from '../state';
import { getActivityHistory, DailyActivity } from '../activity';
import { PersonalRecords } from './types';
import { DAY, getDateString } from './helpers';

/**
 * Get all personal records
 */
export async function getPersonalRecords(): Promise<PersonalRecords> {
  if (!currentUid) return createEmptyRecords();

  try {
    const allRecords = await Storage.getAllRecordsForUser(currentUid);
    const activity = await getActivityHistory(365);

    // Longest streak
    let longestStreak = 0;
    let longestStreakDate: string | null = null;
    let currentStreak = 0;
    let streakStartDate: string | null = null;

    const sortedActivity = [...activity].sort((a: DailyActivity, b: DailyActivity) =>
      a.date.localeCompare(b.date)
    );
    let lastDate: Date | null = null;

    for (const day of sortedActivity) {
      const thisDate = new Date(day.date);

      if (lastDate) {
        const diffDays = (thisDate.getTime() - lastDate.getTime()) / DAY;
        if (diffDays === 1) {
          currentStreak++;
        } else {
          if (currentStreak > longestStreak) {
            longestStreak = currentStreak;
            longestStreakDate = streakStartDate;
          }
          currentStreak = 1;
          streakStartDate = day.date;
        }
      } else {
        currentStreak = 1;
        streakStartDate = day.date;
      }
      lastDate = thisDate;
    }
    if (currentStreak > longestStreak) {
      longestStreak = currentStreak;
      longestStreakDate = streakStartDate;
    }

    // Fastest recall
    let fastestMs = Infinity;
    let fastestTid: string | null = null;
    let fastestDate: string | null = null;

    // Most words in a day
    const dailyCounts = new Map<string, number>();

    // Best accuracy day (min 10 events)
    const dailyStats = new Map<string, { correct: number; total: number }>();

    for (const [tid, records] of allRecords) {
      for (const r of records) {
        const date = getDateString(r.ts);

        if (r.r && r.d > 0 && r.d < fastestMs) {
          fastestMs = r.d;
          fastestTid = tid;
          fastestDate = date;
        }

        dailyCounts.set(date, (dailyCounts.get(date) ?? 0) + 1);

        const stats = dailyStats.get(date) ?? { correct: 0, total: 0 };
        stats.total++;
        if (r.r) stats.correct++;
        dailyStats.set(date, stats);
      }
    }

    // Most words in a day
    let mostWordsInDay = 0;
    let mostWordsDate: string | null = null;
    for (const [date, count] of dailyCounts) {
      if (count > mostWordsInDay) {
        mostWordsInDay = count;
        mostWordsDate = date;
      }
    }

    // Best accuracy day
    let bestAccuracy = 0;
    let bestAccuracyDate: string | null = null;
    let perfectDays = 0;

    for (const [date, stats] of dailyStats) {
      if (stats.total < 10) continue;

      const acc = (stats.correct / stats.total) * 100;
      if (acc > bestAccuracy) {
        bestAccuracy = acc;
        bestAccuracyDate = date;
      }
      if (acc === 100) perfectDays++;
    }

    // Longest session
    let longestSession = 0;
    let longestSessionDate: string | null = null;

    for (const day of activity as DailyActivity[]) {
      const mins = Math.round((day.durationMs ?? 0) / 60000);
      if (mins > longestSession) {
        longestSession = mins;
        longestSessionDate = day.date;
      }
    }

    return {
      longestStreak: { value: longestStreak, date: longestStreakDate },
      fastestRecall: {
        targetId: fastestTid,
        ms: fastestMs === Infinity ? 0 : Math.round(fastestMs),
        date: fastestDate,
      },
      mostWordsInDay: { count: mostWordsInDay, date: mostWordsDate },
      longestSession: { minutes: longestSession, date: longestSessionDate },
      perfectDays,
      bestAccuracyDay: { accuracy: Math.round(bestAccuracy), date: bestAccuracyDate },
    };
  } catch (err) {
    logError('getPersonalRecords', err);
    return createEmptyRecords();
  }
}

export function createEmptyRecords(): PersonalRecords {
  return {
    longestStreak: { value: 0, date: null },
    fastestRecall: { targetId: null, ms: 0, date: null },
    mostWordsInDay: { count: 0, date: null },
    longestSession: { minutes: 0, date: null },
    perfectDays: 0,
    bestAccuracyDay: { accuracy: 0, date: null },
  };
}

