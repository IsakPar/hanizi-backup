/**
 * Engine Weak Words - Vocabulary weakness identification
 */

import { metricsCache, metasCache } from './state';

// ═══════════════════════════════════════════════════════════════════════════
// WEAK WORDS API
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get the weakest vocabulary words for targeted practice.
 */
export function getWeakestWords(limit: number = 10, minStrength: number = 50): string[] {
  const weakWords: Array<{ id: string; strength: number }> = [];

  for (const [targetId, strength] of metricsCache.entries()) {
    const meta = metasCache.get(targetId);
    // Skip non-word types (grammar = 1)
    if (meta && meta.tt !== 0) continue;

    if (strength < minStrength) {
      weakWords.push({ id: targetId, strength });
    }
  }

  weakWords.sort((a, b) => a.strength - b.strength);
  return weakWords.slice(0, limit).map(w => w.id);
}

/**
 * Get vocabulary distribution by strength buckets.
 */
export function getVocabDistribution(): {
  critical: string[];
  weak: string[];
  stable: string[];
  strong: string[];
} {
  const result = {
    critical: [] as string[],
    weak: [] as string[],
    stable: [] as string[],
    strong: [] as string[],
  };

  for (const [targetId, strength] of metricsCache.entries()) {
    const meta = metasCache.get(targetId);
    // Skip non-word types
    if (meta && meta.tt !== 0) continue;

    if (strength < 20) result.critical.push(targetId);
    else if (strength < 50) result.weak.push(targetId);
    else if (strength < 80) result.stable.push(targetId);
    else result.strong.push(targetId);
  }

  return result;
}
