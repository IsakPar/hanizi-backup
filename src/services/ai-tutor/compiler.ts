/**
 * AI Tutor Compiler
 *
 * Orchestrates the full compilation pipeline:
 * 1. Fetch lesson (starter or AI-generated)
 * 2. Transform to LessonBlock format
 * 3. Enrich with vocabulary data
 * 4. Preload word audio
 * 5. Return ready-to-play compiled lesson
 */

import { transformTutorLesson, extractAllWords } from './transformer';
import { generateLesson, getStarterLesson, withRetry, AITutorAPIError } from './api';
import { compileContent } from '../content-compiler/compiler';
import { getVocabByIds } from '../content/cache';
import type {
  TutorLesson,
  CompiledAITutorLesson,
  AITutorLessonSource,
  AITutorMetrics,
  STARTERS_REQUIRED,
} from './types';
import type { LessonBlock } from '../../types/lesson';
import type { R2Vocab } from '../content/types';

// ═══════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════

const AUDIO_BASE_URL = __DEV__
  ? 'http://localhost:8787/audio'
  : 'https://hanzimaster-backend-v2.isak-parild.workers.dev/audio';

// ═══════════════════════════════════════════════════════════════════════════
// MAIN COMPILE FUNCTION
// ═══════════════════════════════════════════════════════════════════════════

export interface CompileAITutorLessonOptions {
  /** User's current HSK level */
  hskLevel: number;
  /** Words to focus on (from Smart Layer) */
  focusWords: string[];
  /** User's position in curriculum */
  userLessonPosition: number;
  /** AI Tutor metrics for determining starter vs AI */
  metrics: AITutorMetrics;
  /** Progress callback */
  onProgress?: (phase: CompilePhase, progress: number) => void;
}

export type CompilePhase =
  | 'determining_source'
  | 'fetching_lesson'
  | 'transforming'
  | 'enriching'
  | 'preloading_audio'
  | 'complete'
  | 'error';

export interface CompileResult {
  success: boolean;
  lesson?: CompiledAITutorLesson;
  error?: string;
  source: AITutorLessonSource;
}

/**
 * Compile an AI Tutor lesson, handling the full pipeline
 */
