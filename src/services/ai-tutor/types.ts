/**
 * AI Tutor Types
 *
 * Types for AI-generated lessons, matching backend TutorLesson format.
 */

// ═══════════════════════════════════════════════════════════════════════════
// BACKEND RESPONSE TYPES (from ai-tutor-generator.ts)
// ═══════════════════════════════════════════════════════════════════════════

export interface TutorLessonInput {
  focusWords: string[];
  userLessonPosition: number;
  hskLevel: number;
  userId?: string;
}

export interface ReadingSentence {
  id: string;
  chinese: string;
  pinyin: string;
  english: string;
}

export interface ReadingContent {
  id: string;
  chinese: string;
  pinyin: string;
  english: string;
  sentences: ReadingSentence[];
}

export interface ExerciseOption {
  id: string;
  chinese: string;
  pinyin: string;
  english?: string;
}

export interface MultipleChoiceExercise {
  id: string;
  type: 'multiple_choice';
  question: { chinese: string; pinyin: string; english: string };
  options: ExerciseOption[];
  correctOptionId: string;
}

export interface DragSentenceExercise {
  id: string;
  type: 'drag_sentence';
  targetSentence: { id: string; chinese: string; pinyin: string; english: string };
  shuffledWords: { id: string; chinese: string; pinyin: string; correctPosition: number }[];
}

export interface SpotErrorExercise {
  id: string;
  type: 'spot_error';
  sentence: { id: string; chinese: string; pinyin: string; english: string };
  errorWordId: string;
  correction: { wrong: string; correct: string; explanation: string };
  words: { id: string; chinese: string; isError: boolean }[];
}

export interface BuildSentenceExercise {
  id: string;
  type: 'build_sentence';
  prompt: { english: string; hint?: string };
  expectedAnswer: { id: string; chinese: string; pinyin: string };
  acceptableVariations: string[];
  availableWords: { id: string; chinese: string; pinyin: string }[];
}

export interface ReadCompExercise {
  id: string;
  type: 'read_comp';
  passage: { id: string; chinese: string; pinyin: string; english: string };
  question: { id: string; chinese: string; pinyin: string; english: string };
  options: ExerciseOption[];
  correctOptionId: string;
}

export type TutorExercise =
  | MultipleChoiceExercise
  | DragSentenceExercise
  | SpotErrorExercise
  | BuildSentenceExercise
  | ReadCompExercise;

export interface GenerationMetadata {
  generatedAt: string;
  totalCost: number;
  attempts: {
    reading: number;
    practice: number;
    grammarCheck: number;
  };
  model: string;
  fallbackUsed: boolean;
  warnings: string[];
  durationMs: number;
  qualityMetrics?: {
    preFilterScore: number;
    preFilterPassed: boolean;
    grammarPassRate: number;
    readingValidOnAttempt: number;
    practiceValidOnAttempt: number;
  };
}

export interface TutorLesson {
  id: string;
  version: number;
  input: TutorLessonInput;
  reading: ReadingContent;
  exercises: TutorExercise[];
  metadata: GenerationMetadata;
}

// ═══════════════════════════════════════════════════════════════════════════
// STARTER LESSON TYPES
// ═══════════════════════════════════════════════════════════════════════════

export interface StarterLessonManifest {
  hsk1: StarterLessonInfo[];
  hsk2: StarterLessonInfo[];
  hsk3: StarterLessonInfo[];
  hsk4: StarterLessonInfo[];
  hsk5: StarterLessonInfo[];
  hsk6: StarterLessonInfo[];
}

export interface StarterLessonInfo {
  id: string;
  title: string;
  description: string;
  focusWords: string[];
}

// ═══════════════════════════════════════════════════════════════════════════
// MOBILE-SPECIFIC TYPES
// ═══════════════════════════════════════════════════════════════════════════

export type AITutorLessonSource = 'starter' | 'ai_generated';

export interface AITutorLessonMeta {
  source: AITutorLessonSource;
  starterIndex?: number; // 1-5 for starters
  starterTotal?: number; // Total starters needed
  focusWords: string[];
  generatedAt: Date;
  estimatedDurationMinutes: number;
}

export interface CompiledAITutorLesson {
  id: string;
  title: string;
  subtitle?: string;
  blocks: import('../../types/lesson').LessonBlock[];
  meta: AITutorLessonMeta;
  audioStats: {
    totalUrls: number;
    preloaded: number;
    failed: number;
  };
  compileTimeMs: number;
}

// ═══════════════════════════════════════════════════════════════════════════
// API RESPONSE TYPES
// ═══════════════════════════════════════════════════════════════════════════

export interface GenerateLessonRequest {
  focusWords: string[];
  userLessonPosition: number;
  hskLevel: number;
}

export interface GenerateLessonResponse {
  success: boolean;
  lesson?: TutorLesson;
  error?: string;
  message?: string;
}

export interface StarterLessonResponse {
  success: boolean;
  lesson?: TutorLesson;
  starterIndex: number;
  totalStarters: number;
  error?: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// SMART LAYER TRACKING
// ═══════════════════════════════════════════════════════════════════════════

export interface AITutorMetrics {
  // Progress tracking
  starterLessonsCompleted: number;
  starterLessonsSeen: string[];
  aiLessonsCompleted: number;
  totalLessonsCompleted: number;

  // Performance
  overallAccuracy: number;
  wordsExposedInAI: string[];

  // Engagement
  lastLessonAt: string | null;
  totalTimeSpentMs: number;

  // Unlock status
  isAIUnlocked: boolean; // true when starterLessonsCompleted >= 5
}

export const DEFAULT_AI_TUTOR_METRICS: AITutorMetrics = {
  starterLessonsCompleted: 0,
  starterLessonsSeen: [],
  aiLessonsCompleted: 0,
  totalLessonsCompleted: 0,
  overallAccuracy: 0,
  wordsExposedInAI: [],
  lastLessonAt: null,
  totalTimeSpentMs: 0,
  isAIUnlocked: false,
};

export const STARTERS_REQUIRED = 5;
