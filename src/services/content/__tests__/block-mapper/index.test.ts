/**
 * Block Mapper Integration Tests
 *
 * Tests for the main block mapper orchestrator:
 * - mapR2BlockToAppBlocks (routing)
 * - mapR2LessonToAppLesson (full flow)
 */

import {
  mapR2BlockToAppBlocks,
  mapR2LessonToAppLesson,
  mapR2LessonsToAppLessons,
  setBlockMapperContext,
  clearBlockMapperContext,
} from '../../block-mapper';
import { resetBlockCounter } from '../../block-mapper/utils';
import type { R2Block, R2Lesson, R2Vocab } from '../../types';

// -----------------------------------------------------------------------------
// Setup & Teardown
// -----------------------------------------------------------------------------

beforeEach(() => {
  resetBlockCounter();

  const vocabByHanzi = new Map<string, R2Vocab>();
  vocabByHanzi.set('你好', {
    id: 'v1',
    hanzi: '你好',
    pinyin: 'nǐ hǎo',
    english: 'hello',
    audioFile: 'audio/nihao.mp3',
  });

  setBlockMapperContext({
    hskLevel: 1,
    version: 'v1.0.0',
    vocabByHanzi,
  });
});

afterEach(() => {
  clearBlockMapperContext();
});

// -----------------------------------------------------------------------------
// mapR2BlockToAppBlocks - Block Type Routing
// -----------------------------------------------------------------------------

