/**
 * useAITutorTracking
 *
 * Hook to track AI Tutor lesson results in the Smart Layer.
 * Records individual block results and manages lesson-level metrics.
 */

import { useCallback, useRef } from 'react';
import { useMetrics } from '../context/MetricsContext';
import type { BlockResult, LessonBlock } from '../types/lesson';
import type { StrengthEvent, EventSource } from '../services/metrics/types';

interface BlockTrackingData {
  blockId: string;
  blockType: LessonBlock['type'];
  result: BlockResult;
  vocabIds: string[];
}

interface LessonTrackingResult {
  totalBlocks: number;
  correctBlocks: number;
  accuracy: number;
  totalDurationMs: number;
  wordsTracked: string[];
}

export function useAITutorTracking() {
  const { recordEvent } = useMetrics();
  const startTimeRef = useRef<number>(Date.now());
  const blocksRef = useRef<BlockTrackingData[]>([]);

  /**
   * Start tracking a new AI Tutor lesson
   */
  const startLesson = useCallback(() => {
    startTimeRef.current = Date.now();
    blocksRef.current = [];
  }, []);

  /**
   * Record a block result during the lesson
   */
  const recordBlockResult = useCallback(
    (
      block: LessonBlock,
      result: BlockResult,
      vocabIds: string[] = []
    ) => {
      // Store for end-of-lesson summary
      blocksRef.current.push({
        blockId: block.id,
        blockType: block.type,
        result,
        vocabIds,
      });

      // Map block type to event source
      const source = getEventSource(block.type);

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
            isAITutor: true,
          },
        };

        recordEvent(event);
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

    // Reset for next lesson
    blocksRef.current = [];
    startTimeRef.current = Date.now();

    return {
      totalBlocks,
      correctBlocks,
      accuracy,
      totalDurationMs,
      wordsTracked,
    };
  }, []);

  return {
    startLesson,
    recordBlockResult,
    completeLesson,
  };
}

/**
 * Map block type to Smart Layer event source
 */
function getEventSource(blockType: LessonBlock['type']): EventSource {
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
      // For AI Tutor content, use the tutor source
      return 'tutor_lesson';
  }
}
