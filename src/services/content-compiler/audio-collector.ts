/**
 * Audio Collector
 *
 * Extracts all audio URLs from enriched blocks for preloading.
 */

import type { LessonBlock } from '../../types/lesson';

/**
 * Extract all unique audio URLs from a block
 */
function collectFromBlock(block: LessonBlock): string[] {
  const urls: string[] = [];

  switch (block.type) {
    case 'vocabulary':
      block.items.forEach(item => {
        if (item.audioUrl) urls.push(item.audioUrl);
      });
      break;

    case 'pattern':
      block.content.examples.forEach(ex => {
        if (ex.audioUrl) urls.push(ex.audioUrl);
      });
      break;

    case 'quiz':
      if (block.audioUrl) urls.push(block.audioUrl);
      break;

    case 'drag_sentence':
      if (block.audioUrl) urls.push(block.audioUrl);
      // segmentsEnriched only has hanzi/pinyin, no audio
      break;

    case 'intruder':
      if (block.audioUrl) urls.push(block.audioUrl);
      break;

    case 'build_sentence':
      if (block.audioUrl) urls.push(block.audioUrl);
      // optionsEnriched only has hanzi/pinyin, no audio
      break;

    case 'dialogue':
      if (block.audioUrl) urls.push(block.audioUrl);
      block.exchanges.forEach(ex => {
        if (ex.audioUrl) urls.push(ex.audioUrl);
      });
      break;

    case 'reading':
      if (block.audioUrl) urls.push(block.audioUrl);
      block.segmentedContent?.forEach(seg => {
        if (seg.audioUrl) urls.push(seg.audioUrl);
      });
      block.sentenceAudios?.forEach(sa => {
        if (sa.audioUrl) urls.push(sa.audioUrl);
      });
      break;

    case 'speaking':
      if (block.audioUrl) urls.push(block.audioUrl);
      break;

    case 'speech_practice_v2':
      if (block.audioUrl) urls.push(block.audioUrl);
      break;

    case 'listening':
      if (block.audioUrl) urls.push(block.audioUrl);
      break;

    case 'scramble':
      if (block.audioUrl) urls.push(block.audioUrl);
      break;

    case 'fill_blank':
      if (block.audioUrl) urls.push(block.audioUrl);
      break;

    case 'translation':
      if (block.audioUrl) urls.push(block.audioUrl);
      break;

    case 'match':
      // Match blocks might have audio per pair in future
      break;

    case 'grammar':
      // Grammar blocks might have audio per example in future
      break;

    // These blocks typically don't have audio
    case 'hero':
    case 'explain':
    case 'tip':
    case 'summary':
      break;

    default:
      // Unknown block type, no audio to collect
      break;
  }

  return urls;
}

/**
 * Collect all unique audio URLs from an array of blocks
 */
export function collectAudioUrls(blocks: LessonBlock[]): string[] {
  const allUrls: string[] = [];

  for (const block of blocks) {
    const blockUrls = collectFromBlock(block);
    allUrls.push(...blockUrls);
  }

  // Return unique URLs only
  return [...new Set(allUrls)].filter(url => url && url.length > 0);
}

/**
 * Get audio URL count for progress estimation
 */
export function estimateAudioCount(blocks: LessonBlock[]): number {
  return collectAudioUrls(blocks).length;
}

