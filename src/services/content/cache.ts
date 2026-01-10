/**
 * Content Cache
 *
 * SQLite-backed cache for vocabulary and lessons.
 * Provides O(1) lookups by ID for fast practice queue resolution.
 */

import * as SQLite from 'expo-sqlite';
import type {
  VocabDownload,
  HskLevelDownload,
  DownloadMeta,
  CachedVocab,
  CachedLesson,
  LessonPracticeData,
} from './types';

const DB_NAME = 'hanzimaster_content.db';

let db: SQLite.SQLiteDatabase | null = null;

// ═══════════════════════════════════════════════════════════════════
// Database Initialization
// ═══════════════════════════════════════════════════════════════════

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (db) return db;

  db = await SQLite.openDatabaseAsync(DB_NAME);
  await initSchema(db);
  return db;
}

async function initSchema(database: SQLite.SQLiteDatabase): Promise<void> {
  await database.execAsync(`
    -- Vocabulary cache (O(1) lookup by ID)
    CREATE TABLE IF NOT EXISTS vocabulary_cache (
      id TEXT PRIMARY KEY,
      hanzi TEXT NOT NULL,
      pinyin TEXT NOT NULL,
      english TEXT NOT NULL,
      category TEXT NOT NULL,
      hsk_level INTEGER NOT NULL,
      intro_lesson_index INTEGER NOT NULL,
      word_audio_key TEXT,
      example_chinese TEXT,
      example_pinyin TEXT,
      example_english TEXT,
      example_audio_key TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_vocab_hsk ON vocabulary_cache(hsk_level);
    CREATE INDEX IF NOT EXISTS idx_vocab_intro ON vocabulary_cache(intro_lesson_index);
    CREATE INDEX IF NOT EXISTS idx_vocab_hanzi ON vocabulary_cache(hanzi);

    -- Lesson cache
    CREATE TABLE IF NOT EXISTS lesson_cache (
      id TEXT PRIMARY KEY,
      lesson_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      hsk_level INTEGER NOT NULL,
      target_vocabulary TEXT NOT NULL,
      practice_data TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_lesson_hsk ON lesson_cache(hsk_level);
    CREATE INDEX IF NOT EXISTS idx_lesson_num ON lesson_cache(hsk_level, lesson_number);

    -- Download metadata
    CREATE TABLE IF NOT EXISTS download_meta (
      hsk_level INTEGER PRIMARY KEY,
      content_version TEXT NOT NULL,
      schema_version INTEGER NOT NULL,
      downloaded_at INTEGER NOT NULL,
      vocab_count INTEGER NOT NULL,
      lesson_count INTEGER NOT NULL
    );
  `);
}

// ═══════════════════════════════════════════════════════════════════
// Download Storage
// ═══════════════════════════════════════════════════════════════════

/**
 * Store an HSK level download in the cache
 */
