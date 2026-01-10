/**
 * Content Cache Tests
 *
 * Tests for SQLite-backed vocabulary and lesson cache.
 * Uses the expo-sqlite mock for testing.
 */

import {
  storeHskLevel,
  getVocabById,
  getVocabByHanzi,
  getVocabByIds,
  getVocabByHanzis,
  getVocabByLevel,
  getVocabForLesson,
  getLessonsByLevel,
  getLesson,
  getDownloadMeta,
  getDownloadedLevels,
  isLevelDownloaded,
  clearLevel,
  clearAll,
  getCacheStats,
  resetDbConnection,
} from '../cache';
import type { HskLevelDownload, VocabDownload, LessonDownload } from '../types';
import { resetMockDatabase } from '../../metrics/__tests__/__mocks__/expo-sqlite';

// -----------------------------------------------------------------------------
// Test Data Factories
// -----------------------------------------------------------------------------

function createVocabDownload(overrides: Partial<VocabDownload> & { id: string }): VocabDownload {
  return {
    id: overrides.id,
    hanzi: overrides.hanzi || '你好',
    pinyin: overrides.pinyin || 'nǐ hǎo',
    english: overrides.english || 'hello',
    category: overrides.category || 'greetings',
    hskLevel: overrides.hskLevel || 1,
    introLessonIndex: overrides.introLessonIndex || 1,
    wordAudioR2Key: overrides.wordAudioR2Key ?? null,
    exampleChinese: overrides.exampleChinese ?? null,
    examplePinyin: overrides.examplePinyin ?? null,
    exampleEnglish: overrides.exampleEnglish ?? null,
    exampleAudioR2Key: overrides.exampleAudioR2Key ?? null,
  };
}

function createLessonDownload(overrides: Partial<LessonDownload> & { id: string }): LessonDownload {
  return {
    id: overrides.id,
    lessonNumber: overrides.lessonNumber || 1,
    title: overrides.title || 'Lesson 1',
    description: overrides.description ?? null,
    targetVocabulary: overrides.targetVocabulary || [],
    practiceData: overrides.practiceData,
  };
}

function createHskLevelDownload(
  hskLevel: number,
  vocabulary: VocabDownload[],
  lessons: LessonDownload[]
): HskLevelDownload {
  return {
    hskLevel,
    contentVersion: `v${hskLevel}.0.0`,
    schemaVersion: 1,
    downloadedAt: new Date().toISOString(),
    vocabulary,
    lessons,
    stats: {
      totalWords: vocabulary.length,
      totalLessons: lessons.length,
    },
  };
}

// -----------------------------------------------------------------------------
// Setup & Teardown
// -----------------------------------------------------------------------------

beforeEach(async () => {
  // Reset mock database and clear all data before each test
  resetMockDatabase();
  resetDbConnection();
});

// -----------------------------------------------------------------------------
// Store & Retrieve Tests
// -----------------------------------------------------------------------------

