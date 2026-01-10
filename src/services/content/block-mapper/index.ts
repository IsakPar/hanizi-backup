/**
 * Block Mapper
 *
 * Transforms R2 curriculum blocks (portal format) to mobile app block format.
 * Modular design for maintainability.
 */

import type { R2Block, R2Lesson } from '../types';
import type { LessonBlock, LessonData } from '../../../types/lesson';

// Re-export context functions
export {
  setBlockMapperContext,
  clearBlockMapperContext,
  type BlockMapperContext,
} from './context';

// Import mappers
import {
  mapIntroToHero,
  mapHeroHanziToVocabulary,
  mapExplain,
  mapTip,
  mapPatternToGrammar,
  mapDialogue,
  mapReadingPassageToReading,
  mapCelebrationToSummary,
} from './educational';

import {
  mapMultipleChoiceToQuiz,
  mapReadingComprehensionToQuizzes,
  mapDragSentence,
  mapBuildSentence,
  mapSpotErrorToIntruder,
} from './exercises';

import {
  mapSpeakingPracticeToSpeaking,
  mapSpeechPracticeV2,
} from './speaking';

import { generateBlockId } from './utils';

/**
 * Map a single R2 block to app block(s)
 * Returns an array because some blocks become multiple blocks
 */
export function mapR2BlockToAppBlocks(r2Block: R2Block): LessonBlock[] {
  const { type, content } = r2Block;

  try {
    switch (type) {
      // Educational blocks
      case 'intro':
        return [mapIntroToHero(content)];
      case 'hero_hanzi':
        return [mapHeroHanziToVocabulary(content)];
      case 'explain':
        return [mapExplain(content)];
      case 'tip':
        return [mapTip(content)];
      case 'pattern':
        return [mapPatternToGrammar(content)];
      case 'dialogue':
        return [mapDialogue(content)];
      case 'reading_passage':
        return [mapReadingPassageToReading(content)];
      case 'celebration':
        return [mapCelebrationToSummary(content)];

      // Exercise blocks
      case 'exercise_multiple_choice':
        return [mapMultipleChoiceToQuiz(content)];
      case 'reading_comprehension':
        return mapReadingComprehensionToQuizzes(content);
      case 'exercise_drag_sentence':
        return [mapDragSentence(content)];
      case 'exercise_build_sentence':
        return [mapBuildSentence(content)];
      case 'exercise_spot_error':
        return [mapSpotErrorToIntruder(content)];

      // Speaking blocks
      case 'speaking_practice':
        return [mapSpeakingPracticeToSpeaking(content)];
      case 'speech_practice_v2':
        return [mapSpeechPracticeV2(content)];

      default:
        console.warn('[BlockMapper] Unknown block type:', type);
        return [{
          id: generateBlockId(),
          type: 'grammar',
          title: `Unknown: ${type}`,
          description: JSON.stringify(content, null, 2),
          examples: [],
        }];
    }
  } catch (err) {
    console.error('[BlockMapper] Failed to map block:', type, err);
    return [];
  }
}

/**
 * Map a full R2 lesson to app LessonData format
 */
export function mapR2LessonToAppLesson(r2Lesson: R2Lesson): LessonData {
  // Sort blocks by order
  const sortedBlocks = [...r2Lesson.blocks].sort((a, b) => a.order - b.order);

  // Map all blocks, flattening the array
  const appBlocks: LessonBlock[] = sortedBlocks.flatMap(block =>
    mapR2BlockToAppBlocks(block)
  );

  // Add a summary block at the end if not present
  const hasSummary = appBlocks.some(b => b.type === 'summary');
  if (!hasSummary && appBlocks.length > 0) {
    appBlocks.push({
      id: generateBlockId(),
      type: 'summary',
      xpEarned: Math.max(50, appBlocks.length * 10),
      repairedWords: [],
    });
  }

  if (__DEV__) {
    console.log('[BlockMapper] Mapped lesson:', {
      id: r2Lesson.id,
      title: r2Lesson.title,
      originalBlocks: r2Lesson.blocks.length,
      mappedBlocks: appBlocks.length,
    });
  }

  return {
    id: r2Lesson.id,
    title: r2Lesson.title,
    subtitle: r2Lesson.subtitle,
    blocks: appBlocks,
  };
}

/**
 * Map multiple R2 lessons to app format
 */
export function mapR2LessonsToAppLessons(r2Lessons: R2Lesson[]): LessonData[] {
  return r2Lessons.map(mapR2LessonToAppLesson);
}