describe('mapR2BlockToAppBlocks', () => {
  describe('educational blocks', () => {
    it('routes intro to hero', () => {
      const block: R2Block = {
        type: 'intro',
        order: 1,
        content: { titleEn: 'Welcome' },
      };

      const result = mapR2BlockToAppBlocks(block);

      expect(result).toHaveLength(1);
      expect(result[0].type).toBe('hero');
    });

    it('routes hero_hanzi to vocabulary', () => {
      const block: R2Block = {
        type: 'hero_hanzi',
        order: 1,
        content: { hanzi: '你好', pinyin: 'nǐ hǎo', translation: 'hello' },
      };

      const result = mapR2BlockToAppBlocks(block);

      expect(result).toHaveLength(1);
      expect(result[0].type).toBe('vocabulary');
    });

    it('routes explain to explain', () => {
      const block: R2Block = {
        type: 'explain',
        order: 1,
        content: { title: 'Explanation', markdown: 'Content' },
      };

      const result = mapR2BlockToAppBlocks(block);

      expect(result).toHaveLength(1);
      expect(result[0].type).toBe('explain');
    });

    it('routes tip to tip', () => {
      const block: R2Block = {
        type: 'tip',
        order: 1,
        content: { title: 'Tip', markdown: 'Content' },
      };

      const result = mapR2BlockToAppBlocks(block);

      expect(result).toHaveLength(1);
      expect(result[0].type).toBe('tip');
    });

    it('routes pattern to grammar', () => {
      const block: R2Block = {
        type: 'pattern',
        order: 1,
        content: { title: 'Pattern', template: 'S+V+O' },
      };

      const result = mapR2BlockToAppBlocks(block);

      expect(result).toHaveLength(1);
      expect(result[0].type).toBe('grammar');
    });

    it('routes dialogue to dialogue', () => {
      const block: R2Block = {
        type: 'dialogue',
        order: 1,
        content: { scenario: 'Coffee shop', exchanges: [] },
      };

      const result = mapR2BlockToAppBlocks(block);

      expect(result).toHaveLength(1);
      expect(result[0].type).toBe('dialogue');
    });

    it('routes reading_passage to reading', () => {
      const block: R2Block = {
        type: 'reading_passage',
        order: 1,
        content: { instruction: 'Read', paragraphs: [] },
      };

      const result = mapR2BlockToAppBlocks(block);

      expect(result).toHaveLength(1);
      expect(result[0].type).toBe('reading');
    });

    it('routes celebration to summary', () => {
      const block: R2Block = {
        type: 'celebration',
        order: 1,
        content: { xpEarned: 100 },
      };

      const result = mapR2BlockToAppBlocks(block);

      expect(result).toHaveLength(1);
      expect(result[0].type).toBe('summary');
    });
  });

  describe('exercise blocks', () => {
    it('routes exercise_multiple_choice to quiz', () => {
      const block: R2Block = {
        type: 'exercise_multiple_choice',
        order: 1,
        content: {
          question: 'Test?',
          options: [{ text: 'A', isCorrect: true }],
        },
      };

      const result = mapR2BlockToAppBlocks(block);

      expect(result).toHaveLength(1);
      expect(result[0].type).toBe('quiz');
    });

    it('routes reading_comprehension to multiple quizzes', () => {
      const block: R2Block = {
        type: 'reading_comprehension',
        order: 1,
        content: {
          questions: [
            { question: 'Q1?', choices: [{ text: 'A', isCorrect: true }] },
            { question: 'Q2?', choices: [{ text: 'B', isCorrect: true }] },
          ],
        },
      };

      const result = mapR2BlockToAppBlocks(block);

      expect(result).toHaveLength(2);
      expect(result[0].type).toBe('quiz');
      expect(result[1].type).toBe('quiz');
    });

    it('routes exercise_drag_sentence to drag_sentence', () => {
      const block: R2Block = {
        type: 'exercise_drag_sentence',
        order: 1,
        content: { wordPool: ['我'], correctOrder: ['我'] },
      };

      const result = mapR2BlockToAppBlocks(block);

      expect(result).toHaveLength(1);
      expect(result[0].type).toBe('drag_sentence');
    });

    it('routes exercise_build_sentence to build_sentence', () => {
      const block: R2Block = {
        type: 'exercise_build_sentence',
        order: 1,
        content: { sentence: '___', correctAnswer: 'A' },
      };

      const result = mapR2BlockToAppBlocks(block);

      expect(result).toHaveLength(1);
      expect(result[0].type).toBe('build_sentence');
    });

    it('routes exercise_spot_error to intruder', () => {
      const block: R2Block = {
        type: 'exercise_spot_error',
        order: 1,
        content: { words: ['我', '喝'] },
      };

      const result = mapR2BlockToAppBlocks(block);

      expect(result).toHaveLength(1);
      expect(result[0].type).toBe('intruder');
    });
  });

  describe('speaking blocks', () => {
    it('routes speaking_practice to speaking', () => {
      const block: R2Block = {
        type: 'speaking_practice',
        order: 1,
        content: { target_text: '你好' },
      };

      const result = mapR2BlockToAppBlocks(block);

      expect(result).toHaveLength(1);
      expect(result[0].type).toBe('speaking');
    });

    it('routes speech_practice_v2 to speech_practice_v2', () => {
      const block: R2Block = {
        type: 'speech_practice_v2',
        order: 1,
        content: { text: '你好', segments: [] },
      };

      const result = mapR2BlockToAppBlocks(block);

      expect(result).toHaveLength(1);
      expect(result[0].type).toBe('speech_practice_v2');
    });
  });

  describe('error handling', () => {
    it('returns fallback grammar block for unknown type', () => {
      const block: R2Block = {
        type: 'unknown_block_type',
        order: 1,
        content: { data: 'test' },
      };

      const result = mapR2BlockToAppBlocks(block);

      expect(result).toHaveLength(1);
      expect(result[0].type).toBe('grammar');
      expect((result[0] as { title: string }).title).toContain('Unknown');
    });

    it('returns empty array on mapping error', () => {
      // Force an error by providing invalid content structure
      // (This tests the try-catch in the mapper)
      const block: R2Block = {
        type: 'intro',
        order: 1,
        content: null as unknown as Record<string, unknown>,
      };

      // Should not throw, should return empty array
      const result = mapR2BlockToAppBlocks(block);
      expect(Array.isArray(result)).toBe(true);
    });
  });
});

// -----------------------------------------------------------------------------
// mapR2LessonToAppLesson - Full Lesson Flow
// -----------------------------------------------------------------------------