describe('storeHskLevel', () => {
  it('stores and retrieves vocabulary', async () => {
    const vocab = [
      createVocabDownload({ id: 'v1', hanzi: '你好', english: 'hello' }),
      createVocabDownload({ id: 'v2', hanzi: '老师', english: 'teacher' }),
    ];
    const lessons = [createLessonDownload({ id: 'l1' })];
    const download = createHskLevelDownload(1, vocab, lessons);

    await storeHskLevel(download);

    // Verify vocab was stored
    const result = await getVocabById('v1');
    expect(result).not.toBeNull();
    expect(result?.hanzi).toBe('你好');
    expect(result?.english).toBe('hello');
  });

  it('stores and retrieves lessons', async () => {
    const vocab = [createVocabDownload({ id: 'v1' })];
    const lessons = [
      createLessonDownload({
        id: 'l1',
        lessonNumber: 1,
        title: 'Greetings',
        targetVocabulary: ['你好'],
      }),
    ];
    const download = createHskLevelDownload(1, vocab, lessons);

    await storeHskLevel(download);

    const result = await getLesson(1, 1);
    expect(result).not.toBeNull();
    expect(result?.title).toBe('Greetings');
    expect(result?.targetVocabulary).toContain('你好');
  });

  it('stores download metadata', async () => {
    const download = createHskLevelDownload(
      1,
      [createVocabDownload({ id: 'v1' })],
      [createLessonDownload({ id: 'l1' })]
    );

    await storeHskLevel(download);

    const meta = await getDownloadMeta(1);
    expect(meta).not.toBeNull();
    expect(meta?.contentVersion).toBe('v1.0.0');
    expect(meta?.vocabCount).toBe(1);
    expect(meta?.lessonCount).toBe(1);
  });

  it('replaces existing level data', async () => {
    // Store initial version
    const downloadV1 = createHskLevelDownload(
      1,
      [createVocabDownload({ id: 'v1', hanzi: '你好' })],
      []
    );
    await storeHskLevel(downloadV1);

    // Store updated version
    const downloadV2: HskLevelDownload = {
      ...createHskLevelDownload(
        1,
        [createVocabDownload({ id: 'v2', hanzi: '再见' })],
        []
      ),
      contentVersion: 'v1.1.0',
    };
    await storeHskLevel(downloadV2);

    // Old vocab should be gone
    const oldVocab = await getVocabById('v1');
    expect(oldVocab).toBeNull();

    // New vocab should exist
    const newVocab = await getVocabById('v2');
    expect(newVocab).not.toBeNull();
    expect(newVocab?.hanzi).toBe('再见');

    // Meta should be updated
    const meta = await getDownloadMeta(1);
    expect(meta?.contentVersion).toBe('v1.1.0');
  });

  it('stores practiceData JSON correctly', async () => {
    const lessons = [
      createLessonDownload({
        id: 'l1',
        practiceData: {
          slots: [
            { wordId: 'v1', hanzi: '你好', position: 0, isFocus: true, alternatives: ['v2'] },
          ],
          connectedWords: ['v3', 'v4'],
        },
      }),
    ];
    const download = createHskLevelDownload(1, [], lessons);

    await storeHskLevel(download);

    const result = await getLesson(1, 1);
    expect(result?.practiceData).toBeDefined();
    expect(result?.practiceData?.slots).toHaveLength(1);
    expect(result?.practiceData?.connectedWords).toContain('v3');
  });
});

// -----------------------------------------------------------------------------
// Vocabulary Lookup Tests
// -----------------------------------------------------------------------------

describe('getVocabById', () => {
  beforeEach(async () => {
    const download = createHskLevelDownload(
      1,
      [
        createVocabDownload({ id: 'v1', hanzi: '你好' }),
        createVocabDownload({ id: 'v2', hanzi: '老师' }),
      ],
      []
    );
    await storeHskLevel(download);
  });

  it('returns correct vocab by ID', async () => {
    const result = await getVocabById('v1');
    expect(result?.hanzi).toBe('你好');
  });

  it('returns null for non-existent ID', async () => {
    const result = await getVocabById('nonexistent');
    expect(result).toBeNull();
  });
});

describe('getVocabByHanzi', () => {
  beforeEach(async () => {
    const download = createHskLevelDownload(
      1,
      [
        createVocabDownload({ id: 'v1', hanzi: '你好' }),
        createVocabDownload({ id: 'v2', hanzi: '老师' }),
      ],
      []
    );
    await storeHskLevel(download);
  });

  it('returns correct vocab by hanzi', async () => {
    const result = await getVocabByHanzi('老师');
    expect(result?.id).toBe('v2');
    expect(result?.english).toBe('hello'); // Default from factory
  });

  it('returns null for non-existent hanzi', async () => {
    const result = await getVocabByHanzi('未知词');
    expect(result).toBeNull();
  });

  it('handles Chinese characters correctly', async () => {
    // Store vocab with various Chinese characters
    const download = createHskLevelDownload(
      2,
      [
        createVocabDownload({ id: 'v3', hanzi: '漂亮', hskLevel: 2 }),
        createVocabDownload({ id: 'v4', hanzi: '帮助', hskLevel: 2 }),
      ],
      []
    );
    await storeHskLevel(download);

    const result = await getVocabByHanzi('漂亮');
    expect(result?.id).toBe('v3');
  });
});

