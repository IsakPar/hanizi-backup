/**
 * Word Resolver
 *
 * Resolves Smart Layer queue items (targetIds) to full PracticeWord format.
 * Uses the content cache for O(1) lookups and integrates with smart distractor selection.
 */

import { getVocabByIds, getVocabByHanzis, getVocabByLevel } from './cache';
import type { CachedVocab } from './types';
import type { PracticeWord } from '../../types/practice';
import {
  selectDistractors,
  type DistractorDifficulty,
} from '../vocabulary/distractor-selection';

// CDN base URL for audio files (served directly from R2)
const CDN_BASE = 'https://content.polymasterlabs.com';

/**
 * Construct audio URL from R2 key
 */
function buildAudioUrl(audioKey: string | null): string | undefined {
  if (!audioKey) return undefined;
  return `${CDN_BASE}/${audioKey}`;
}

/**
 * Convert cached vocab to format compatible with distractor selection
 */
function cachedToR2Format(cached: CachedVocab) {
  return {
    id: cached.id,
    hanzi: cached.hanzi,
    pinyin: cached.pinyin,
    english: cached.english,
    category: cached.category,
    hskLevel: cached.hskLevel,
    audioFile: cached.wordAudioKey ?? undefined,
    exampleChinese: cached.exampleChinese ?? undefined,
    examplePinyin: cached.examplePinyin ?? undefined,
    exampleEnglish: cached.exampleEnglish ?? undefined,
  };
}

/**
 * Convert cached vocab to PracticeWord format
 */
function toPracticeWord(
  vocab: CachedVocab,
  options?: string[]
): PracticeWord {
  return {
    id: vocab.id,
    hanzi: vocab.hanzi,
    pinyin: vocab.pinyin,
    meaning: vocab.english,
    options,
    sentence: vocab.exampleChinese ?? undefined,
    sentencePinyin: vocab.examplePinyin ?? undefined,
    sentenceMeaning: vocab.exampleEnglish ?? undefined,
    audioUrl: buildAudioUrl(vocab.wordAudioKey),
    sentenceAudioUrl: buildAudioUrl(vocab.exampleAudioKey),
  };
}

// In-memory cache for level vocabulary (for MCQ options)
const levelVocabCache = new Map<number, CachedVocab[]>();

export interface ResolverOptions {
  /** Whether to generate MCQ options for each word */
  includeMcqOptions?: boolean;
  /** Difficulty for distractor selection */
  difficulty?: DistractorDifficulty;
  /** User's overall accuracy (0-1) for adaptive difficulty */
  userAccuracy?: number;
  /** Known confusion pairs for smart distractors */
  confusionPairs?: Map<string, string[]>;
}

/**
 * Create a resolver function for the practice queue
 *
 * @param options Configuration options
 * @returns Resolver function that maps word IDs to PracticeWord objects
 */
export function createWordResolver(options: ResolverOptions = {}) {
  const {
    includeMcqOptions = true,
    difficulty = 'adaptive',
    userAccuracy = 0.7,
    confusionPairs,
  } = options;

  return async function resolveWords(targetIds: string[]): Promise<PracticeWord[]> {
    if (targetIds.length === 0) return [];

    // Try lookup by ID first, then by hanzi
    let vocabItems = await getVocabByIds(targetIds);

    // If we didn't find items by ID, try by hanzi
    if (vocabItems.length === 0) {
      vocabItems = await getVocabByHanzis(targetIds);
    }

    if (vocabItems.length === 0) {
      console.warn('[WordResolver] No vocabulary found for targets:', targetIds);
      return [];
    }

    // Get HSK levels we need for MCQ options
    const hskLevels = [...new Set(vocabItems.map(v => v.hskLevel))];

    // Load level vocabulary into cache for MCQ options
    if (includeMcqOptions) {
      for (const level of hskLevels) {
        if (!levelVocabCache.has(level)) {
          const levelVocab = await getVocabByLevel(level);
          levelVocabCache.set(level, levelVocab);
        }
      }
    }

    // Convert to PracticeWord with smart options
    const practiceWords: PracticeWord[] = [];

    for (const vocab of vocabItems) {
      let mcqOptions: string[] | undefined;

      if (includeMcqOptions) {
        const levelVocab = levelVocabCache.get(vocab.hskLevel) || [];

        // Convert to R2 format for distractor selection
        const pool = levelVocab.map(cachedToR2Format);
        const target = cachedToR2Format(vocab);

        // Get confusion pairs for this word
        const wordConfusions = confusionPairs?.get(vocab.hanzi) || [];

        // Use smart distractor selection
        const { distractors } = selectDistractors({
          target,
          pool,
          count: 3,
          difficulty,
          userAccuracy,
          confusionPairs: wordConfusions,
          addVariety: true,
        });

        // Build options: correct answer + distractors (shuffled)
        const allOptions = [vocab.english, ...distractors.map(d => d.english)];
        mcqOptions = shuffleArray(allOptions);
      }

      practiceWords.push(toPracticeWord(vocab, mcqOptions));
    }

    if (__DEV__) {
      console.log('[WordResolver] Resolved', practiceWords.length, 'words');
    }

    return practiceWords;
  };
}

/**
 * Shuffle array using Fisher-Yates
 */
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Clear the level vocabulary cache (call when content is re-downloaded)
 */
export function clearResolverCache(): void {
  levelVocabCache.clear();
}

/**
 * Preload vocabulary for an HSK level into the resolver cache
 * Call this before a practice session for faster resolution
 */
export async function preloadLevel(hskLevel: number): Promise<void> {
  if (!levelVocabCache.has(hskLevel)) {
    const levelVocab = await getVocabByLevel(hskLevel);
    levelVocabCache.set(hskLevel, levelVocab);
    if (__DEV__) {
      console.log('[WordResolver] Preloaded', levelVocab.length, 'words for HSK', hskLevel);
    }
  }
}

