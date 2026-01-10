/**
 * useLessonTracking
 *
 * Hook to track curriculum lesson results in the Smart Layer.
 * Records individual block results with proper source weights.
 * 
 * Similar to useAITutorTracking but for curriculum lessons.
 */

import { useCallback, useRef } from 'react';
import { useMetrics } from '../context/MetricsContext';
import type { BlockResult, LessonBlock } from '../types/lesson';
import type { StrengthEvent, EventSource } from '../services/metrics/types';
import { WEIGHT_BY_SOURCE } from '../services/metrics/weights';
import { WEIGHT_BY_QUALITY, qualityFromAttempts } from '../services/metrics/types';

interface BlockTrackingData {
  blockId: string;
  blockType: LessonBlock['type'];
  result: BlockResult;
  vocabIds: string[];
  source: EventSource;
  weight: number;
}

export interface LessonTrackingResult {
  totalBlocks: number;
  correctBlocks: number;
  accuracy: number;
  totalDurationMs: number;
  wordsTracked: string[];
  /** Sum of weighted scores (for XP display) */
  weightedScore: number;
}

/**
 * Map block type to Smart Layer event source
 */
function getBlockSource(blockType: LessonBlock['type']): EventSource {
  switch (blockType) {
    case 'vocabulary':
      return 'lesson_vocab';
    case 'grammar':
    case 'pattern':
      return 'lesson_grammar';
    case 'fill_blank':
      return 'lesson_fill_blank';
    case 'translation':
      return 'lesson_translation';
    case 'dialogue':
      return 'lesson_dialogue';
    case 'drag_sentence':
    case 'build_sentence':
    case 'scramble':
      return 'lesson_sentence';
    case 'listening':
      return 'lesson_listening';
    case 'quiz':
    case 'match':
    case 'intruder':
      return 'lesson_vocab';
    default:
      return 'lesson_vocab';
  }
}

/**
 * Extract vocab IDs (hanzi) from a block
 */
function extractVocabIds(block: LessonBlock): string[] {
  const ids: string[] = [];

  switch (block.type) {
    case 'vocabulary':
      // Vocabulary block has items array
      if ('items' in block && Array.isArray(block.items)) {
        for (const item of block.items) {
          if (item.hanzi) ids.push(item.hanzi);
        }
      }
      break;

    case 'quiz':
      // Quiz has a target word
      if ('targetWord' in block && block.targetWord) {
        ids.push(block.targetWord);
      }
      break;

    case 'fill_blank':
      // Fill blank has answer word
      if ('answer' in block && block.answer) {
        ids.push(block.answer);
      }
      break;

    case 'translation':
      // Translation may have chinese text
      if ('chinese' in block && block.chinese) {
        ids.push(block.chinese);
      }
      break;

    case 'drag_sentence':
    case 'build_sentence':
      // Sentence blocks have segments
      if ('segments' in block && Array.isArray(block.segments)) {
        ids.push(...block.segments.filter(Boolean));
      }
      break;

    case 'scramble':
      // Scramble has words array
      if ('words' in block && Array.isArray(block.words)) {
        for (const word of block.words) {
          if (typeof word === 'string') ids.push(word);
          else if (word.hanzi) ids.push(word.hanzi);
        }
      }
      break;

    case 'intruder':
      // Intruder has segments
      if ('segments' in block && Array.isArray(block.segments)) {
        for (const seg of block.segments) {
          if (seg.hanzi) ids.push(seg.hanzi);
        }
      }
      break;

    case 'match':
      // Match has pairs
      if ('pairs' in block && Array.isArray(block.pairs)) {
        for (const pair of block.pairs) {
          if (pair.hanzi) ids.push(pair.hanzi);
        }
      }
      break;

    case 'listening':
      // Listening may have target word
      if ('targetWord' in block && block.targetWord) {
        ids.push(block.targetWord);
      }
      break;

    case 'dialogue':
      // Dialogue has exchanges
      if ('exchanges' in block && Array.isArray(block.exchanges)) {
        for (const exchange of block.exchanges) {
          if (exchange.hanzi) ids.push(exchange.hanzi);
        }
      }
      break;

    case 'pattern':
    case 'grammar':
      // Grammar/pattern may have examples
      if ('examples' in block && Array.isArray(block.examples)) {
        for (const ex of block.examples) {
          if (ex.hanzi) ids.push(ex.hanzi);
        }
      }
      break;
  }

  // Return unique IDs
  return [...new Set(ids)];
}

