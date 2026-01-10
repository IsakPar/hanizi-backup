/**
 * Scoring and Feedback Generation
 *
 * Converts DTW distances into scores and generates
 * human-readable feedback for tone learning.
 */

import type { ToneNumber, Grade, ToneDetectionResult, SyllableResult } from './types';
import { getToneDescription, getExpectedDurationRatio, applySandhiRules } from './templates';

// ═══════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════

const SCORING_CONFIG = {
  /** Maximum expected DTW distance (for normalization) */
  maxExpectedDistance: 4.0,
  /** Score thresholds for grades */
  gradeThresholds: {
    excellent: 90,
    good: 70,
    fair: 50,
  },
  /** Bonus for correct tone detection */
  correctToneBonus: 10,
  /** Penalty reduction for sandhi-acceptable tones */
  sandhiPenaltyReduction: 0.5,
};

// ═══════════════════════════════════════════════════════════════════════════
// SCORING
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Convert DTW distance to a 0-100 score
 */
export function distanceToScore(distance: number): number {
  if (distance === Infinity || isNaN(distance)) return 0;

  // Normalize: lower distance = higher score
  const normalized = Math.max(0, 1 - distance / SCORING_CONFIG.maxExpectedDistance);

  // Scale to 0-100
  return Math.round(normalized * 100);
}

/**
 * Calculate score for a syllable with sandhi consideration
 *
 * @param detectionResult - Result from tone detection
 * @param expectedTone - The tone that was expected
 * @param acceptableTones - Sandhi-acceptable alternatives (optional)
 */
export function calculateSyllableScore(
  detectionResult: ToneDetectionResult,
  expectedTone: ToneNumber,
  acceptableTones?: ToneNumber[]
): { score: number; adjustedExpectedTone: ToneNumber } {
  const { detectedTone, distances, confidence } = detectionResult;

  // Base score from distance to expected tone
  let score = distanceToScore(distances[expectedTone]);

  // Check if detected tone matches expected (or acceptable alternative)
  const acceptable = acceptableTones ?? [expectedTone];
  const isAcceptable = acceptable.includes(detectedTone);

  // Adjust expected tone if sandhi applies
  let adjustedExpectedTone = expectedTone;
  if (!isAcceptable && acceptable.length > 1) {
    // User didn't hit expected or sandhi variant
    // Check if they were close to the sandhi variant
    for (const alt of acceptable) {
      if (alt !== expectedTone && distances[alt] < distances[expectedTone]) {
        adjustedExpectedTone = alt;
        score = distanceToScore(distances[alt]);
        break;
      }
    }
  }

  // Bonus for correct detection
  if (isAcceptable) {
    score = Math.min(100, score + SCORING_CONFIG.correctToneBonus);
  }

  // Confidence adjustment - reduce score if detection was uncertain
  if (confidence < 0.5) {
    score = Math.round(score * (0.7 + confidence * 0.6));
  }

  return {
    score: Math.max(0, Math.min(100, score)),
    adjustedExpectedTone,
  };
}

/**
 * Convert score to grade
 */
export function scoreToGrade(score: number): Grade {
  if (score >= SCORING_CONFIG.gradeThresholds.excellent) return 'excellent';
  if (score >= SCORING_CONFIG.gradeThresholds.good) return 'good';
  if (score >= SCORING_CONFIG.gradeThresholds.fair) return 'fair';
  return 'poor';
}

// ═══════════════════════════════════════════════════════════════════════════
// FEEDBACK GENERATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Generate feedback for a syllable result
 */
export function generateFeedback(
  expectedTone: ToneNumber,
  detectedTone: ToneNumber,
  score: number,
  confidence: number
): string {
  // Excellent - positive feedback
  if (score >= 90) {
    return getExcellentFeedback(expectedTone);
  }

  // Good but could be better
  if (score >= 70) {
    if (expectedTone === detectedTone) {
      return getGoodFeedback(expectedTone);
    }
    // Close but detected as different tone
    return getConfusionFeedback(expectedTone, detectedTone, 'mild');
  }

  // Fair - needs improvement
  if (score >= 50) {
    if (expectedTone === detectedTone) {
      return getNeedsWorkFeedback(expectedTone);
    }
    return getConfusionFeedback(expectedTone, detectedTone, 'moderate');
  }

  // Poor - significant improvement needed
  if (expectedTone === detectedTone) {
    return getPoorFeedback(expectedTone);
  }
  return getConfusionFeedback(expectedTone, detectedTone, 'severe');
}

function getExcellentFeedback(tone: ToneNumber): string {
  const feedbacks: Record<ToneNumber, string[]> = {
    1: ['Great high flat tone!', 'Excellent level tone!'],
    2: ['Perfect rising tone!', 'Great pitch rise!'],
    3: ['Excellent dipping tone!', 'Great third tone!'],
    4: ['Sharp falling tone!', 'Excellent fourth tone!'],
    5: ['Good neutral tone!', 'Nice light syllable!'],
  };
  const options = feedbacks[tone];
  return options[Math.floor(Math.random() * options.length)];
}

