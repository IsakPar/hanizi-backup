/**
 * Canonical Tone Templates
 *
 * Pre-defined pitch contour shapes for Mandarin tones.
 * Values are in relative semitones (speaker-normalized).
 * Multiple variants per tone to handle natural variation.
 */

import type { ToneTemplate, ToneTemplates, ToneNumber } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// TONE TEMPLATES
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Canonical tone contours with variants
 *
 * Tone 1 (阴平): High flat - stays at speaker's high register
 * Tone 2 (阳平): Rising - starts mid-low, rises to high
 * Tone 3 (上声): Dipping - falls then rises (or half-third in connected speech)
 * Tone 4 (去声): Falling - starts high, falls sharply
 * Tone 5 (轻声): Neutral - short, low, unstressed
 */
export const TONE_TEMPLATES: ToneTemplates = {
  1: {
    tone: 1,
    contours: [
      // Standard high flat
      [4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
      // Slight decline (natural drift)
      [4, 4, 4, 4, 3.5, 3.5, 3.5, 3.5, 3, 3],
    ],
    expectedDurationRatio: 1.0,
  },

  2: {
    tone: 2,
    contours: [
      // Standard rising
      [-1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3, 4],
      // Delayed rise (common variant)
      [-1, -1, -0.5, 0, 0.5, 1, 2, 3, 3.5, 4],
      // Quick rise
      [0, 0.5, 1, 2, 2.5, 3, 3.5, 4, 4, 4],
    ],
    expectedDurationRatio: 1.0,
  },

  3: {
    tone: 3,
    contours: [
      // Full dip (citation form) - falls to bottom then rises
      [1, 0, -1, -2, -3, -3, -2, -1, 0, 2],
      // Half-third (connected speech) - just the dip, no rise
      [0, -1, -2, -3, -3, -3, -2.5, -2.5, -2, -2],
      // Creaky/low variant
      [-1, -2, -3, -4, -4, -4, -3.5, -3, -2, -1],
      // Exaggerated rise at end
      [0, -1, -2, -3, -4, -3, -1, 1, 2, 3],
    ],
    expectedDurationRatio: 1.2, // T3 tends to run longer
  },

  4: {
    tone: 4,
    contours: [
      // Standard sharp fall
      [5, 4, 3, 2, 1, 0, -1, -2, -3, -3],
      // Quick fall (snappy)
      [5, 3, 1, -1, -2, -3, -3, -3, -3, -3],
      // Gradual fall
      [4, 3.5, 3, 2.5, 2, 1, 0, -1, -2, -2.5],
    ],
    expectedDurationRatio: 0.9, // T4 is typically shorter
  },

  5: {
    tone: 5,
    contours: [
      // Neutral - short and low (intentionally 6 points for duration signal)
      [-2, -2, -2, -2, -2, -2],
      // Slightly higher neutral
      [-1, -1, -1.5, -1.5, -2, -2],
    ],
    expectedDurationRatio: 0.5, // Neutral tone is ~half length
  },
};

// ═══════════════════════════════════════════════════════════════════════════
// SANDHI RULES
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Tone sandhi patterns
 * Maps character sequences to acceptable tone variations
 */
export interface SandhiContext {
  /** Which tones are acceptable for each position */
  acceptableTones: ToneNumber[][];
}

/**
 * Check if a tone sequence triggers sandhi
 * Returns modified acceptable tones per position
 */
export function applySandhiRules(
  characters: string[],
  expectedTones: ToneNumber[]
): ToneNumber[][] {
  const result: ToneNumber[][] = expectedTones.map(t => [t]);

  for (let i = 0; i < expectedTones.length - 1; i++) {
    const current = expectedTones[i];
    const next = expectedTones[i + 1];

    // 3-3 sandhi: first tone 3 becomes tone 2
    if (current === 3 && next === 3) {
      result[i] = [2, 3]; // Accept either 2 or 3
    }

    // 不 (bù) + tone 4 → tone 2
    if (characters[i] === '不' && next === 4) {
      result[i] = [2, 4]; // Accept either
    }

    // 一 (yī) rules
    if (characters[i] === '一') {
      if (next === 4) {
        // 一 + T4 → T2
        result[i] = [2, 1];
      } else if (next === 1 || next === 2 || next === 3) {
        // 一 + T1/T2/T3 → T4
        result[i] = [4, 1];
      }
    }
  }

  return result;
}

// ═══════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get all variants for a tone
 */
export function getToneContours(tone: ToneNumber): number[][] {
  return TONE_TEMPLATES[tone]?.contours ?? [];
}

/**
 * Get expected duration ratio for a tone
 */
export function getExpectedDurationRatio(tone: ToneNumber): number {
  return TONE_TEMPLATES[tone]?.expectedDurationRatio ?? 1.0;
}

/**
 * Get human-readable tone description
 */
export function getToneDescription(tone: ToneNumber): string {
  const descriptions: Record<ToneNumber, string> = {
    1: 'high and flat',
    2: 'rising',
    3: 'dipping (down then up)',
    4: 'falling sharply',
    5: 'short and neutral',
  };
  return descriptions[tone];
}

/**
 * Get Chinese tone name
 */
export function getToneChineseName(tone: ToneNumber): string {
  const names: Record<ToneNumber, string> = {
    1: '阴平',
    2: '阳平',
    3: '上声',
    4: '去声',
    5: '轻声',
  };
  return names[tone];
}
