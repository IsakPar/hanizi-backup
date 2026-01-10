/**
 * Engine Activity - Activity history and streaks
 */

import { K } from '../types';
import * as Storage from '../storage';
import { currentUid, logError } from './state';

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

export interface DailyActivity {
  date: string;
  eventCount: number;
  correctCount: number;
  durationMs: number;
  uniqueWords: number;
  /** Sum of weighted scores: Σ(weight × (correct ? 1 : -0.5)) */
  weightedScore: number;
}

export interface StreakInfo {
  current: number;
  longest: number;
  lastActiveDate: string | null;
}

// ═══════════════════════════════════════════════════════════════════════════
// ACTIVITY HISTORY
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get activity history for the last N days
 */
export async function getActivityHistory(days: number = 30): Promise<DailyActivity[]> {
  if (!currentUid) return [];

  try {
    const now = Date.now();
    const cutoff = now - (days * K.D);

    const records = await Storage.getActivityHistory(currentUid, cutoff, now);

    const byDate = new Map<string, { 
      events: number; 
      correct: number; 
      duration: number; 
      words: Set<string>;
      weightedScore: number;
    }>();

    for (const rec of records) {
      const date = new Date(rec.ts).toISOString().split('T')[0];
      const entry = byDate.get(date) || { 
        events: 0, 
        correct: 0, 
        duration: 0, 
        words: new Set(),
        weightedScore: 0,
      };

      entry.events++;
      if (rec.r) entry.correct++;
      entry.duration += rec.d || 0;
      entry.words.add(rec.tid);
      
      // Calculate weighted score: weight × (correct ? +1 : -0.5)
      const weight = rec.w ?? 1;
      const sign = rec.r ? 1 : -0.5;
      entry.weightedScore += weight * sign;

      byDate.set(date, entry);
    }

    const result: DailyActivity[] = [];
    for (const [date, data] of byDate) {
      result.push({
        date,
        eventCount: data.events,
        correctCount: data.correct,
        durationMs: data.duration,
        uniqueWords: data.words.size,
        weightedScore: Math.max(0, data.weightedScore), // Floor at 0
      });
    }

    return result.sort((a, b) => a.date.localeCompare(b.date));
  } catch (err) {
    logError('getActivityHistory', err);
    return [];
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// STREAK CALCULATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Calculate current and longest streak
 */
export async function getStreak(): Promise<StreakInfo> {
  if (!currentUid) return { current: 0, longest: 0, lastActiveDate: null };

  try {
    const activity = await getActivityHistory(365);
    if (activity.length === 0) {
      return { current: 0, longest: 0, lastActiveDate: null };
    }

    const activeDates = new Set(activity.map(a => a.date));
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - K.D).toISOString().split('T')[0];

    let currentStreak = 0;

    if (!activeDates.has(today) && !activeDates.has(yesterday)) {
      currentStreak = 0;
    } else {
      const checkDate = activeDates.has(today) ? today : yesterday;
      let d = new Date(checkDate);
      while (activeDates.has(d.toISOString().split('T')[0])) {
        currentStreak++;
        d.setDate(d.getDate() - 1);
      }
    }

    let longestStreak = 0;
    let tempStreak = 0;
    const sortedDates = Array.from(activeDates).sort();

    for (let i = 0; i < sortedDates.length; i++) {
      if (i === 0) {
        tempStreak = 1;
      } else {
        const prev = new Date(sortedDates[i - 1]);
        const curr = new Date(sortedDates[i]);
        const diffDays = Math.round((curr.getTime() - prev.getTime()) / K.D);

        if (diffDays === 1) {
          tempStreak++;
        } else {
          tempStreak = 1;
        }
      }
      longestStreak = Math.max(longestStreak, tempStreak);
    }

    const lastActiveDate = sortedDates.length > 0 ? sortedDates[sortedDates.length - 1] : null;

    return { current: currentStreak, longest: longestStreak, lastActiveDate };
  } catch (err) {
    logError('getStreak', err);
    return { current: 0, longest: 0, lastActiveDate: null };
  }
}
