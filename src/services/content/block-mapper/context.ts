/**
 * Block Mapper Context
 *
 * Manages context for block mapping including vocabulary enrichment
 * and audio URL resolution.
 */

import type { R2Vocab } from '../types';

const API_BASE = 'https://hanzimaster-backend-v2.isak-parild.workers.dev';

/** Context needed for audio URL resolution and vocab enrichment */
export interface BlockMapperContext {
  hskLevel: number;
  version: string;
  vocabByHanzi: Map<string, R2Vocab>;
}

/** Current mapping context */
let currentContext: BlockMapperContext | null = null;

/** Set context for block mapping */
export function setBlockMapperContext(ctx: BlockMapperContext): void {
  currentContext = ctx;
}

/** Clear context when done */
export function clearBlockMapperContext(): void {
  currentContext = null;
}

/** Get current context */
export function getContext(): BlockMapperContext | null {
  return currentContext;
}

/** Resolve a relative audio path to a full URL */
export function resolveAudioUrl(audioFile: string | null | undefined): string | undefined {
  if (!audioFile || !currentContext) return undefined;

  if (audioFile.startsWith('http://') || audioFile.startsWith('https://')) {
    return audioFile;
  }

  const cleanVersion = currentContext.version.replace(/^v/, '');
  const baseUrl = `${API_BASE}/v1/releases/${currentContext.hskLevel}/${cleanVersion}`;
  const encodedPath = audioFile.split('/').map(segment => encodeURIComponent(segment)).join('/');
  return `${baseUrl}/${encodedPath}`;
}

/** Look up vocab by hanzi and get its audio URL */
export function getVocabAudioUrl(hanzi: string): string | undefined {
  if (!currentContext) return undefined;
  const vocab = currentContext.vocabByHanzi.get(hanzi);
  if (!vocab?.audioFile) return undefined;
  return resolveAudioUrl(vocab.audioFile);
}

/** Look up vocab by hanzi and get its pinyin */
export function getVocabPinyin(hanzi: string): string | undefined {
  if (!currentContext) return undefined;
  const vocab = currentContext.vocabByHanzi.get(hanzi);
  return vocab?.pinyin;
}

/** Look up vocab and get full enriched data */
export function getVocabEnriched(hanzi: string): {
  pinyin?: string;
  translation?: string;
  audioUrl?: string;
} {
  if (!currentContext) return {};
  const vocab = currentContext.vocabByHanzi.get(hanzi);
  if (!vocab) return {};
  return {
    pinyin: vocab.pinyin,
    translation: vocab.english,
    audioUrl: vocab.audioFile ? resolveAudioUrl(vocab.audioFile) : undefined,
  };
}