export async function compileAITutorLesson(
  options: CompileAITutorLessonOptions
): Promise<CompileResult> {
  const startTime = Date.now();
  const { hskLevel, focusWords, userLessonPosition, metrics, onProgress } = options;

  try {
    // ─────────────────────────────────────────────────────────────────────────
    // 1. Determine source: starter or AI-generated
    // ─────────────────────────────────────────────────────────────────────────
    onProgress?.('determining_source', 5);

    const useStarter = metrics.starterLessonsCompleted < 5;
    const source: AITutorLessonSource = useStarter ? 'starter' : 'ai_generated';

    if (__DEV__) {
      console.log(`[AITutor Compiler] Source: ${source}`, {
        startersCompleted: metrics.starterLessonsCompleted,
        useStarter,
      });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 2. Fetch the lesson
    // ─────────────────────────────────────────────────────────────────────────
    onProgress?.('fetching_lesson', 10);

    let tutorLesson: TutorLesson;
    let starterIndex: number | undefined;
    let starterTotal: number | undefined;

    if (useStarter) {
      // Get a starter lesson
      const starterResult = await withRetry(
        () => getStarterLesson(hskLevel, metrics.starterLessonsSeen),
        { maxRetries: 2 }
      );

      if (!starterResult.lesson) {
        throw new Error('No starter lesson available');
      }

      tutorLesson = starterResult.lesson;
      starterIndex = starterResult.starterIndex;
      starterTotal = starterResult.totalStarters;
    } else {
      // Generate AI lesson
      tutorLesson = await withRetry(
        () =>
          generateLesson({
            focusWords,
            userLessonPosition,
            hskLevel,
          }),
        { maxRetries: 2 }
      );
    }

    onProgress?.('fetching_lesson', 30);

    // ─────────────────────────────────────────────────────────────────────────
    // 3. Transform to LessonBlock format
    // ─────────────────────────────────────────────────────────────────────────
    onProgress?.('transforming', 35);

    const blocks = transformTutorLesson(tutorLesson);

    onProgress?.('transforming', 45);

    // ─────────────────────────────────────────────────────────────────────────
    // 4. Get vocabulary for enrichment
    // ─────────────────────────────────────────────────────────────────────────
    onProgress?.('enriching', 50);

    const wordsNeeded = extractAllWords(tutorLesson);
    let vocabulary: R2Vocab[] = [];

    try {
      // Try to get vocab from cache
      vocabulary = await getVocabByIds(wordsNeeded);
    } catch (err) {
      if (__DEV__) {
        console.warn('[AITutor Compiler] Could not fetch vocabulary:', err);
      }
      // Continue without vocab enrichment - tap-to-hear won't work perfectly
    }

    onProgress?.('enriching', 60);

    // ─────────────────────────────────────────────────────────────────────────
    // 5. Compile with content compiler (enriches + preloads audio)
    // ─────────────────────────────────────────────────────────────────────────
    onProgress?.('preloading_audio', 65);

    const compiled = await compileContent(
      {
        blocks: blocks as any, // Type cast needed due to R2Block vs LessonBlock
        vocabulary,
        audioBaseUrl: AUDIO_BASE_URL,
        lessonId: tutorLesson.id,
        lessonTitle: generateLessonTitle(tutorLesson, source, starterIndex),
        lessonSubtitle: generateLessonSubtitle(tutorLesson, source, starterIndex, starterTotal),
      },
      {
        skipAudioPreload: false,
        audioTimeoutMs: 5000,
        audioBatchSize: 5,
        onProgress: (phase, progress) => {
          // Map compiler progress (50-95) to our 65-95 range
          if (phase === 'preloading_audio') {
            const mappedProgress = 65 + (progress / 100) * 30;
            onProgress?.('preloading_audio', mappedProgress);
          }
        },
      }
    );

    onProgress?.('complete', 100);

    // ─────────────────────────────────────────────────────────────────────────
    // 6. Build final result
    // ─────────────────────────────────────────────────────────────────────────
    const compileTimeMs = Date.now() - startTime;

    const result: CompiledAITutorLesson = {
      id: tutorLesson.id,
      title: compiled.title,
      subtitle: compiled.subtitle,
      blocks: compiled.blocks,
      meta: {
        source,
        starterIndex,
        starterTotal,
        focusWords: tutorLesson.input.focusWords,
        generatedAt: new Date(),
        estimatedDurationMinutes: estimateDuration(compiled.blocks),
      },
      audioStats: compiled.audioStats,
      compileTimeMs,
    };

    if (__DEV__) {
      console.log('[AITutor Compiler] Complete', {
        lessonId: result.id,
        blocks: result.blocks.length,
        audioPreloaded: result.audioStats.preloaded,
        compileTimeMs,
      });
    }

    return {
      success: true,
      lesson: result,
      source,
    };
  } catch (error) {
    onProgress?.('error', 0);

    const errorMessage =
      error instanceof AITutorAPIError
        ? error.message
        : error instanceof Error
        ? error.message
        : 'Unknown error occurred';

    if (__DEV__) {
      console.error('[AITutor Compiler] Error:', error);
    }

    return {
      success: false,
      error: errorMessage,
      source: options.metrics.starterLessonsCompleted < 5 ? 'starter' : 'ai_generated',
    };
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════

function generateLessonTitle(
  lesson: TutorLesson,
  source: AITutorLessonSource,
  starterIndex?: number
): string {
  if (source === 'starter' && starterIndex !== undefined) {
    return `Starter Lesson ${starterIndex}`;
  }
  return 'AI Lesson';
}

function generateLessonSubtitle(
  lesson: TutorLesson,
  source: AITutorLessonSource,
  starterIndex?: number,
  starterTotal?: number
): string {
  if (source === 'starter' && starterIndex !== undefined && starterTotal !== undefined) {
    return `${starterIndex}/${starterTotal} • Real AI unlocks after ${starterTotal}!`;
  }

  const focusPreview = lesson.input.focusWords.slice(0, 3).join('、');
  return `Focus: ${focusPreview}`;
}

function estimateDuration(blocks: LessonBlock[]): number {
  // Rough estimate: 30 seconds per block on average
  const blockTime = blocks.length * 0.5;
  // Add reading time for reading blocks
  const readingBlocks = blocks.filter(b => b.type === 'reading');
  const readingTime = readingBlocks.length * 2;

  return Math.ceil(blockTime + readingTime);
}

// ═══════════════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════════════

export { transformTutorLesson, extractAllWords } from './transformer';
