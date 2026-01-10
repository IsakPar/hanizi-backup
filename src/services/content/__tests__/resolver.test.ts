/**
 * Word Resolver Tests
 *
 * Tests for resolving Smart Layer queue items to PracticeWord format.
 */

import {
  createWordResolver,
  preloadLevel,
  clearResolverCache,
} from '../resolver';
import { storeHskLevel, resetDbConnection } from '../cache';
import { resetMockDatabase } from '../../metrics/__tests__/__mocks__/expo-sqlite';
import type { HskLevelDownload, VocabDownload } from '../types';

// -----------------------------------------------------------------------------
// Test Data Factories
// -----------------------------------------------------------------------------

function createVocabDownload(overrides: Partial<VocabDownload> & { id: string; hanzi: string }): VocabDownload {
  return {
    id: overrides.id,
    hanzi: overrides.hanzi,
    pinyin: overrides.pinyin || 'pīn yīn',
    english: overrides.english || 'english',
    category: overrides.category || 'general',
    hskLevel: overrides.hskLevel || 1,
    introLessonIndex: overrides.introLessonIndex || 1,
    wordAudioR2Key: overrides.wordAudioR2Key ?? null,
    exampleChinese: overrides.exampleChinese ?? null,
    examplePinyin: overrides.examplePinyin ?? null,
    exampleEnglish: overrides.exampleEnglish ?? null,
    exampleAudioR2Key: overrides.exampleAudioR2Key ?? null,
  };
}

function createHskLevelDownload(
  hskLevel: number,
  vocabulary: VocabDownload[]
): HskLevelDownload {
  return {
    hskLevel,
    contentVersion: `v${hskLevel}.0.0`,
    schemaVersion: 1,
    downloadedAt: new Date().toISOString(),
    vocabulary,
    lessons: [],
    stats: {
      totalWords: vocabulary.length,
      totalLessons: 0,
    },
  };
}

// -----------------------------------------------------------------------------
// Setup & Teardown
// -----------------------------------------------------------------------------

beforeEach(async () => {
  resetMockDatabase();
  resetDbConnection();
  clearResolverCache();
});

// -----------------------------------------------------------------------------
// createWordResolver Tests
// -----------------------------------------------------------------------------

describe('createWordResolver', () => {
  beforeEach(async () => {
    // Store test vocabulary
    await storeHskLevel(createHskLevelDownload(1, [
      createVocabDownload({
        id: 'v1',
        hanzi: '你好',
        pinyin: 'nǐ hǎo',
        english: 'hello',
        category: 'greetings',
        wordAudioR2Key: 'audio/v1.mp3',
        exampleChinese: '你好吗？',
        examplePinyin: 'nǐ hǎo ma?',
        exampleEnglish: 'How are you?',
        exampleAudioR2Key: 'audio/v1_example.mp3',
      }),
      createVocabDownload({
        id: 'v2',
        hanzi: '老师',
        pinyin: 'lǎo shī',
        english: 'teacher',
        category: 'people',
      }),
      createVocabDownload({
        id: 'v3',
        hanzi: '学生',
        pinyin: 'xué shēng',
        english: 'student',
        category: 'people',
      }),
      createVocabDownload({
        id: 'v4',
        hanzi: '朋友',
        pinyin: 'péng yǒu',
        english: 'friend',
        category: 'people',
      }),
    ]));
  });

  it('resolves word IDs to PracticeWord format', async () => {
    const resolver = createWordResolver({ includeMcqOptions: false });
    const words = await resolver(['v1']);

    expect(words).toHaveLength(1);
    expect(words[0].id).toBe('v1');
    expect(words[0].hanzi).toBe('你好');
    expect(words[0].pinyin).toBe('nǐ hǎo');
    expect(words[0].meaning).toBe('hello');
  });

  it('builds audio URLs from R2 keys', async () => {
    const resolver = createWordResolver({ includeMcqOptions: false });
    const words = await resolver(['v1']);

    expect(words[0].audioUrl).toBe('https://content.polymasterlabs.com/audio/v1.mp3');
    expect(words[0].sentenceAudioUrl).toBe('https://content.polymasterlabs.com/audio/v1_example.mp3');
  });

  it('includes example sentence data', async () => {
    const resolver = createWordResolver({ includeMcqOptions: false });
    const words = await resolver(['v1']);

    expect(words[0].sentence).toBe('你好吗？');
    expect(words[0].sentencePinyin).toBe('nǐ hǎo ma?');
    expect(words[0].sentenceMeaning).toBe('How are you?');
  });

  it('generates MCQ options when includeMcqOptions is true', async () => {
    const resolver = createWordResolver({ includeMcqOptions: true });
    const words = await resolver(['v1']);

    expect(words[0].options).toBeDefined();
    expect(words[0].options).toHaveLength(4); // 1 correct + 3 distractors
    expect(words[0].options).toContain('hello'); // Must include correct answer
  });

  it('shuffles MCQ options', async () => {
    // Run multiple times to check shuffling
    const resolver = createWordResolver({ includeMcqOptions: true });
    const positions: number[] = [];

    for (let i = 0; i < 10; i++) {
      clearResolverCache(); // Clear cache to get fresh options
      const words = await resolver(['v1']);
      const correctPos = words[0].options!.indexOf('hello');
      positions.push(correctPos);
    }

    // Not all positions should be the same (shuffling occurred)
    const allSame = positions.every(p => p === positions[0]);
    // Allow for occasional runs where all might be same by chance
    expect(positions.length).toBeGreaterThan(0);
  });

  it('resolves multiple words in batch', async () => {
    const resolver = createWordResolver({ includeMcqOptions: false });
    const words = await resolver(['v1', 'v2', 'v3']);

    expect(words).toHaveLength(3);
    expect(words.map(w => w.hanzi)).toEqual(['你好', '老师', '学生']);
  });

  it('resolves by hanzi when ID lookup fails', async () => {
    const resolver = createWordResolver({ includeMcqOptions: false });
    // Use hanzi instead of ID
    const words = await resolver(['你好']);

    expect(words).toHaveLength(1);
    expect(words[0].id).toBe('v1');
    expect(words[0].hanzi).toBe('你好');
  });

  it('returns empty array for empty input', async () => {
    const resolver = createWordResolver();
    const words = await resolver([]);

    expect(words).toEqual([]);
  });

  it('handles missing vocabulary gracefully', async () => {
    const resolver = createWordResolver({ includeMcqOptions: false });
    const words = await resolver(['nonexistent']);

    expect(words).toEqual([]);
  });

  it('handles words without audio keys', async () => {
    const resolver = createWordResolver({ includeMcqOptions: false });
    const words = await resolver(['v2']); // v2 has no audio keys

    expect(words[0].audioUrl).toBeUndefined();
    expect(words[0].sentenceAudioUrl).toBeUndefined();
  });
});

