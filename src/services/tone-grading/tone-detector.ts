/**
 * Tone Detection
 *
 * Determines which Mandarin tone was spoken by comparing
 * user's pitch contour against canonical tone templates.
 */

import type { ToneNumber, ToneDetectionResult, AudioSegment } from './types';
import { TONE_TEMPLATES, getExpectedDurationRatio } from './templates';
import { computeMinDTW, resampleContour } from './dtw';
import { extractPitchContour, smoothContour, removeOctaveErrors, hzToSemitones } from './pitch-extractor';

// ═══════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════

const DETECTION_CONFIG = {
  /** Standard contour length for comparison */
  standardContourLength: 10,
  /** Weight for contour shape match (vs duration) */
  contourWeight: 0.8,
  /** Weight for duration match */
  durationWeight: 0.2,
  /** DTW band width */
  dtwBandWidth: 0.25,
  /** Minimum contour points needed for reliable detection */
  minContourPoints: 5,
};

// ═══════════════════════════════════════════════════════════════════════════
// MAIN DETECTION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Detect which tone was spoken in an audio segment
 *
 * @param segment - Audio segment to analyze
 * @param averageSyllableDurationMs - Average syllable duration for this utterance
 * @returns Detection result with confidence and distances
 */
export function detectTone(
  segment: AudioSegment,
  averageSyllableDurationMs: number = 300
): ToneDetectionResult {
  // Extract pitch contour
  const pitchContour = extractPitchContour(segment.samples, segment.sampleRate);

  // Check if we have enough voiced frames
  if (pitchContour.normalizedSemitones.length < DETECTION_CONFIG.minContourPoints) {
    // Not enough data - return low confidence result
    return {
      detectedTone: 5, // Default to neutral if unclear
      confidence: 0.2,
      distances: { 1: Infinity, 2: Infinity, 3: Infinity, 4: Infinity, 5: Infinity },
      bestVariantIndex: 0,
    };
  }

  // Smooth and clean the contour
  let contour = smoothContour(pitchContour.normalizedSemitones, 3);

  // Resample to standard length for comparison
  const standardContour = resampleContour(contour, DETECTION_CONFIG.standardContourLength);

  // Calculate actual duration ratio
  const segmentDurationMs = segment.endMs - segment.startMs;
  const actualDurationRatio = segmentDurationMs / averageSyllableDurationMs;

  // Compare against all tone templates
  const distances: Record<ToneNumber, number> = {
    1: Infinity,
    2: Infinity,
    3: Infinity,
    4: Infinity,
    5: Infinity,
  };

  let bestTone: ToneNumber = 1;
  let bestDistance = Infinity;
  let bestVariantIndex = 0;

  for (const toneNum of [1, 2, 3, 4, 5] as ToneNumber[]) {
    const template = TONE_TEMPLATES[toneNum];

    // Get best match across all variants for this tone
    const { minDistance, bestTemplateIndex } = computeMinDTW(
      standardContour,
      template.contours.map(c => resampleContour(c, DETECTION_CONFIG.standardContourLength)),
      DETECTION_CONFIG.dtwBandWidth
    );

    // Factor in duration match
    const durationDiff = Math.abs(actualDurationRatio - template.expectedDurationRatio);
    const durationPenalty = durationDiff * 2; // Penalty for duration mismatch

    // Combined score
    const combinedDistance =
      minDistance * DETECTION_CONFIG.contourWeight +
      durationPenalty * DETECTION_CONFIG.durationWeight;

    distances[toneNum] = combinedDistance;

    if (combinedDistance < bestDistance) {
      bestDistance = combinedDistance;
      bestTone = toneNum;
      bestVariantIndex = bestTemplateIndex;
    }
  }

  // Calculate confidence based on how much better the best match is
  const sortedDistances = Object.values(distances).sort((a, b) => a - b);
  const confidence = calculateConfidence(sortedDistances[0], sortedDistances[1]);

  return {
    detectedTone: bestTone,
    confidence,
    distances,
    bestVariantIndex,
  };
}

/**
 * Detect tone with known expected tone (for grading)
 * Returns additional context about whether the expected tone was correct
 */