describe('getVocabByIds (batch)', () => {
  beforeEach(async () => {
    const download = createHskLevelDownload(
      1,
      [
        createVocabDownload({ id: 'v1', hanzi: '一' }),
        createVocabDownload({ id: 'v2', hanzi: '二' }),
        createVocabDownload({ id: 'v3', hanzi: '三' }),
      ],
      []
    );
    await storeHskLevel(download);
  });

  it('returns multiple vocab items', async () => {
    const results = await getVocabByIds(['v1', 'v3']);
    expect(results).toHaveLength(2);
  });

  it('maintains order of requested IDs', async () => {
    const results = await getVocabByIds(['v3', 'v1', 'v2']);
    expect(results[0].id).toBe('v3');
    expect(results[1].id).toBe('v1');
    expect(results[2].id).toBe('v2');
  });

  it('filters out non-existent IDs', async () => {
    const results = await getVocabByIds(['v1', 'nonexistent', 'v2']);
    expect(results).toHaveLength(2);
    expect(results.map(r => r.id)).toEqual(['v1', 'v2']);
  });

  it('returns empty array for empty input', async () => {
    const results = await getVocabByIds([]);
    expect(results).toEqual([]);
  });
});

describe('getVocabByHanzis (batch)', () => {
  beforeEach(async () => {
    const download = createHskLevelDownload(
      1,
      [
        createVocabDownload({ id: 'v1', hanzi: '你好' }),
        createVocabDownload({ id: 'v2', hanzi: '老师' }),
        createVocabDownload({ id: 'v3', hanzi: '学生' }),
      ],
      []
    );
    await storeHskLevel(download);
  });

  it('returns multiple vocab items by hanzi', async () => {
    const results = await getVocabByHanzis(['你好', '学生']);
    expect(results).toHaveLength(2);
  });

  it('maintains order of requested hanzis', async () => {
    const results = await getVocabByHanzis(['学生', '你好']);
    expect(results[0].hanzi).toBe('学生');
    expect(results[1].hanzi).toBe('你好');
  });
});

describe('getVocabByLevel', () => {
  beforeEach(async () => {
    // Store HSK 1 vocab
    await storeHskLevel(createHskLevelDownload(
      1,
      [
        createVocabDownload({ id: 'v1', hanzi: '你好', hskLevel: 1, introLessonIndex: 2 }),
        createVocabDownload({ id: 'v2', hanzi: '老师', hskLevel: 1, introLessonIndex: 1 }),
      ],
      []
    ));

    // Store HSK 2 vocab
    await storeHskLevel(createHskLevelDownload(
      2,
      [
        createVocabDownload({ id: 'v3', hanzi: '漂亮', hskLevel: 2 }),
      ],
      []
    ));
  });

  it('returns only vocab for requested level', async () => {
    const results = await getVocabByLevel(1);
    expect(results).toHaveLength(2);
    expect(results.every(v => v.hskLevel === 1)).toBe(true);
  });

  it('returns vocab sorted by introLessonIndex', async () => {
    const results = await getVocabByLevel(1);
    expect(results[0].hanzi).toBe('老师'); // introLessonIndex 1
    expect(results[1].hanzi).toBe('你好'); // introLessonIndex 2
  });

  it('returns empty array for level with no vocab', async () => {
    const results = await getVocabByLevel(99);
    expect(results).toEqual([]);
  });
});

