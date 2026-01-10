/**
 * Distractor Selection Service
 *
 * Intelligently selects MCQ distractors based on:
 * - Difficulty level (easy/medium/hard/adaptive)
 * - Category similarity
 * - Pinyin similarity
 * - Confusion pairs from Smart Layer
 *
 * Design goal: Make wrong answers feel plausible, not random.
 */

import type { R2Vocab } from '../content/types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export type DistractorDifficulty = 'easy' | 'medium' | 'hard' | 'adaptive';

export interface DistractorOptions {
  /** Target word to find distractors for */
  target: R2Vocab;
  /** Pool of all vocabulary to draw from */
  pool: R2Vocab[];
  /** Number of distractors to return */
  count?: number;
  /** Difficulty level */
  difficulty?: DistractorDifficulty;
  /** Known confusion pairs (from Smart Layer) */
  confusionPairs?: string[];
  /** User's overall accuracy (0-1) for adaptive difficulty */
  userAccuracy?: number;
  /** Add random variety (~10% chance of random distractor) */
  addVariety?: boolean;
}

export interface DistractorResult {
  distractors: R2Vocab[];
  /** Why these were chosen */
  reason: 'confusion' | 'category' | 'pinyin' | 'random';
}

// -----------------------------------------------------------------------------
// Pinyin Similarity
// -----------------------------------------------------------------------------

/**
 * Extract the initial consonant from pinyin
 * e.g., "māi" -> "m", "shì" -> "sh", "ài" -> ""
 */
function getInitial(pinyin: string): string {
  const normalized = pinyin.toLowerCase().replace(/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/g, m => {
    const map: Record<string, string> = {
      'ā': 'a', 'á': 'a', 'ǎ': 'a', 'à': 'a',
      'ē': 'e', 'é': 'e', 'ě': 'e', 'è': 'e',
      'ī': 'i', 'í': 'i', 'ǐ': 'i', 'ì': 'i',
      'ō': 'o', 'ó': 'o', 'ǒ': 'o', 'ò': 'o',
      'ū': 'u', 'ú': 'u', 'ǔ': 'u', 'ù': 'u',
      'ǖ': 'v', 'ǘ': 'v', 'ǚ': 'v', 'ǜ': 'v',
    };
    return map[m] || m;
  });

  // Check for compound initials first
  const compounds = ['zh', 'ch', 'sh'];
  for (const c of compounds) {
    if (normalized.startsWith(c)) return c;
  }

  // Single consonant initials
  const consonants = 'bpmfdtnlgkhjqxrzcsyw';
  if (consonants.includes(normalized[0])) {
    return normalized[0];
  }

  return ''; // Vowel-initial syllable
}

/**
 * Extract the final (vowel + ending) from pinyin
 * e.g., "māi" -> "ai", "shì" -> "i", "guān" -> "uan"
 */
function getFinal(pinyin: string): string {
  const normalized = pinyin.toLowerCase().replace(/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/g, m => {
    const map: Record<string, string> = {
      'ā': 'a', 'á': 'a', 'ǎ': 'a', 'à': 'a',
      'ē': 'e', 'é': 'e', 'ě': 'e', 'è': 'e',
      'ī': 'i', 'í': 'i', 'ǐ': 'i', 'ì': 'i',
      'ō': 'o', 'ó': 'o', 'ǒ': 'o', 'ò': 'o',
      'ū': 'u', 'ú': 'u', 'ǔ': 'u', 'ù': 'u',
      'ǖ': 'v', 'ǘ': 'v', 'ǚ': 'v', 'ǜ': 'v',
    };
    return map[m] || m;
  });

  const initial = getInitial(pinyin);
  return normalized.slice(initial.length);
}

/**
 * Calculate pinyin similarity score (0-1)
 * Higher = more similar (harder distractor)
 */
export function pinyinSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;

  const aWords = a.split(/\s+/);
  const bWords = b.split(/\s+/);

  // For multi-syllable words, compare first syllable
  const aFirst = aWords[0] || '';
  const bFirst = bWords[0] || '';

  let score = 0;

  // Same initial = +0.4
  if (getInitial(aFirst) === getInitial(bFirst)) {
    score += 0.4;
  }

  // Same final = +0.4
  if (getFinal(aFirst) === getFinal(bFirst)) {
    score += 0.4;
  }

  // Same length = +0.2
  if (aWords.length === bWords.length) {
    score += 0.2;
  }

  return Math.min(1, score);
}

// -----------------------------------------------------------------------------
// Hanzi Similarity
// -----------------------------------------------------------------------------

/**
 * Calculate hanzi visual similarity score (0-1)
 * Based on shared radicals/components
 */
export function hanziSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;

  // Simple character overlap for now
  // In production, would use radical decomposition database
  const aChars = new Set(a.split(''));
  const bChars = new Set(b.split(''));

  let shared = 0;
  for (const char of aChars) {
    if (bChars.has(char)) shared++;
  }

  const total = Math.max(aChars.size, bChars.size);
  return total > 0 ? shared / total : 0;
}

// -----------------------------------------------------------------------------
// Category Matching
// -----------------------------------------------------------------------------

/**
 * Check if two words are in the same category
 */
export function sameCategory(a: R2Vocab, b: R2Vocab): boolean {
  if (!a.category || !b.category) return false;
  return a.category.toLowerCase() === b.category.toLowerCase();
}

