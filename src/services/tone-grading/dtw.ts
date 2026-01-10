/**
 * Dynamic Time Warping (DTW) Algorithm
 *
 * Compares two pitch contours allowing for time warping.
 * Uses Sakoe-Chiba band constraint for efficiency.
 */

import type { DTWResult } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// DTW IMPLEMENTATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Compute DTW distance between two contours
 *
 * @param seq1 - User's pitch contour (normalized semitones)
 * @param seq2 - Reference contour
 * @param bandWidth - Sakoe-Chiba band width as fraction (0-1)
 * @returns DTW result with distance and path
 */
export function computeDTW(
  seq1: number[],
  seq2: number[],
  bandWidth: number = 0.2
): DTWResult {
  const n = seq1.length;
  const m = seq2.length;

  if (n === 0 || m === 0) {
    return {
      distance: Infinity,
      path: [],
      normalizedDistance: Infinity,
    };
  }

  // Initialize cost matrix with infinity
  const dtw: number[][] = Array(n + 1)
    .fill(null)
    .map(() => Array(m + 1).fill(Infinity));

  dtw[0][0] = 0;

  // Compute band width in indices
  const band = Math.max(Math.ceil(Math.max(n, m) * bandWidth), 1);

  // Fill the cost matrix with band constraint
  for (let i = 1; i <= n; i++) {
    // Calculate band boundaries for this row
    const jStart = Math.max(1, Math.ceil((i * m) / n) - band);
    const jEnd = Math.min(m, Math.floor((i * m) / n) + band);

    for (let j = jStart; j <= jEnd; j++) {
      // Euclidean distance between points
      const cost = Math.abs(seq1[i - 1] - seq2[j - 1]);

      // Take minimum of three possible paths
      dtw[i][j] = cost + Math.min(
        dtw[i - 1][j],     // insertion
        dtw[i][j - 1],     // deletion
        dtw[i - 1][j - 1]  // match
      );
    }
  }

  const distance = dtw[n][m];

  // Backtrack to find optimal path
  const path = backtrack(dtw, n, m);

  // Normalize by path length
  const normalizedDistance = distance / path.length;

  return {
    distance,
    path,
    normalizedDistance,
  };
}

/**
 * Backtrack through DTW matrix to find optimal alignment path
 */
function backtrack(
  dtw: number[][],
  n: number,
  m: number
): [number, number][] {
  const path: [number, number][] = [];
  let i = n;
  let j = m;

  path.push([i - 1, j - 1]);

  while (i > 1 || j > 1) {
    if (i === 1) {
      j--;
    } else if (j === 1) {
      i--;
    } else {
      const costs = [
        dtw[i - 1][j - 1], // diagonal
        dtw[i - 1][j],     // vertical
        dtw[i][j - 1],     // horizontal
      ];

      const minIndex = costs.indexOf(Math.min(...costs));

      if (minIndex === 0) {
        i--;
        j--;
      } else if (minIndex === 1) {
        i--;
      } else {
        j--;
      }
    }

    path.push([i - 1, j - 1]);
  }

  return path.reverse();
}

// ═══════════════════════════════════════════════════════════════════════════
// DTW VARIANTS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Compute DTW with derivative matching
 * Compares the slope/direction changes rather than absolute values
 * Better for speaker-independent comparison
 */
export function computeDerivativeDTW(
  seq1: number[],
  seq2: number[],
  bandWidth: number = 0.2
): DTWResult {
  // Compute derivatives (first-order differences)
  const deriv1 = computeDerivative(seq1);
  const deriv2 = computeDerivative(seq2);

  return computeDTW(deriv1, deriv2, bandWidth);
}

/**
 * Compute first-order derivative of a sequence
 */
function computeDerivative(seq: number[]): number[] {
  if (seq.length < 2) return [];

  const deriv: number[] = [];
  for (let i = 1; i < seq.length; i++) {
    deriv.push(seq[i] - seq[i - 1]);
  }
  return deriv;
}

/**
 * Compute DTW distance against multiple reference templates
 * Returns the minimum distance across all templates
 */
export function computeMinDTW(
  userContour: number[],
  templates: number[][],
  bandWidth: number = 0.2
): { minDistance: number; bestTemplateIndex: number; result: DTWResult } {
  let minDistance = Infinity;
  let bestTemplateIndex = 0;
  let bestResult: DTWResult = {
    distance: Infinity,
    path: [],
    normalizedDistance: Infinity,
  };

  for (let i = 0; i < templates.length; i++) {
    const result = computeDTW(userContour, templates[i], bandWidth);

    if (result.normalizedDistance < minDistance) {
      minDistance = result.normalizedDistance;
      bestTemplateIndex = i;
      bestResult = result;
    }
  }

  return {
    minDistance,
    bestTemplateIndex,
    result: bestResult,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Resample a contour to a target length using linear interpolation
 */
export function resampleContour(contour: number[], targetLength: number): number[] {
  if (contour.length === 0) return [];
  if (contour.length === targetLength) return [...contour];

  const result: number[] = [];
  const ratio = (contour.length - 1) / (targetLength - 1);

  for (let i = 0; i < targetLength; i++) {
    const pos = i * ratio;
    const lower = Math.floor(pos);
    const upper = Math.ceil(pos);
    const weight = pos - lower;

    if (upper >= contour.length) {
      result.push(contour[contour.length - 1]);
    } else {
      result.push(contour[lower] * (1 - weight) + contour[upper] * weight);
    }
  }

  return result;
}

/**
 * Compute simple Euclidean distance between two contours
 * (Requires same length - use resampleContour first if needed)
 */
export function euclideanDistance(seq1: number[], seq2: number[]): number {
  if (seq1.length !== seq2.length) {
    throw new Error('Sequences must have same length for Euclidean distance');
  }

  let sum = 0;
  for (let i = 0; i < seq1.length; i++) {
    sum += Math.pow(seq1[i] - seq2[i], 2);
  }

  return Math.sqrt(sum / seq1.length);
}