describe('getVocabForLesson', () => {
  beforeEach(async () => {
    await storeHskLevel(createHskLevelDownload(
      1,
      [
        createVocabDownload({ id: 'v1', hanzi: '你好', hskLevel: 1, introLessonIndex: 1 }),
        createVocabDownload({ id: 'v2', hanzi: '老师', hskLevel: 1, introLessonIndex: 1 }),
        createVocabDownload({ id: 'v3', hanzi: '学生', hskLevel: 1, introLessonIndex: 2 }),
      ],
      []
    ));
  });

  it('returns vocab for specific lesson', async () => {
    const results = await getVocabForLesson(1, 1);
    expect(results).toHaveLength(2);
    expect(results.every(v => v.introLessonIndex === 1)).toBe(true);
  });

  it('returns empty for lesson with no vocab', async () => {
    const results = await getVocabForLesson(1, 99);
    expect(results).toEqual([]);
  });
});

// -----------------------------------------------------------------------------
// Lesson Lookup Tests
// -----------------------------------------------------------------------------

describe('getLessonsByLevel', () => {
  beforeEach(async () => {
    await storeHskLevel(createHskLevelDownload(
      1,
      [],
      [
        createLessonDownload({ id: 'l2', lessonNumber: 2, title: 'Family' }),
        createLessonDownload({ id: 'l1', lessonNumber: 1, title: 'Greetings' }),
      ]
    ));
  });

  it('returns lessons sorted by lesson number', async () => {
    const results = await getLessonsByLevel(1);
    expect(results).toHaveLength(2);
    expect(results[0].lessonNumber).toBe(1);
    expect(results[1].lessonNumber).toBe(2);
  });
});

describe('getLesson', () => {
  beforeEach(async () => {
    await storeHskLevel(createHskLevelDownload(
      1,
      [],
      [
        createLessonDownload({ id: 'l1', lessonNumber: 1, title: 'Greetings' }),
        createLessonDownload({ id: 'l2', lessonNumber: 2, title: 'Family' }),
      ]
    ));
  });

  it('returns specific lesson by level and number', async () => {
    const result = await getLesson(1, 2);
    expect(result?.id).toBe('l2');
    expect(result?.title).toBe('Family');
  });

  it('returns null for non-existent lesson', async () => {
    const result = await getLesson(1, 99);
    expect(result).toBeNull();
  });
});

// -----------------------------------------------------------------------------
// Download Metadata Tests
// -----------------------------------------------------------------------------

describe('getDownloadMeta', () => {
  it('returns meta for downloaded level', async () => {
    await storeHskLevel(createHskLevelDownload(
      1,
      [createVocabDownload({ id: 'v1' })],
      []
    ));

    const meta = await getDownloadMeta(1);
    expect(meta).not.toBeNull();
    expect(meta?.hskLevel).toBe(1);
    expect(meta?.downloadedAt).toBeDefined();
  });

  it('returns null for not-downloaded level', async () => {
    const meta = await getDownloadMeta(99);
    expect(meta).toBeNull();
  });
});

describe('getDownloadedLevels', () => {
  it('returns all downloaded levels sorted', async () => {
    await storeHskLevel(createHskLevelDownload(2, [], []));
    await storeHskLevel(createHskLevelDownload(1, [], []));
    await storeHskLevel(createHskLevelDownload(3, [], []));

    const levels = await getDownloadedLevels();
    expect(levels).toHaveLength(3);
    expect(levels[0].hskLevel).toBe(1);
    expect(levels[1].hskLevel).toBe(2);
    expect(levels[2].hskLevel).toBe(3);
  });

  it('returns empty array if nothing downloaded', async () => {
    const levels = await getDownloadedLevels();
    expect(levels).toEqual([]);
  });
});

