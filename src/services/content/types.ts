/**
 * R2 Content Types
 *
 * Types for curriculum data fetched from R2 storage.
 */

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
}

// Unit containing lessons
export interface R2Unit {
  id: string;
  unitNumber: number;
  title: string;
  description?: string;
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
  grammarPoints?: string[];
  tags?: string[];
  targetVocabulary: string[];
  blocks: R2Block[];
}

// Raw block from R2
export interface R2Block {
  type: string;
  order: number;
  content: Record<string, unknown>;
}

// Vocabulary item
export interface R2Vocab {
  id: string;
  hanzi: string;
  pinyin: string;
  english: string;
  audioFile?: string;
  exampleChinese?: string;
  examplePinyin?: string;
  exampleEnglish?: string;
}
