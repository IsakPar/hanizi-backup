/**
 * Word Insights
 * Fastest, slowest, most practiced, improved, and needs attention words
 */

import * as Storage from '../../storage';
import { currentUid, logError } from '../state';
import { computeMetric } from '../../compute';
import { WordInsight } from './types';
import { DAY } from './helpers';

/**
 * Get words with fastest correct recall time
 */
export async function getFastestRecallWords(limit: number = 5): Promise<WordInsight[]> {
  if (!currentUid) return [];

  try {
    const allRecords = await Storage.getAllRecordsForUser(currentUid);
    const wordAvgTimes: Array<{ tid: string; avgMs: number }> = [];

    for (const [tid, records] of allRecords) {
      const correctRecords = records.filter(r => r.r && r.d > 0);
      if (correctRecords.length < 3) continue;

      const avgMs = correctRecords.reduce((sum, r) => sum + r.d, 0) / correctRecords.length;
      wordAvgTimes.push({ tid, avgMs });
    }

    return wordAvgTimes
      .sort((a, b) => a.avgMs - b.avgMs)
      .slice(0, limit)
      .map(w => ({
        targetId: w.tid,
        value: Math.round(w.avgMs),
        label: `${(w.avgMs / 1000).toFixed(1)}s`,
      }));
  } catch (err) {
    logError('getFastestRecallWords', err);
    return [];
  }
}

/**
 * Get words with slowest correct recall time
 */
export async function getSlowestRecallWords(limit: number = 5): Promise<WordInsight[]> {
  if (!currentUid) return [];

  try {
    const allRecords = await Storage.getAllRecordsForUser(currentUid);
    const wordAvgTimes: Array<{ tid: string; avgMs: number }> = [];

    for (const [tid, records] of allRecords) {
      const correctRecords = records.filter(r => r.r && r.d > 0);
      if (correctRecords.length < 3) continue;

      const avgMs = correctRecords.reduce((sum, r) => sum + r.d, 0) / correctRecords.length;
      wordAvgTimes.push({ tid, avgMs });
    }

    return wordAvgTimes
      .sort((a, b) => b.avgMs - a.avgMs)
      .slice(0, limit)
      .map(w => ({
        targetId: w.tid,
        value: Math.round(w.avgMs),
        label: `${(w.avgMs / 1000).toFixed(1)}s`,
      }));
  } catch (err) {
    logError('getSlowestRecallWords', err);
    return [];
  }
}

/**
 * Get most practiced words
 */
export async function getMostPracticedWords(limit: number = 5): Promise<WordInsight[]> {
  if (!currentUid) return [];

  try {
    const allRecords = await Storage.getAllRecordsForUser(currentUid);
    const wordCounts: Array<{ tid: string; count: number }> = [];

    for (const [tid, records] of allRecords) {
      wordCounts.push({ tid, count: records.length });
    }

    return wordCounts
      .sort((a, b) => b.count - a.count)
      .slice(0, limit)
      .map(w => ({
        targetId: w.tid,
        value: w.count,
        label: `${w.count} times`,
      }));
  } catch (err) {
    logError('getMostPracticedWords', err);
    return [];
  }
}

/**
 * Get most improved words (biggest metric gain in last 30 days)
 */
export async function getMostImprovedWords(limit: number = 5): Promise<WordInsight[]> {
  if (!currentUid) return [];

  try {
    const now = Date.now();
    const allRecords = await Storage.getAllRecordsForUser(currentUid);
    const improvements: Array<{ tid: string; delta: number }> = [];

    for (const [tid, records] of allRecords) {
      const before = records.filter(r => r.ts < now - 30 * DAY);
      const all = records;

      if (before.length < 2 || all.length < 3) continue;

      const metricBefore = computeMetric(before, now - 30 * DAY);
      const metricNow = computeMetric(all, now);
      const delta = metricNow - metricBefore;

      if (delta > 0) {
        improvements.push({ tid, delta });
      }
    }

    return improvements
      .sort((a, b) => b.delta - a.delta)
      .slice(0, limit)
      .map(w => ({
        targetId: w.tid,
        value: Math.round(w.delta),
        label: `+${Math.round(w.delta)} pts`,
      }));
  } catch (err) {
    logError('getMostImprovedWords', err);
    return [];
  }
}

/**
 * Get words needing attention (low accuracy, enough attempts)
 */
export async function getNeedsAttentionWords(limit: number = 5): Promise<WordInsight[]> {
  if (!currentUid) return [];

  try {
    const allRecords = await Storage.getAllRecordsForUser(currentUid);
    const wordAccuracies: Array<{ tid: string; accuracy: number; attempts: number }> = [];

    for (const [tid, records] of allRecords) {
      if (records.length < 5) continue;

      const correct = records.filter(r => r.r).length;
      const accuracy = (correct / records.length) * 100;

      if (accuracy < 70) {
        wordAccuracies.push({ tid, accuracy, attempts: records.length });
      }
    }

    return wordAccuracies
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, limit)
      .map(w => ({
        targetId: w.tid,
        value: Math.round(w.accuracy),
        label: `${Math.round(w.accuracy)}% (${w.attempts} tries)`,
      }));
  } catch (err) {
    logError('getNeedsAttentionWords', err);
    return [];
  }
}