describe('isLevelDownloaded', () => {
  it('returns true for downloaded level', async () => {
    await storeHskLevel(createHskLevelDownload(1, [], []));
    expect(await isLevelDownloaded(1)).toBe(true);
  });

  it('returns false for not-downloaded level', async () => {
    expect(await isLevelDownloaded(99)).toBe(false);
  });
});

// -----------------------------------------------------------------------------
// Cache Management Tests
// -----------------------------------------------------------------------------

describe('clearLevel', () => {
  beforeEach(async () => {
    await storeHskLevel(createHskLevelDownload(
      1,
      [createVocabDownload({ id: 'v1', hskLevel: 1 })],
      [createLessonDownload({ id: 'l1' })]
    ));
    await storeHskLevel(createHskLevelDownload(
      2,
      [createVocabDownload({ id: 'v2', hskLevel: 2 })],
      [createLessonDownload({ id: 'l2' })]
    ));
  });

  it('clears only specified level', async () => {
    await clearLevel(1);

    // Level 1 should be gone
    expect(await isLevelDownloaded(1)).toBe(false);
    expect(await getVocabById('v1')).toBeNull();

    // Level 2 should still exist
    expect(await isLevelDownloaded(2)).toBe(true);
    expect(await getVocabById('v2')).not.toBeNull();
  });
});

describe('clearAll', () => {
  it('clears all cached data', async () => {
    await storeHskLevel(createHskLevelDownload(1, [], []));
    await storeHskLevel(createHskLevelDownload(2, [], []));

    await clearAll();

    expect(await getDownloadedLevels()).toEqual([]);
  });
});

describe('getCacheStats', () => {
  it('returns correct counts', async () => {
    await storeHskLevel(createHskLevelDownload(
      1,
      [
        createVocabDownload({ id: 'v1' }),
        createVocabDownload({ id: 'v2' }),
      ],
      [
        createLessonDownload({ id: 'l1' }),
      ]
    ));

    const stats = await getCacheStats();
    expect(stats.vocabCount).toBe(2);
    expect(stats.lessonCount).toBe(1);
    expect(stats.levelsDownloaded).toBe(1);
  });

  it('returns zeros for empty cache', async () => {
    const stats = await getCacheStats();
    expect(stats.vocabCount).toBe(0);
    expect(stats.lessonCount).toBe(0);
    expect(stats.levelsDownloaded).toBe(0);
  });
});

// -----------------------------------------------------------------------------
// Edge Cases
// -----------------------------------------------------------------------------

describe('edge cases', () => {
  it('handles special characters in vocab', async () => {
    await storeHskLevel(createHskLevelDownload(
      1,
      [
        createVocabDownload({
          id: 'v1',
          hanzi: '什么',
          english: "what? (question word)",
          exampleChinese: '你要什么？',
        }),
      ],
      []
    ));

    const result = await getVocabById('v1');
    expect(result?.english).toBe("what? (question word)");
    expect(result?.exampleChinese).toBe('你要什么？');
  });

  it('handles null audio keys', async () => {
    await storeHskLevel(createHskLevelDownload(
      1,
      [
        createVocabDownload({
          id: 'v1',
          wordAudioR2Key: null,
          exampleAudioR2Key: null,
        }),
      ],
      []
    ));

    const result = await getVocabById('v1');
    expect(result?.wordAudioKey).toBeNull();
    expect(result?.exampleAudioKey).toBeNull();
  });

  it('handles empty targetVocabulary in lessons', async () => {
    await storeHskLevel(createHskLevelDownload(
      1,
      [],
      [createLessonDownload({ id: 'l1', targetVocabulary: [] })]
    ));

    const result = await getLesson(1, 1);
    expect(result?.targetVocabulary).toEqual([]);
  });

  it('handles null description in lessons', async () => {
    await storeHskLevel(createHskLevelDownload(
      1,
      [],
      [createLessonDownload({ id: 'l1', description: null })]
    ));

    const result = await getLesson(1, 1);
    expect(result?.description).toBeNull();
  });
});