export function detectToneWithExpected(
  segment: AudioSegment,
  expectedTone: ToneNumber,
  averageSyllableDurationMs: number = 300
): ToneDetectionResult & { matchesExpected: boolean; expectedDistance: number } {
  const result = detectTone(segment, averageSyllableDurationMs);

  return {
    ...result,
    matchesExpected: result.detectedTone === expectedTone,
    expectedDistance: result.distances[expectedTone],
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// NEUTRAL TONE DETECTION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Special detection for neutral tone (tone 5)
 * Neutral tone is characterized by:
 * - Short duration
 * - Low, flat pitch
 * - Reduced amplitude
 */
export function isLikelyNeutralTone(
  segment: AudioSegment,
  averageSyllableDurationMs: number = 300
): { isNeutral: boolean; score: number } {
  const segmentDurationMs = segment.endMs - segment.startMs;
  const durationRatio = segmentDurationMs / averageSyllableDurationMs;

  // Duration check - neutral tones are short
  const durationScore = durationRatio < 0.6 ? 1 : Math.max(0, 1 - (durationRatio - 0.6) * 2);

  // Extract pitch for flatness check
  const pitchContour = extractPitchContour(segment.samples, segment.sampleRate);

  if (pitchContour.normalizedSemitones.length < 3) {
    // Very short - likely neutral
    return { isNeutral: durationRatio < 0.7, score: durationScore };
  }

  // Check pitch flatness (low variance)
  const contour = pitchContour.normalizedSemitones;
  const mean = contour.reduce((a, b) => a + b, 0) / contour.length;
  const variance = contour.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / contour.length;
  const flatnessScore = variance < 1 ? 1 : Math.max(0, 1 - (variance - 1) * 0.5);

  // Check if pitch is low (neutral tones are typically below speaker's average)
  const lowScore = mean < 0 ? 1 : Math.max(0, 1 - mean * 0.5);

  // Combined score
  const combinedScore = (durationScore * 0.5 + flatnessScore * 0.3 + lowScore * 0.2);

  return {
    isNeutral: combinedScore > 0.6,
    score: combinedScore,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// CONFIDENCE CALCULATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Calculate confidence based on distance ratio between best and second best
 */
function calculateConfidence(bestDistance: number, secondBestDistance: number): number {
  if (bestDistance === Infinity || secondBestDistance === Infinity) {
    return 0;
  }

  if (secondBestDistance === 0) {
    return bestDistance === 0 ? 0.5 : 0;
  }

  // Ratio of how much better the best match is
  const ratio = bestDistance / secondBestDistance;

  // Convert to confidence (lower ratio = higher confidence)
  // ratio of 0.5 or less = high confidence
  // ratio of 0.9 or more = low confidence
  if (ratio <= 0.5) return 1.0;
  if (ratio >= 0.95) return 0.3;

  return 1 - ((ratio - 0.5) / 0.45) * 0.7;
}

// ═══════════════════════════════════════════════════════════════════════════
// BATCH DETECTION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Detect tones for multiple segments
 * Useful for word/sentence analysis
 */
export function detectTonesForSegments(
  segments: AudioSegment[]
): ToneDetectionResult[] {
  if (segments.length === 0) return [];

  // Calculate average duration for normalization
  const totalDuration = segments.reduce(
    (sum, s) => sum + (s.endMs - s.startMs),
    0
  );
  const avgDuration = totalDuration / segments.length;

  return segments.map(segment => detectTone(segment, avgDuration));
}

/**
 * Detect tones with expected values for comparison
 */
export function detectTonesWithExpected(
  segments: AudioSegment[],
  expectedTones: ToneNumber[]
): (ToneDetectionResult & { matchesExpected: boolean; expectedDistance: number })[] {
  if (segments.length === 0) return [];
  if (segments.length !== expectedTones.length) {
    throw new Error('Segment count must match expected tone count');
  }

  const totalDuration = segments.reduce(
    (sum, s) => sum + (s.endMs - s.startMs),
    0
  );
  const avgDuration = totalDuration / segments.length;

  return segments.map((segment, i) =>
    detectToneWithExpected(segment, expectedTones[i], avgDuration)
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get the user's pitch contour for visualization
 */
export function getUserContour(segment: AudioSegment): number[] {
  const pitchContour = extractPitchContour(segment.samples, segment.sampleRate);
  const smoothed = smoothContour(pitchContour.normalizedSemitones, 3);
  return resampleContour(smoothed, DETECTION_CONFIG.standardContourLength);
}

/**
 * Get reference contour for a tone (best variant)
 */
export function getReferenceContour(tone: ToneNumber, variantIndex: number = 0): number[] {
  const template = TONE_TEMPLATES[tone];
  const variant = template.contours[variantIndex] ?? template.contours[0];
  return resampleContour(variant, DETECTION_CONFIG.standardContourLength);
}
