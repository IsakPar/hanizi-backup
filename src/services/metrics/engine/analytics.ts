/**
 * Engine Analytics - Summary statistics
 */

import { metricsCache } from './state';

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

export interface BucketCounts {
  fresh: number;
  stable: number;
  weak: number;
  critical: number;
}

// ═══════════════════════════════════════════════════════════════════════════
// ANALYTICS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get vocabulary bucket distribution
 */
export function getBuckets(): BucketCounts {
  const counts: BucketCounts = { fresh: 0, stable: 0, weak: 0, critical: 0 };

  for (const m of metricsCache.values()) {
    if (m >= 80) counts.fresh++;
    else if (m >= 50) counts.stable++;
    else if (m >= 20) counts.weak++;
    else counts.critical++;
  }

  return counts;
}

/**
 * Get average metric across all targets
 */
export function getAverageMetric(): number {
  if (metricsCache.size === 0) return 0;

  let sum = 0;
  for (const m of metricsCache.values()) {
    sum += m;
  }
  return sum / metricsCache.size;
}

/**
 * Get total words learned
 */
export function getTotalWordsLearned(): number {
  return metricsCache.size;
}
