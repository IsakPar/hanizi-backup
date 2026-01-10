/**
 * R2 Content Types
 *
 * Types for curriculum data fetched from R2 storage and cached locally.
 */

// ═══════════════════════════════════════════════════════════════════
// R2 CURRICULUM TYPES (from Release Manager bundles)
// ═══════════════════════════════════════════════════════════════════

// Release info from the API
export interface R2ReleaseInfo {
  available: boolean;
  version: string;
  hskLevel: number;
  createdAt: string;
  lessonCount: number;
  vocabCount: number;
}

// Full curriculum bundle
export interface R2Curriculum {
  version: string;
  hskLevel: number;
  createdAt: string;
  units: R2Unit[];
  ungroupedLessons: R2Lesson[];
  vocabulary: R2Vocab[];
  stats?: {
    unitCount: number;
    lessonCount: number;
    vocabCount: number;
    audioFileCount: number;
    totalAudioSize: number;
  };
}

// Unit containing lessons
export interface R2Unit {
  id: string;
  unitNumber: number;
  title: string;
  description?: string;
  gradientStart?: string;
  gradientEnd?: string;
  accentColor?: string;
  lessons: R2Lesson[];
}

// Lesson with blocks
export interface R2Lesson {
  id: string;
  lessonNumber: number;
  title: string;
  subtitle?: string;
  type: 'lesson' | 'speaking' | 'mini_test' | 'hsk_test';
  difficulty: string;
  estimatedMinutes: number;
  description?: string;
  grammarPoints?: string[];
  tags?: string[];
  targetVocabulary: string[];
  /**
   * Related vocabulary for "lesson module" practice.
   * Backend-curated words from same semantic categories.
   * e.g., If lesson teaches "两杯啤酒", related might include "三", "四", "牛奶", "咖啡"
   */
  relatedVocabulary?: string[];
  blocks: R2Block[];
}

// Raw block from R2
export interface R2Block {
  type: string;
  order: number;
  content: Record<string, unknown>;
}

// Vocabulary item from R2
export interface R2Vocab {
  id: string;
  hanzi: string;
  pinyin: string;
  english: string;
  audioFile?: string;
  exampleChinese?: string;
  examplePinyin?: string;
  exampleEnglish?: string;
  // Additional fields from portal
  category?: string;      // e.g., "verbs", "food", "colors", "proper_noun"
  hskLevel?: number;      // 1-6
  tags?: string[];        // Additional metadata tags
}

// ═══════════════════════════════════════════════════════════════════
// DOWNLOAD TYPES (for HSK level downloads)
// ═══════════════════════════════════════════════════════════════════

/** Vocabulary entry from a download package */
export interface VocabDownload {
  id: string;
  hanzi: string;
  pinyin: string;
  english: string;
  category: string;
  hskLevel: number;
  introLessonIndex: number;
  wordAudioR2Key: string | null;
  exampleChinese: string | null;
  examplePinyin: string | null;
  exampleEnglish: string | null;
  exampleAudioR2Key: string | null;
}

/** Slot with alternatives for practice variation */
export interface SlotDownload {
  wordId: string;
  hanzi: string;
  position: number;
  isFocus: boolean;
  alternatives: string[];  // Word IDs of approved alternatives
}

/** Practice data for immersive lesson practice */
export interface LessonPracticeData {
  slots: SlotDownload[];
  connectedWords: string[];  // Word IDs of approved connected words
}

/** Lesson entry from a download package */
export interface LessonDownload {
  id: string;
  lessonNumber: number;
  title: string;
  description: string | null;
  targetVocabulary: string[];
  practiceData?: LessonPracticeData;
}

/** Complete HSK level download package */
export interface HskLevelDownload {
  hskLevel: number;
  contentVersion: string;
  schemaVersion: number;
  downloadedAt: string;
  vocabulary: VocabDownload[];
  lessons: LessonDownload[];
  stats: {
    totalWords: number;
    totalLessons: number;
  };
}

/** Version check response */
export interface HskLevelVersion {
  hskLevel: number;
  contentVersion: string;
  vocabCount: number;
  lessonCount: number;
}

// ═══════════════════════════════════════════════════════════════════
// CACHED TYPES (for SQLite cache)
// ═══════════════════════════════════════════════════════════════════

/** Download metadata stored locally */
export interface DownloadMeta {
  hskLevel: number;
  contentVersion: string;
  schemaVersion: number;
  downloadedAt: number;
  vocabCount: number;
  lessonCount: number;
}

/** Cached vocabulary entry (for practice) */
export interface CachedVocab {
  id: string;
  hanzi: string;
  pinyin: string;
  english: string;
  category: string;
  hskLevel: number;
  introLessonIndex: number;
  // Audio and example sentence data
  wordAudioKey: string | null;
  exampleChinese: string | null;
  examplePinyin: string | null;
  exampleEnglish: string | null;
  exampleAudioKey: string | null;
}

/** Cached lesson entry */
export interface CachedLesson {
  id: string;
  lessonNumber: number;
  title: string;
  description: string | null;
  hskLevel: number;
  targetVocabulary: string[];
  practiceData?: LessonPracticeData;
}