/**
 * Calculate weight for a block result
 */
function calculateWeight(source: EventSource, result: BlockResult): number {
  const sourceWeight = WEIGHT_BY_SOURCE[source] ?? 1.0;
  
  // Apply quality multiplier if attempts are tracked
  let qualityWeight = 1.0;
  if (result.attempts !== undefined && result.attempts > 0) {
    const quality = qualityFromAttempts(result.attempts);
    qualityWeight = WEIGHT_BY_QUALITY[quality];
  }

  return sourceWeight * qualityWeight;
}

export function useLessonTracking() {
  const { recordEvent } = useMetrics();
  const startTimeRef = useRef<number>(Date.now());
  const blocksRef = useRef<BlockTrackingData[]>([]);

  /**
   * Start tracking a new lesson
   */
  const startLesson = useCallback(() => {
    startTimeRef.current = Date.now();
    blocksRef.current = [];
  }, []);

  /**
   * Record a block result during the lesson
   */
  const recordBlockResult = useCallback(
    (block: LessonBlock, result: BlockResult) => {
      // Get source and extract vocab IDs
      const source = getBlockSource(block.type);
      const vocabIds = extractVocabIds(block);
      const weight = calculateWeight(source, result);

      // Store for end-of-lesson summary
      blocksRef.current.push({
        blockId: block.id,
        blockType: block.type,
        result,
        vocabIds,
        source,
        weight,
      });

      // Record strength events for each vocab ID involved
      for (const vocabId of vocabIds) {
        const event: StrengthEvent = {
          targetId: vocabId,
          targetType: 'word',
          source,
          correct: result.correct,
          durationMs: result.durationMs,
          attempts: result.attempts,
          metadata: {
            blockType: block.type,
            lessonBlock: true,
          },
        };

        recordEvent(event);
      }

      if (__DEV__) {
        console.log('[useLessonTracking] Block recorded:', {
          type: block.type,
          source,
          correct: result.correct,
          attempts: result.attempts,
          weight,
          vocabCount: vocabIds.length,
        });
      }
    },
    [recordEvent]
  );

  /**
   * Complete the lesson and get summary stats
   */
  const completeLesson = useCallback((): LessonTrackingResult => {
    const blocks = blocksRef.current;
    const totalBlocks = blocks.length;
    const correctBlocks = blocks.filter(b => b.result.correct).length;
    const accuracy = totalBlocks > 0 ? correctBlocks / totalBlocks : 0;
    const totalDurationMs = Date.now() - startTimeRef.current;

    // Collect all unique words tracked
    const wordsTracked = [...new Set(blocks.flatMap(b => b.vocabIds))];

    // Calculate weighted score
    // Correct = +weight, Wrong = -weight * 0.5
    const weightedScore = blocks.reduce((sum, b) => {
      const sign = b.result.correct ? 1 : -0.5;
      return sum + (b.weight * sign);
    }, 0);

    // Reset for next lesson
    blocksRef.current = [];
    startTimeRef.current = Date.now();

    return {
      totalBlocks,
      correctBlocks,
      accuracy,
      totalDurationMs,
      wordsTracked,
      weightedScore: Math.max(0, weightedScore), // Floor at 0
    };
  }, []);

  /**
   * Check if a block type is interactive (should be tracked)
   */
  const isInteractiveBlock = useCallback((blockType: LessonBlock['type']): boolean => {
    const interactive = [
      'quiz', 'fill_blank', 'translation', 'drag_sentence', 
      'build_sentence', 'scramble', 'intruder', 'match', 'listening'
    ];
    return interactive.includes(blockType);
  }, []);

  return {
    startLesson,
    recordBlockResult,
    completeLesson,
    isInteractiveBlock,
  };
}