function getGoodFeedback(tone: ToneNumber): string {
  const feedbacks: Record<ToneNumber, string> = {
    1: 'Good tone. Try keeping it even higher and flatter.',
    2: 'Good rising tone. Try making the rise more pronounced.',
    3: 'Good dipping tone. Try going lower in the middle.',
    4: 'Good falling tone. Try starting higher and falling more sharply.',
    5: 'Good neutral tone. Keep it short and unstressed.',
  };
  return feedbacks[tone];
}

function getNeedsWorkFeedback(tone: ToneNumber): string {
  const feedbacks: Record<ToneNumber, string> = {
    1: 'Try to keep your pitch high and steady throughout.',
    2: 'Start lower and let your pitch rise more clearly.',
    3: 'Dip your pitch down, then bring it back up at the end.',
    4: 'Start high and drop your pitch sharply.',
    5: 'Make it shorter and lighter, almost unstressed.',
  };
  return feedbacks[tone];
}

function getPoorFeedback(tone: ToneNumber): string {
  const desc = getToneDescription(tone);
  return `This tone should be ${desc}. Listen to the example and try again.`;
}

function getConfusionFeedback(
  expected: ToneNumber,
  detected: ToneNumber,
  severity: 'mild' | 'moderate' | 'severe'
): string {
  const expectedDesc = getToneDescription(expected);
  const detectedDesc = getToneDescription(detected);

  if (severity === 'mild') {
    return `Almost! Make it more ${expectedDesc} instead of ${detectedDesc}.`;
  }

  if (severity === 'moderate') {
    return `Try making it ${expectedDesc}. It sounded more like tone ${detected} (${detectedDesc}).`;
  }

  // Severe
  return `This should be tone ${expected} (${expectedDesc}), but it sounded like tone ${detected} (${detectedDesc}). Listen to the example carefully.`;
}

// ═══════════════════════════════════════════════════════════════════════════
// COMMON TONE CONFUSION TIPS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get specific tip for common tone confusions
 */
export function getConfusionTip(expected: ToneNumber, detected: ToneNumber): string | null {
  const confusionTips: Record<string, string> = {
    // Tone 2 vs Tone 3 (very common confusion)
    '2-3': 'Tone 2 rises throughout. Tone 3 dips low first, then rises. Try starting lower for tone 3.',
    '3-2': 'Tone 3 should dip down before rising. You rose too early - try going lower first.',

    // Tone 1 vs Tone 4 (both start high)
    '1-4': 'Tone 1 stays high and flat. You dropped at the end - keep it level.',
    '4-1': 'Tone 4 should fall sharply from high to low. Keep the pitch steady if you want tone 1.',

    // Tone 2 vs Tone 1 (both can be high)
    '2-1': 'Tone 2 should rise. Start lower and let your pitch go up.',
    '1-2': 'Tone 1 should stay flat. You rose at the end - keep it level.',

    // Tone 3 vs Tone 4 (both start by going down)
    '3-4': 'Tone 3 dips and rises back up. Tone 4 just falls. Add the rise at the end.',
    '4-3': 'Tone 4 should only fall. You added a rise at the end - stop after the fall.',

    // Tone 5 confusions
    '5-1': 'Neutral tone should be short and light. You held it too long.',
    '5-2': 'Neutral tone should be short and flat. You added a rise.',
    '5-3': 'Neutral tone should be quick. You added too much pitch movement.',
    '5-4': 'Neutral tone should be unstressed. You added a strong falling contour.',
  };

  const key = `${expected}-${detected}`;
  return confusionTips[key] ?? null;
}

// ═══════════════════════════════════════════════════════════════════════════
// SUMMARY GENERATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Generate overall summary for multiple syllables
 */
export function generateSummary(results: SyllableResult[]): string {
  if (results.length === 0) return 'No syllables to analyze.';

  const correct = results.filter(r => r.expectedTone === r.detectedTone).length;
  const total = results.length;

  if (correct === total) {
    if (total === 1) return 'Perfect tone!';
    return `All ${total} tones correct!`;
  }

  if (correct === 0) {
    if (total === 1) return 'Tone needs work.';
    return `${total} tones need practice.`;
  }

  return `${correct}/${total} tones correct`;
}

/**
 * Calculate overall score from syllable results
 */
export function calculateOverallScore(results: SyllableResult[]): number {
  if (results.length === 0) return 0;

  const sum = results.reduce((acc, r) => acc + r.score, 0);
  return Math.round(sum / results.length);
}

/**
 * Get overall grade from syllable results
 */
export function calculateOverallGrade(results: SyllableResult[]): Grade {
  const overall = calculateOverallScore(results);
  return scoreToGrade(overall);
}

// ═══════════════════════════════════════════════════════════════════════════
// SANDHI-AWARE SCORING
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Score syllables with tone sandhi rules applied
 */
export function scoreWithSandhi(
  characters: string[],
  expectedTones: ToneNumber[],
  detectionResults: ToneDetectionResult[]
): { scores: number[]; adjustedTones: ToneNumber[][] } {
  // Get sandhi-acceptable tones
  const acceptableTones = applySandhiRules(characters, expectedTones);

  const scores: number[] = [];
  const adjustedTones: ToneNumber[][] = [];

  for (let i = 0; i < detectionResults.length; i++) {
    const result = calculateSyllableScore(
      detectionResults[i],
      expectedTones[i],
      acceptableTones[i]
    );
    scores.push(result.score);
    adjustedTones.push(acceptableTones[i]);
  }

  return { scores, adjustedTones };
}