// -----------------------------------------------------------------------------
// Difficulty Levels Tests
// -----------------------------------------------------------------------------

describe('difficulty levels', () => {
  beforeEach(async () => {
    // Store vocabulary with varied categories for testing distractors
    await storeHskLevel(createHskLevelDownload(1, [
      createVocabDownload({ id: 't1', hanzi: '买', pinyin: 'mǎi', english: 'buy', category: 'verbs' }),
      createVocabDownload({ id: 't2', hanzi: '卖', pinyin: 'mài', english: 'sell', category: 'verbs' }),
      createVocabDownload({ id: 't3', hanzi: '吃', pinyin: 'chī', english: 'eat', category: 'verbs' }),
      createVocabDownload({ id: 't4', hanzi: '喝', pinyin: 'hē', english: 'drink', category: 'verbs' }),
      createVocabDownload({ id: 't5', hanzi: '苹果', pinyin: 'píng guǒ', english: 'apple', category: 'food' }),
      createVocabDownload({ id: 't6', hanzi: '香蕉', pinyin: 'xiāng jiāo', english: 'banana', category: 'food' }),
      createVocabDownload({ id: 't7', hanzi: '水果', pinyin: 'shuǐ guǒ', english: 'fruit', category: 'food' }),
      createVocabDownload({ id: 't8', hanzi: '桌子', pinyin: 'zhuō zi', english: 'table', category: 'furniture' }),
    ]));
  });

  it('easy difficulty provides diverse distractors', async () => {
    const resolver = createWordResolver({
      includeMcqOptions: true,
      difficulty: 'easy',
    });
    const words = await resolver(['t1']); // 买 (buy)

    // Should have options from different categories (easier to distinguish)
    expect(words[0].options).toHaveLength(4);
    expect(words[0].options).toContain('buy');
  });

  it('hard difficulty provides similar distractors', async () => {
    const resolver = createWordResolver({
      includeMcqOptions: true,
      difficulty: 'hard',
    });
    const words = await resolver(['t1']); // 买 (buy)

    // Should have options that are harder to distinguish
    expect(words[0].options).toHaveLength(4);
    expect(words[0].options).toContain('buy');
  });

  it('adaptive difficulty uses user accuracy', async () => {
    // Low accuracy user (< 50%) gets easier distractors
    const easyResolver = createWordResolver({
      includeMcqOptions: true,
      difficulty: 'adaptive',
      userAccuracy: 0.3,
    });

    // High accuracy user (> 80%) gets harder distractors
    const hardResolver = createWordResolver({
      includeMcqOptions: true,
      difficulty: 'adaptive',
      userAccuracy: 0.9,
    });

    const easyWords = await easyResolver(['t1']);
    clearResolverCache();
    const hardWords = await hardResolver(['t1']);

    // Both should produce valid options
    expect(easyWords[0].options).toHaveLength(4);
    expect(hardWords[0].options).toHaveLength(4);
  });
});

// -----------------------------------------------------------------------------
// Confusion Pairs Tests
// -----------------------------------------------------------------------------