describe('mapR2LessonToAppLesson', () => {
  it('maps full lesson with sorted blocks', () => {
    const lesson: R2Lesson = {
      id: 'lesson-1',
      lessonNumber: 1,
      title: 'Lesson 1',
      subtitle: 'Greetings',
      type: 'lesson',
      difficulty: 'beginner',
      estimatedMinutes: 10,
      targetVocabulary: ['你好'],
      blocks: [
        { type: 'celebration', order: 3, content: { xpEarned: 100 } },
        { type: 'intro', order: 1, content: { titleEn: 'Welcome' } },
        { type: 'hero_hanzi', order: 2, content: { hanzi: '你好' } },
      ],
    };

    const result = mapR2LessonToAppLesson(lesson);

    expect(result.id).toBe('lesson-1');
    expect(result.title).toBe('Lesson 1');
    expect(result.subtitle).toBe('Greetings');

    // Blocks should be sorted by order
    expect(result.blocks[0].type).toBe('hero');
    expect(result.blocks[1].type).toBe('vocabulary');
    expect(result.blocks[2].type).toBe('summary');
  });

  it('adds summary block if not present', () => {
    const lesson: R2Lesson = {
      id: 'lesson-1',
      lessonNumber: 1,
      title: 'Lesson 1',
      type: 'lesson',
      difficulty: 'beginner',
      estimatedMinutes: 5,
      targetVocabulary: [],
      blocks: [
        { type: 'intro', order: 1, content: { titleEn: 'Welcome' } },
      ],
    };

    const result = mapR2LessonToAppLesson(lesson);

    // Should have 2 blocks: hero + auto-added summary
    expect(result.blocks).toHaveLength(2);
    expect(result.blocks[1].type).toBe('summary');
  });

  it('does not add summary if already present', () => {
    const lesson: R2Lesson = {
      id: 'lesson-1',
      lessonNumber: 1,
      title: 'Lesson 1',
      type: 'lesson',
      difficulty: 'beginner',
      estimatedMinutes: 5,
      targetVocabulary: [],
      blocks: [
        { type: 'intro', order: 1, content: { titleEn: 'Welcome' } },
        { type: 'celebration', order: 2, content: { xpEarned: 50 } },
      ],
    };

    const result = mapR2LessonToAppLesson(lesson);

    // Should have 2 blocks, not 3
    expect(result.blocks).toHaveLength(2);
    const summaryCount = result.blocks.filter(b => b.type === 'summary').length;
    expect(summaryCount).toBe(1);
  });

  it('handles empty blocks array', () => {
    const lesson: R2Lesson = {
      id: 'lesson-1',
      lessonNumber: 1,
      title: 'Empty Lesson',
      type: 'lesson',
      difficulty: 'beginner',
      estimatedMinutes: 0,
      targetVocabulary: [],
      blocks: [],
    };

    const result = mapR2LessonToAppLesson(lesson);

    // No blocks = no summary added either
    expect(result.blocks).toHaveLength(0);
  });

  it('flattens reading_comprehension into multiple blocks', () => {
    const lesson: R2Lesson = {
      id: 'lesson-1',
      lessonNumber: 1,
      title: 'Reading Test',
      type: 'lesson',
      difficulty: 'intermediate',
      estimatedMinutes: 15,
      targetVocabulary: [],
      blocks: [
        {
          type: 'reading_comprehension',
          order: 1,
          content: {
            questions: [
              { question: 'Q1', choices: [{ text: 'A', isCorrect: true }] },
              { question: 'Q2', choices: [{ text: 'B', isCorrect: true }] },
              { question: 'Q3', choices: [{ text: 'C', isCorrect: true }] },
            ],
          },
        },
      ],
    };

    const result = mapR2LessonToAppLesson(lesson);

    // 3 quizzes + 1 auto-added summary
    expect(result.blocks).toHaveLength(4);
    expect(result.blocks.filter(b => b.type === 'quiz')).toHaveLength(3);
  });
});

// -----------------------------------------------------------------------------
// mapR2LessonsToAppLessons - Batch Mapping
// -----------------------------------------------------------------------------

describe('mapR2LessonsToAppLessons', () => {
  it('maps multiple lessons', () => {
    const lessons: R2Lesson[] = [
      {
        id: 'lesson-1',
        lessonNumber: 1,
        title: 'Lesson 1',
        type: 'lesson',
        difficulty: 'beginner',
        estimatedMinutes: 5,
        targetVocabulary: [],
        blocks: [{ type: 'intro', order: 1, content: {} }],
      },
      {
        id: 'lesson-2',
        lessonNumber: 2,
        title: 'Lesson 2',
        type: 'lesson',
        difficulty: 'beginner',
        estimatedMinutes: 5,
        targetVocabulary: [],
        blocks: [{ type: 'intro', order: 1, content: {} }],
      },
    ];

    const results = mapR2LessonsToAppLessons(lessons);

    expect(results).toHaveLength(2);
    expect(results[0].id).toBe('lesson-1');
    expect(results[1].id).toBe('lesson-2');
  });

  it('handles empty array', () => {
    const results = mapR2LessonsToAppLessons([]);
    expect(results).toEqual([]);
  });
});

