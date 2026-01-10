/**
 * Content Compiler
 *
 * Main orchestration for compiling lesson content.
 * Enriches blocks with vocabulary data and preloads audio.
 */

import { AudioService } from '../audio';
import { buildVocabLookup, enrichBlocks } from './enricher';
import { collectAudioUrls } from './audio-collector';
import type {
  CompileInput,
  CompileOptions,
  CompiledContent,
  CompilePhase,
} from './types';

/**
 * Compile content (lessons, stories, AI responses) for instant playback
 *
 * Steps:
 * 1. Build vocabulary lookup map
 * 2. Enrich all blocks with vocab data
 * 3. Collect audio URLs from enriched blocks
 * 4. Preload all audio into cache
 */
export async function compileContent(
  input: CompileInput,
  options?: CompileOptions
): Promise<CompiledContent> {
  const startTime = Date.now();
  const {
    blocks,
    vocabulary,
    audioBaseUrl,
    lessonId = 'unknown',
    lessonTitle = 'Lesson',
    lessonSubtitle,
  } = input;

  const {
    skipAudioPreload = false,
    audioTimeoutMs = 5000,
    audioBatchSize = 5,
    onProgress,
  } = options || {};

  // Phase 1: Build vocab lookup and enrich blocks
  onProgress?.('enriching', 10);
  
  const vocabMap = buildVocabLookup(vocabulary);
  const enrichedBlocks = enrichBlocks(blocks, vocabMap, audioBaseUrl);
  
  onProgress?.('enriching', 30);

  // Phase 2: Collect audio URLs
  onProgress?.('collecting_audio', 40);
  
  const audioUrls = collectAudioUrls(enrichedBlocks);
  
  if (__DEV__) {
    console.log(`[Compiler] Found ${audioUrls.length} audio URLs to preload`);
  }

  // Phase 3: Preload audio (unless skipped)
  let audioStats = {
    totalUrls: audioUrls.length,
    preloaded: 0,
    failed: 0,
    failedUrls: [] as string[],
  };

  if (!skipAudioPreload && audioUrls.length > 0) {
    onProgress?.('preloading_audio', 50);

    const preloadResult = await AudioService.preloadMany(audioUrls, {
      batchSize: audioBatchSize,
      timeoutMs: audioTimeoutMs,
      onProgress: (loaded, total) => {
        // Map preload progress to 50-95% range
        const progress = 50 + Math.floor((loaded / total) * 45);
        onProgress?.('preloading_audio', progress);
      },
    });

    audioStats = {
      totalUrls: audioUrls.length,
      preloaded: preloadResult.successful,
      failed: preloadResult.failed,
      failedUrls: preloadResult.failedUrls,
    };

    if (__DEV__ && preloadResult.failed > 0) {
      console.warn('[Compiler] Some audio failed to preload:', preloadResult.failedUrls);
    }
  }

  // Complete
  onProgress?.('complete', 100);

  const compileTimeMs = Date.now() - startTime;

  if (__DEV__) {
    console.log(`[Compiler] Compiled in ${compileTimeMs}ms`, {
      blocks: enrichedBlocks.length,
      audioPreloaded: audioStats.preloaded,
      audioFailed: audioStats.failed,
    });
  }

  return {
    id: lessonId,
    title: lessonTitle,
    subtitle: lessonSubtitle,
    blocks: enrichedBlocks,
    audioStats,
    compileTimeMs,
  };
}

/**
 * Compile a lesson from curriculum data
 * Convenience wrapper that extracts lesson from curriculum
 */
export async function compileLessonFromCurriculum(
  lessonId: string,
  curriculum: {
    units: { lessons: { id: string; title: string; subtitle?: string; blocks: unknown[] }[] }[];
    ungroupedLessons: { id: string; title: string; subtitle?: string; blocks: unknown[] }[];
    vocabulary: unknown[];
  },
  audioBaseUrl?: string,
  options?: CompileOptions
): Promise<CompiledContent | null> {
  // Find lesson in units
  for (const unit of curriculum.units) {
    const lesson = unit.lessons.find(l => l.id === lessonId);
    if (lesson) {
      return compileContent(
        {
          blocks: lesson.blocks as CompileInput['blocks'],
          vocabulary: curriculum.vocabulary as CompileInput['vocabulary'],
          audioBaseUrl,
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          lessonSubtitle: lesson.subtitle,
        },
        options
      );
    }
  }

  // Check ungrouped lessons
  const ungrouped = curriculum.ungroupedLessons.find(l => l.id === lessonId);
  if (ungrouped) {
    return compileContent(
      {
        blocks: ungrouped.blocks as CompileInput['blocks'],
        vocabulary: curriculum.vocabulary as CompileInput['vocabulary'],
        audioBaseUrl,
        lessonId: ungrouped.id,
        lessonTitle: ungrouped.title,
        lessonSubtitle: ungrouped.subtitle,
      },
      options
    );
  }

  return null;
}

