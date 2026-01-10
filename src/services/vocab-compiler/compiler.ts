/**
 * Vocab Compiler
 *
 * Compiles vocabulary practice sessions with audio preloading.
 */

import { AudioService } from '../audio';
import type {
  VocabCompileInput,
  VocabCompileOptions,
  CompiledVocabSession,
} from './types';
import type { PracticeWord } from '../../types/practice';

// API configuration for building audio URLs
const API_BASE = 'https://hanzimaster-backend-v2.isak-parild.workers.dev';

/**
 * Build audio URL for a vocabulary item
 */
function buildVocabAudioUrl(hanzi: string, hskLevel: number, version: string): string {
  const cleanVersion = version.replace(/^v/, '');
  return `${API_BASE}/v1/releases/${hskLevel}/${cleanVersion}/audio/vocab/${encodeURIComponent(hanzi)}.mp3`;
}

/**
 * Collect all audio URLs from practice words
 */
function collectAudioUrls(words: PracticeWord[], hskLevel: number, version: string): string[] {
  const urls: string[] = [];

  for (const word of words) {
    // If word has explicit audioUrl, use it
    if (word.audioUrl) {
      // Resolve if relative
      if (word.audioUrl.startsWith('http')) {
        urls.push(word.audioUrl);
      } else {
        const cleanVersion = version.replace(/^v/, '');
        urls.push(`${API_BASE}/v1/releases/${hskLevel}/${cleanVersion}/${word.audioUrl}`);
      }
    } else {
      // Build from hanzi
      urls.push(buildVocabAudioUrl(word.hanzi, hskLevel, version));
    }

    // Also collect sentence audio if available
    if (word.sentenceAudioUrl) {
      if (word.sentenceAudioUrl.startsWith('http')) {
        urls.push(word.sentenceAudioUrl);
      } else {
        const cleanVersion = version.replace(/^v/, '');
        urls.push(`${API_BASE}/v1/releases/${hskLevel}/${cleanVersion}/${word.sentenceAudioUrl}`);
      }
    }
  }

  // Return unique URLs
  return [...new Set(urls)].filter(url => url && url.length > 0);
}

/**
 * Compile a vocabulary practice session
 * Preloads all audio for instant playback during practice
 */
export async function compileVocabSession(
  input: VocabCompileInput,
  options?: VocabCompileOptions
): Promise<CompiledVocabSession> {
  const startTime = Date.now();
  const { words, hskLevel, version = '0.6.2' } = input;

  const {
    skipAudioPreload = false,
    audioTimeoutMs = 5000,
    audioBatchSize = 5,
    onProgress,
  } = options || {};

  // Collect all audio URLs
  const audioUrls = collectAudioUrls(words, hskLevel, version);

  if (__DEV__) {
    console.log(`[VocabCompiler] Found ${audioUrls.length} audio URLs for ${words.length} words`);
  }

  // Preload audio
  let audioStats = {
    totalUrls: audioUrls.length,
    preloaded: 0,
    failed: 0,
    failedUrls: [] as string[],
  };

  if (!skipAudioPreload && audioUrls.length > 0) {
    const preloadResult = await AudioService.preloadMany(audioUrls, {
      batchSize: audioBatchSize,
      timeoutMs: audioTimeoutMs,
      onProgress,
    });

    audioStats = {
      totalUrls: audioUrls.length,
      preloaded: preloadResult.successful,
      failed: preloadResult.failed,
      failedUrls: preloadResult.failedUrls,
    };

    if (__DEV__ && preloadResult.failed > 0) {
      console.warn('[VocabCompiler] Some audio failed to preload:', preloadResult.failedUrls);
    }
  }

  const compileTimeMs = Date.now() - startTime;

  if (__DEV__) {
    console.log(`[VocabCompiler] Compiled in ${compileTimeMs}ms`, {
      words: words.length,
      audioPreloaded: audioStats.preloaded,
      audioFailed: audioStats.failed,
    });
  }

  return {
    words,
    audioStats,
    compileTimeMs,
  };
}

