/**
 * Stories Service Types
 */

// ============================================================================
// CATALOG TYPES (Lightweight for browsing)
// ============================================================================

export interface StoryCatalogItem {
  id: string;
  title: string;
  subtitle?: string;
  author?: string;
  topic?: string;
  hskLevel: number;
  difficulty: 'easy' | 'medium' | 'hard';
  estimatedMinutes: number;
  accessTier: 'free' | 'premium';
  hasCoverImage: boolean;
}

export interface ShowcaseSection {
  id: string;
  title: string;
  subtitle?: string;
  icon?: string;
  type: 'new_releases' | 'popular' | 'series' | 'by_hsk' | 'curated';
  stories: StoryCatalogItem[];
  count: number;
}

export interface ShowcaseResponse {
  sections: ShowcaseSection[];
  hskFilter: number | null;
  totalSections: number;
}

// ============================================================================
// DOWNLOAD BUNDLE TYPES (Full content for offline)
// ============================================================================

export interface StorySentence {
  id: string;
  orderIndex: number;
  chinese: string;
  pinyin: string;
  english: string;
  audioUrl: string | null;
}

export interface StoryVocabItem {
  vocabId: string;
  hanzi: string;
  pinyin: string;
  english: string;
  contextSentence?: string;
}

export interface StoryQuestion {
  id: string;
  orderIndex: number;
  question: string;
  questionEnglish?: string;
  questionType: 'multiple_choice' | 'true_false';
  options: string[];
  correctAnswer: string;
  explanation?: string;
}

export interface StoryBundle {
  id: string;
  title: string;
  subtitle?: string;
  author?: string;
  description?: string;
  topic?: string;
  hskLevel: number;
  difficulty: 'easy' | 'medium' | 'hard';
  estimatedMinutes: number;
  accessTier: 'free' | 'premium';
  sentences: StorySentence[];
  vocabulary: StoryVocabItem[];
  practiceBlocks: any[]; // Already in LessonBlock format from backend
  questions: StoryQuestion[];
  downloadedAt: string;
  bundleVersion: number;
}

// ============================================================================
// STORAGE TYPES (Local persistence)
// ============================================================================

export interface StoredStory {
  id: string;
  bundle: StoryBundle;
  downloadedAt: number;
  lastValidatedAt: number;
  expiresAt: number;
  audioFiles: string[];
  totalAudioBytes: number;
}

export interface StoryCatalogCache {
  sections: ShowcaseSection[];
  cachedAt: number;
  hskLevel: number | null;
}

// ============================================================================
// API RESPONSE TYPES
// ============================================================================

export interface ValidateResponse {
  valid: boolean;
  reason?: 'not_found' | 'unpublished' | 'error';
  storyId?: string;
  bundleVersion?: number;
  validatedAt?: string;
}

export interface DownloadResponse {
  story: StoryBundle;
}

// ============================================================================
// CONSTANTS
// ============================================================================

export const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
export const CATALOG_CACHE_DURATION_MS = 60 * 60 * 1000; // 1 hour