/**
 * Get words from the same category
 */
function getCategoryMatches(target: R2Vocab, pool: R2Vocab[]): R2Vocab[] {
  if (!target.category) return [];

  return pool.filter(w =>
    w.id !== target.id &&
    w.english !== target.english &&
    sameCategory(w, target)
  );
}

// -----------------------------------------------------------------------------
// Main Selection Logic
// -----------------------------------------------------------------------------

/**
 * Shuffle array using Fisher-Yates
 */
function shuffle<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Select distractors based on difficulty and similarity metrics
 */
export function selectDistractors(options: DistractorOptions): DistractorResult {
  const {
    target,
    pool,
    count = 3,
    difficulty = 'adaptive',
    confusionPairs = [],
    userAccuracy = 0.7,
    addVariety = true,
  } = options;

  // Filter out target word and words with same meaning
  const candidates = pool.filter(w =>
    w.id !== target.id &&
    w.english.toLowerCase() !== target.english.toLowerCase()
  );

  if (candidates.length < count) {
    // Not enough candidates - return what we have
    return {
      distractors: shuffle(candidates).slice(0, count),
      reason: 'random',
    };
  }

  // Determine effective difficulty
  let effectiveDifficulty = difficulty;
  if (difficulty === 'adaptive') {
    // High accuracy (>80%) = harder distractors
    // Low accuracy (<50%) = easier distractors
    if (userAccuracy > 0.8) effectiveDifficulty = 'hard';
    else if (userAccuracy < 0.5) effectiveDifficulty = 'easy';
    else effectiveDifficulty = 'medium';
  }

  const selected: R2Vocab[] = [];
  let reason: DistractorResult['reason'] = 'random';

  // Priority 1: Confusion pairs (if any, always include 1)
  if (confusionPairs.length > 0 && effectiveDifficulty !== 'easy') {
    const confusionMatches = candidates.filter(w =>
      confusionPairs.includes(w.hanzi) || confusionPairs.includes(w.id)
    );
    if (confusionMatches.length > 0) {
      selected.push(confusionMatches[0]);
      reason = 'confusion';
    }
  }

  // Fill remaining slots based on difficulty
  const remaining = count - selected.length;
  const selectedIds = new Set(selected.map(w => w.id));

  switch (effectiveDifficulty) {
    case 'easy': {
      // Different category = easy
      const diffCategory = candidates.filter(w =>
        !selectedIds.has(w.id) &&
        !sameCategory(w, target)
      );
      const shuffled = shuffle(diffCategory);
      for (const w of shuffled) {
        if (selected.length >= count) break;
        selected.push(w);
        selectedIds.add(w.id);
      }
      if (reason === 'random') reason = 'category';
      break;
    }

    case 'medium': {
      // Same category = medium
      const sameCategory = getCategoryMatches(target, candidates).filter(w =>
        !selectedIds.has(w.id)
      );
      const shuffled = shuffle(sameCategory);
      for (const w of shuffled) {
        if (selected.length >= count) break;
        selected.push(w);
        selectedIds.add(w.id);
      }
      if (reason === 'random') reason = 'category';
      break;
    }

    case 'hard': {
      // Same category + similar pinyin = hard
      const hardCandidates = candidates
        .filter(w => !selectedIds.has(w.id))
        .map(w => ({
          word: w,
          score: (sameCategory(w, target) ? 0.5 : 0) +
            pinyinSimilarity(w.pinyin || '', target.pinyin || '') * 0.3 +
            hanziSimilarity(w.hanzi, target.hanzi) * 0.2,
        }))
        .sort((a, b) => b.score - a.score);

      for (const { word } of hardCandidates) {
        if (selected.length >= count) break;
        selected.push(word);
        selectedIds.add(word.id);
      }
      if (reason === 'random') reason = 'pinyin';
      break;
    }
  }

  // Fill any remaining with random
  if (selected.length < count) {
    const remaining = candidates.filter(w => !selectedIds.has(w.id));
    const shuffled = shuffle(remaining);
    for (const w of shuffled) {
      if (selected.length >= count) break;
      selected.push(w);
    }
  }

  // Add variety: ~10% chance to swap one distractor for random
  if (addVariety && selected.length >= count && Math.random() < 0.1) {
    const randomPool = candidates.filter(w => !selectedIds.has(w.id));
    if (randomPool.length > 0) {
      const randomWord = randomPool[Math.floor(Math.random() * randomPool.length)];
      const swapIndex = Math.floor(Math.random() * selected.length);
      selected[swapIndex] = randomWord;
    }
  }

  return {
    distractors: shuffle(selected), // Shuffle final order
    reason,
  };
}

// -----------------------------------------------------------------------------
// Difficulty Estimation
// -----------------------------------------------------------------------------

/**
 * Estimate appropriate difficulty based on user metrics
 */
export function estimateDifficulty(
  targetAccuracy: number,
  overallAccuracy: number,
  confusionCount: number,
): DistractorDifficulty {
  // If user confuses this word often, use easier distractors
  if (confusionCount >= 3) return 'easy';

  // Very accurate on this word = make it harder
  if (targetAccuracy > 0.9 && overallAccuracy > 0.7) return 'hard';

  // Struggling overall = keep it easier
  if (overallAccuracy < 0.5) return 'easy';

  // Default to medium
  return 'medium';
}

