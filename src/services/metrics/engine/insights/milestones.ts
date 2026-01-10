/**
 * Milestones
 * Track and check achievement milestones
 */

import { TrackingRecord } from '../../types';
import * as Storage from '../../storage';
import { currentUid, logError } from '../state';
import { getActivityHistory, DailyActivity } from '../activity';
import { Milestone, MilestoneType } from './types';
import { getDateString } from './helpers';

const MILESTONE_DEFS: Array<{
  id: MilestoneType;
  type: 'words' | 'streak' | 'perfect' | 'hsk' | 'special';
  threshold: number;
  label: string;
  emoji: string;
}> = [
  { id: 'words_100', type: 'words', threshold: 100, label: 'First 100 Words', emoji: '🌱' },
  { id: 'words_500', type: 'words', threshold: 500, label: '500 Words', emoji: '📚' },
  { id: 'words_1000', type: 'words', threshold: 1000, label: '1,000 Words', emoji: '🏆' },
  { id: 'words_2000', type: 'words', threshold: 2000, label: '2,000 Words', emoji: '👑' },
  { id: 'streak_7', type: 'streak', threshold: 7, label: '7-Day Streak', emoji: '🔥' },
  { id: 'streak_30', type: 'streak', threshold: 30, label: '30-Day Streak', emoji: '💪' },
  { id: 'streak_100', type: 'streak', threshold: 100, label: '100-Day Streak', emoji: '⭐' },
  { id: 'perfect_week', type: 'perfect', threshold: 7, label: 'Perfect Week', emoji: '✨' },
  { id: 'accuracy_90', type: 'special', threshold: 90, label: '90% Accuracy', emoji: '🎯' },
  { id: 'speed_demon', type: 'special', threshold: 1500, label: 'Speed Demon', emoji: '⚡' },
];

/**
 * Check all milestones and return status
 */
export async function getMilestones(): Promise<Milestone[]> {
  if (!currentUid) return [];

  try {
    const allRecords = await Storage.getAllRecordsForUser(currentUid);

    const totalWords = allRecords.size;
    const streak = await getStreakForMilestones();
    const accuracy = getOverallAccuracy(allRecords);
    const avgResponseMs = getAvgResponseTime(allRecords);

    const milestones: Milestone[] = [];

    for (const def of MILESTONE_DEFS) {
      let progress = 0;
      let achieved = false;

      switch (def.type) {
        case 'words':
          progress = Math.min(100, (totalWords / def.threshold) * 100);
          achieved = totalWords >= def.threshold;
          break;
        case 'streak':
          progress = Math.min(100, (streak / def.threshold) * 100);
          achieved = streak >= def.threshold;
          break;
        case 'special':
          if (def.id === 'accuracy_90') {
            progress = Math.min(100, (accuracy / def.threshold) * 100);
            achieved = accuracy >= def.threshold;
          } else if (def.id === 'speed_demon') {
            progress = avgResponseMs > 0 ? Math.min(100, (def.threshold / avgResponseMs) * 100) : 0;
            achieved = avgResponseMs > 0 && avgResponseMs <= def.threshold;
          }
          break;
      }

      milestones.push({
        id: def.id,
        type: def.id,
        achieved,
        progress: Math.round(progress),
        threshold: def.threshold,
        label: def.label,
        emoji: def.emoji,
      });
    }

    return milestones;
  } catch (err) {
    logError('getMilestones', err);
    return [];
  }
}

async function getStreakForMilestones(): Promise<number> {
  if (!currentUid) return 0;

  try {
    const activity = await getActivityHistory(365);
    if (activity.length === 0) return 0;

    const today = getDateString(Date.now());
    let streak = 0;
    let checkDate = new Date(today);

    for (let i = 0; i < 365; i++) {
      const dateStr = getDateString(checkDate.getTime());
      const hasActivity = activity.some((a: DailyActivity) => a.date === dateStr);

      if (hasActivity) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else if (i === 0) {
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    return streak;
  } catch {
    return 0;
  }
}

function getOverallAccuracy(allRecords: Map<string, TrackingRecord[]>): number {
  let correct = 0, total = 0;

  for (const [, records] of allRecords) {
    for (const r of records) {
      total++;
      if (r.r) correct++;
    }
  }

  return total > 0 ? (correct / total) * 100 : 0;
}

function getAvgResponseTime(allRecords: Map<string, TrackingRecord[]>): number {
  let sum = 0, count = 0;

  for (const [, records] of allRecords) {
    for (const r of records) {
      if (r.r && r.d > 0) {
        sum += r.d;
        count++;
      }
    }
  }

  return count > 0 ? sum / count : 0;
}

