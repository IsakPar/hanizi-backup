/**
 * Word Difficulty
 * Analyze difficulty of each word
 */

import * as Storage from '../../storage';
import { currentUid, logError } from '../state';
import { WordDifficulty } from './types';

/**
 * Analyze difficulty of each word
 */
export async function getWordDifficulty(limit: number = 20): Promise<WordDifficulty[]> {
  if (!currentUid) return [];

  try {
    const allRecords = await Storage.getAllRecordsForUser(currentUid);
    const difficulties: WordDifficulty[] = [];

    for (const [tid, records] of allRecords) {
      if (records.length < 3) continue;

      const correct = records.filter(r => r.r).length;
      const accuracy = (correct / records.length) * 100;

      const responseTimes = records.filter(r => r.r && r.d > 0).map(r => r.d);
      const avgResponseMs = responseTimes.length > 0
        ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
        : 3000;

      // Difficulty score: 0-100 (higher = harder)
      const accuracyScore = 100 - accuracy;
      const speedScore = Math.min(100, (avgResponseMs / 5000) * 100);
      const score = Math.round(accuracyScore * 0.7 + speedScore * 0.3);

      let difficulty: 'easy' | 'medium' | 'hard' | 'very_hard';
      if (score < 25) difficulty = 'easy';
      else if (score < 50) difficulty = 'medium';
      else if (score < 75) difficulty = 'hard';
      else difficulty = 'very_hard';

      difficulties.push({
        targetId: tid,
        attempts: records.length,
        accuracy: Math.round(accuracy),
        avgResponseMs: Math.round(avgResponseMs),
        difficulty,
        score,
      });
    }

    return difficulties
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  } catch (err) {
    logError('getWordDifficulty', err);
    return [];
  }
}