export async function storeHskLevel(download: HskLevelDownload): Promise<void> {
  const database = await getDb();

  // Use transaction for atomicity
  await database.withTransactionAsync(async () => {
    // Clear existing data for this level
    await database.runAsync(
      'DELETE FROM vocabulary_cache WHERE hsk_level = ?',
      [download.hskLevel]
    );
    await database.runAsync(
      'DELETE FROM lesson_cache WHERE hsk_level = ?',
      [download.hskLevel]
    );

    // Insert vocabulary
    for (const vocab of download.vocabulary) {
      await database.runAsync(
        `INSERT INTO vocabulary_cache
         (id, hanzi, pinyin, english, category, hsk_level, intro_lesson_index,
          word_audio_key, example_chinese, example_pinyin, example_english, example_audio_key)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          vocab.id,
          vocab.hanzi,
          vocab.pinyin,
          vocab.english,
          vocab.category,
          vocab.hskLevel,
          vocab.introLessonIndex,
          vocab.wordAudioR2Key,
          vocab.exampleChinese,
          vocab.examplePinyin,
          vocab.exampleEnglish,
          vocab.exampleAudioR2Key,
        ]
      );
    }

    // Insert lessons
    for (const lesson of download.lessons) {
      await database.runAsync(
        `INSERT INTO lesson_cache
         (id, lesson_number, title, description, hsk_level, target_vocabulary, practice_data)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          lesson.id,
          lesson.lessonNumber,
          lesson.title,
          lesson.description,
          download.hskLevel,
          JSON.stringify(lesson.targetVocabulary),
          lesson.practiceData ? JSON.stringify(lesson.practiceData) : null,
        ]
      );
    }

    // Update download metadata
    await database.runAsync(
      `INSERT OR REPLACE INTO download_meta
       (hsk_level, content_version, schema_version, downloaded_at, vocab_count, lesson_count)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        download.hskLevel,
        download.contentVersion,
        download.schemaVersion,
        Date.now(),
        download.stats.totalWords,
        download.stats.totalLessons,
      ]
    );
  });
}

// ═══════════════════════════════════════════════════════════════════
// Vocabulary Lookups
// ═══════════════════════════════════════════════════════════════════

type VocabRow = {
  id: string;
  hanzi: string;
  pinyin: string;
  english: string;
  category: string;
  hsk_level: number;
  intro_lesson_index: number;
  word_audio_key: string | null;
  example_chinese: string | null;
  example_pinyin: string | null;
  example_english: string | null;
  example_audio_key: string | null;
};

function rowToCachedVocab(r: VocabRow): CachedVocab {
  return {
    id: r.id,
    hanzi: r.hanzi,
    pinyin: r.pinyin,
    english: r.english,
    category: r.category,
    hskLevel: r.hsk_level,
    introLessonIndex: r.intro_lesson_index,
    wordAudioKey: r.word_audio_key,
    exampleChinese: r.example_chinese,
    examplePinyin: r.example_pinyin,
    exampleEnglish: r.example_english,
    exampleAudioKey: r.example_audio_key,
  };
}

/**
 * Get a single vocabulary item by ID (O(1))
 */
export async function getVocabById(id: string): Promise<CachedVocab | null> {
  const database = await getDb();

  const result = await database.getFirstAsync<VocabRow>(
    `SELECT id, hanzi, pinyin, english, category, hsk_level, intro_lesson_index,
            word_audio_key, example_chinese, example_pinyin, example_english, example_audio_key
     FROM vocabulary_cache WHERE id = ?`,
    [id]
  );

  if (!result) return null;
  return rowToCachedVocab(result);
}

/**
 * Get a single vocabulary item by hanzi
 */
export async function getVocabByHanzi(hanzi: string): Promise<CachedVocab | null> {
  const database = await getDb();

  const result = await database.getFirstAsync<VocabRow>(
    `SELECT id, hanzi, pinyin, english, category, hsk_level, intro_lesson_index,
            word_audio_key, example_chinese, example_pinyin, example_english, example_audio_key
     FROM vocabulary_cache WHERE hanzi = ?`,
    [hanzi]
  );

  if (!result) return null;
  return rowToCachedVocab(result);
}

/**
 * Get multiple vocabulary items by ID (batch lookup)
 */
export async function getVocabByIds(ids: string[]): Promise<CachedVocab[]> {
  if (ids.length === 0) return [];

  const database = await getDb();

  // Build parameterized query for IN clause
  const placeholders = ids.map(() => '?').join(',');
  const results = await database.getAllAsync<VocabRow>(
    `SELECT id, hanzi, pinyin, english, category, hsk_level, intro_lesson_index,
            word_audio_key, example_chinese, example_pinyin, example_english, example_audio_key
     FROM vocabulary_cache WHERE id IN (${placeholders})`,
    ids
  );

  // Maintain original order
  const resultMap = new Map(results.map(r => [r.id, r]));

  return ids
    .map(id => resultMap.get(id))
    .filter((r): r is VocabRow => r !== undefined)
    .map(rowToCachedVocab);
}

/**
 * Get multiple vocabulary items by hanzi (batch lookup)
 */
export async function getVocabByHanzis(hanzis: string[]): Promise<CachedVocab[]> {
  if (hanzis.length === 0) return [];

  const database = await getDb();

  const placeholders = hanzis.map(() => '?').join(',');
  const results = await database.getAllAsync<VocabRow>(
    `SELECT id, hanzi, pinyin, english, category, hsk_level, intro_lesson_index,
            word_audio_key, example_chinese, example_pinyin, example_english, example_audio_key
     FROM vocabulary_cache WHERE hanzi IN (${placeholders})`,
    hanzis
  );

  // Maintain original order
  const resultMap = new Map(results.map(r => [r.hanzi, r]));

  return hanzis
    .map(h => resultMap.get(h))
    .filter((r): r is VocabRow => r !== undefined)
    .map(rowToCachedVocab);
}

/**
 * Get all vocabulary for an HSK level
 */
export async function getVocabByLevel(hskLevel: number): Promise<CachedVocab[]> {
  const database = await getDb();

  const results = await database.getAllAsync<VocabRow>(
    `SELECT id, hanzi, pinyin, english, category, hsk_level, intro_lesson_index,
            word_audio_key, example_chinese, example_pinyin, example_english, example_audio_key
     FROM vocabulary_cache WHERE hsk_level = ? ORDER BY intro_lesson_index`,
    [hskLevel]
  );

  return results.map(rowToCachedVocab);
}

/**
 * Get vocabulary for a specific lesson (by intro lesson index)
 */
export async function getVocabForLesson(hskLevel: number, lessonNumber: number): Promise<CachedVocab[]> {
  const database = await getDb();

  const results = await database.getAllAsync<VocabRow>(
    `SELECT id, hanzi, pinyin, english, category, hsk_level, intro_lesson_index,
            word_audio_key, example_chinese, example_pinyin, example_english, example_audio_key
     FROM vocabulary_cache WHERE hsk_level = ? AND intro_lesson_index = ?`,
    [hskLevel, lessonNumber]
  );

  return results.map(rowToCachedVocab);
}

// ═══════════════════════════════════════════════════════════════════
// Lesson Lookups
// ═══════════════════════════════════════════════════════════════════

type LessonRow = {
  id: string;
  lesson_number: number;
  title: string;
  description: string | null;
  hsk_level: number;
  target_vocabulary: string;
  practice_data: string | null;
};

function rowToCachedLesson(r: LessonRow): CachedLesson {
  return {
    id: r.id,
    lessonNumber: r.lesson_number,
    title: r.title,
    description: r.description,
    hskLevel: r.hsk_level,
    targetVocabulary: JSON.parse(r.target_vocabulary),
    practiceData: r.practice_data ? JSON.parse(r.practice_data) as LessonPracticeData : undefined,
  };
}

/**
 * Get all lessons for an HSK level
 */
export async function getLessonsByLevel(hskLevel: number): Promise<CachedLesson[]> {
  const database = await getDb();

  const results = await database.getAllAsync<LessonRow>(
    `SELECT id, lesson_number, title, description, hsk_level, target_vocabulary, practice_data
     FROM lesson_cache WHERE hsk_level = ? ORDER BY lesson_number`,
    [hskLevel]
  );

  return results.map(rowToCachedLesson);
}

/**
 * Get a single lesson by HSK level and lesson number
 */
export async function getLesson(hskLevel: number, lessonNumber: number): Promise<CachedLesson | null> {
  const database = await getDb();

  const result = await database.getFirstAsync<LessonRow>(
    `SELECT id, lesson_number, title, description, hsk_level, target_vocabulary, practice_data
     FROM lesson_cache WHERE hsk_level = ? AND lesson_number = ?`,
    [hskLevel, lessonNumber]
  );

  if (!result) return null;
  return rowToCachedLesson(result);
}

// ═══════════════════════════════════════════════════════════════════
// Download Metadata
// ═══════════════════════════════════════════════════════════════════

type MetaRow = {
  hsk_level: number;
  content_version: string;
  schema_version: number;
  downloaded_at: number;
  vocab_count: number;
  lesson_count: number;
};

function rowToDownloadMeta(r: MetaRow): DownloadMeta {
  return {
    hskLevel: r.hsk_level,
    contentVersion: r.content_version,
    schemaVersion: r.schema_version,
    downloadedAt: r.downloaded_at,
    vocabCount: r.vocab_count,
    lessonCount: r.lesson_count,
  };
}

/**
 * Get download metadata for an HSK level
 */
export async function getDownloadMeta(hskLevel: number): Promise<DownloadMeta | null> {
  const database = await getDb();

  const result = await database.getFirstAsync<MetaRow>(
    'SELECT * FROM download_meta WHERE hsk_level = ?',
    [hskLevel]
  );

  if (!result) return null;
  return rowToDownloadMeta(result);
}

/**
 * Get all downloaded HSK levels
 */
export async function getDownloadedLevels(): Promise<DownloadMeta[]> {
  const database = await getDb();

  const results = await database.getAllAsync<MetaRow>(
    'SELECT * FROM download_meta ORDER BY hsk_level'
  );

  return results.map(rowToDownloadMeta);
}

/**
 * Check if an HSK level is downloaded
 */
export async function isLevelDownloaded(hskLevel: number): Promise<boolean> {
  const meta = await getDownloadMeta(hskLevel);
  return meta !== null;
}

// ═══════════════════════════════════════════════════════════════════
// Cache Management
// ═══════════════════════════════════════════════════════════════════

/**
 * Clear cache for a specific HSK level
 */
export async function clearLevel(hskLevel: number): Promise<void> {
  const database = await getDb();

  await database.withTransactionAsync(async () => {
    await database.runAsync('DELETE FROM vocabulary_cache WHERE hsk_level = ?', [hskLevel]);
    await database.runAsync('DELETE FROM lesson_cache WHERE hsk_level = ?', [hskLevel]);
    await database.runAsync('DELETE FROM download_meta WHERE hsk_level = ?', [hskLevel]);
  });
}

/**
 * Clear all cached content
 */
export async function clearAll(): Promise<void> {
  const database = await getDb();

  await database.withTransactionAsync(async () => {
    await database.runAsync('DELETE FROM vocabulary_cache');
    await database.runAsync('DELETE FROM lesson_cache');
    await database.runAsync('DELETE FROM download_meta');
  });
}

/**
 * Get total cache size (approximate)
 */
export async function getCacheStats(): Promise<{
  vocabCount: number;
  lessonCount: number;
  levelsDownloaded: number;
}> {
  const database = await getDb();

  const vocabCount = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM vocabulary_cache'
  );
  const lessonCount = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM lesson_cache'
  );
  const levelCount = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM download_meta'
  );

  return {
    vocabCount: vocabCount?.count ?? 0,
    lessonCount: lessonCount?.count ?? 0,
    levelsDownloaded: levelCount?.count ?? 0,
  };
}

/**
 * Reset database connection (for testing only)
 * Forces re-initialization on next access
 */
export function resetDbConnection(): void {
  db = null;
}