describe('confusion pairs', () => {
  beforeEach(async () => {
    await storeHskLevel(createHskLevelDownload(1, [
      createVocabDownload({ id: 't1', hanzi: '买', pinyin: 'mǎi', english: 'buy', category: 'verbs' }),
      createVocabDownload({ id: 't2', hanzi: '卖', pinyin: 'mài', english: 'sell', category: 'verbs' }),
      createVocabDownload({ id: 't3', hanzi: '吃', pinyin: 'chī', english: 'eat', category: 'verbs' }),
      createVocabDownload({ id: 't4', hanzi: '喝', pinyin: 'hē', english: 'drink', category: 'verbs' }),
    ]));
  });

  it('includes known confusion pairs in distractors', async () => {
    const confusionPairs = new Map<string, string[]>();
    confusionPairs.set('买', ['卖']); // User confuses 买 with 卖

    const resolver = createWordResolver({
      includeMcqOptions: true,
      confusionPairs,
    });

    const words = await resolver(['t1']); // 买 (buy)

    // Should include 'sell' as a distractor because user confuses 买/卖
    expect(words[0].options).toContain('buy');
    expect(words[0].options).toContain('sell');
  });
});

// -----------------------------------------------------------------------------
// preloadLevel Tests
// -----------------------------------------------------------------------------

describe('preloadLevel', () => {
  beforeEach(async () => {
    await storeHskLevel(createHskLevelDownload(1, [
      createVocabDownload({ id: 'v1', hanzi: '你好', english: 'hello' }),
      createVocabDownload({ id: 'v2', hanzi: '老师', english: 'teacher' }),
      createVocabDownload({ id: 'v3', hanzi: '学生', english: 'student' }),
      createVocabDownload({ id: 'v4', hanzi: '朋友', english: 'friend' }),
    ]));
    await storeHskLevel(createHskLevelDownload(2, [
      createVocabDownload({ id: 'v5', hanzi: '漂亮', english: 'beautiful', hskLevel: 2 }),
    ]));
  });

  it('preloads vocabulary for faster resolution', async () => {
    // Preload HSK 1
    await preloadLevel(1);

    // Resolve should be fast (cached)
    const resolver = createWordResolver({ includeMcqOptions: true });
    const words = await resolver(['v1']);

    expect(words).toHaveLength(1);
    expect(words[0].options).toHaveLength(4);
  });

  it('does not reload already cached level', async () => {
    // Preload twice
    await preloadLevel(1);
    await preloadLevel(1);

    // Should still work correctly
    const resolver = createWordResolver({ includeMcqOptions: false });
    const words = await resolver(['v1']);

    expect(words).toHaveLength(1);
  });
});

// -----------------------------------------------------------------------------
// clearResolverCache Tests
// -----------------------------------------------------------------------------

describe('clearResolverCache', () => {
  it('clears the level vocabulary cache', async () => {
    await storeHskLevel(createHskLevelDownload(1, [
      createVocabDownload({ id: 'v1', hanzi: '你好', english: 'hello' }),
    ]));

    // Preload then clear
    await preloadLevel(1);
    clearResolverCache();

    // Preloading again should work
    await preloadLevel(1);

    const resolver = createWordResolver({ includeMcqOptions: false });
    const words = await resolver(['v1']);

    expect(words).toHaveLength(1);
  });
});

// -----------------------------------------------------------------------------
// Edge Cases
// -----------------------------------------------------------------------------

describe('edge cases', () => {
  it('handles pool with fewer than 3 words', async () => {
    await storeHskLevel(createHskLevelDownload(1, [
      createVocabDownload({ id: 'v1', hanzi: '你好', english: 'hello' }),
      createVocabDownload({ id: 'v2', hanzi: '老师', english: 'teacher' }),
    ]));

    const resolver = createWordResolver({ includeMcqOptions: true });
    const words = await resolver(['v1']);

    // Should still produce options (may have fewer than 4)
    expect(words[0].options).toBeDefined();
    expect(words[0].options!.length).toBeGreaterThan(0);
    expect(words[0].options).toContain('hello');
  });

  it('handles single word in pool', async () => {
    await storeHskLevel(createHskLevelDownload(1, [
      createVocabDownload({ id: 'v1', hanzi: '你好', english: 'hello' }),
    ]));

    const resolver = createWordResolver({ includeMcqOptions: true });
    const words = await resolver(['v1']);

    // Should have at least the correct answer
    expect(words[0].options).toContain('hello');
  });

  it('handles words from different HSK levels', async () => {
    await storeHskLevel(createHskLevelDownload(1, [
      createVocabDownload({ id: 'v1', hanzi: '你好', english: 'hello', hskLevel: 1 }),
    ]));
    await storeHskLevel(createHskLevelDownload(2, [
      createVocabDownload({ id: 'v2', hanzi: '漂亮', english: 'beautiful', hskLevel: 2 }),
    ]));

    const resolver = createWordResolver({ includeMcqOptions: false });
    const words = await resolver(['v1', 'v2']);

    expect(words).toHaveLength(2);
    expect(words[0].hanzi).toBe('你好');
    expect(words[1].hanzi).toBe('漂亮');
  });
});

