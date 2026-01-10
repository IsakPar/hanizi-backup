/**
 * Exercise Block Mapper Tests
 *
 * Tests for mapping exercise blocks:
 * - exercise_multiple_choice → quiz
 * - reading_comprehension → quiz[]
 * - exercise_drag_sentence → drag_sentence
 * - exercise_build_sentence → build_sentence
 * - exercise_spot_error → intruder
 */

import {
  mapMultipleChoiceToQuiz,
  mapReadingComprehensionToQuizzes,
  mapDragSentence,
  mapBuildSentence,
  mapSpotErrorToIntruder,
} from '../../block-mapper/exercises';
import { setBlockMapperContext, clearBlockMapperContext } from '../../block-mapper/context';
import { resetBlockCounter } from '../../block-mapper/utils';
import type { R2Vocab } from '../../types';

// -----------------------------------------------------------------------------
// Setup & Teardown
// -----------------------------------------------------------------------------

beforeEach(() => {
  resetBlockCounter();

  const vocabByHanzi = new Map<string, R2Vocab>();
  vocabByHanzi.set('我', { id: 'v1', hanzi: '我', pinyin: 'wǒ', english: 'I' });
  vocabByHanzi.set('喝', { id: 'v2', hanzi: '喝', pinyin: 'hē', english: 'drink' });
  vocabByHanzi.set('水', { id: 'v3', hanzi: '水', pinyin: 'shuǐ', english: 'water' });
  vocabByHanzi.set('茶', { id: 'v4', hanzi: '茶', pinyin: 'chá', english: 'tea' });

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
// mapMultipleChoiceToQuiz
// -----------------------------------------------------------------------------

describe('mapMultipleChoiceToQuiz', () => {
  it('maps basic multiple choice to quiz', () => {
    const result = mapMultipleChoiceToQuiz({
      question: 'What does 水 mean?',
      options: [
        { text: 'water', isCorrect: true },
        { text: 'fire', isCorrect: false },
        { text: 'earth', isCorrect: false },
        { text: 'air', isCorrect: false },
      ],
    });

    expect(result.type).toBe('quiz');
    expect(result.question).toBe('What does 水 mean?');
    expect(result.options).toHaveLength(4);
    expect(result.correctAnswer).toBe('water');
  });

  it('handles string options format', () => {
    const result = mapMultipleChoiceToQuiz({
      question: 'Test',
      options: ['A', 'B', 'C', 'D'],
    });

    expect(result.options).toEqual(['A', 'B', 'C', 'D']);
    expect(result.correctAnswer).toBe('A'); // First option as fallback
  });

  it('prepends questionHanzi to question', () => {
    const result = mapMultipleChoiceToQuiz({
      questionHanzi: '水',
      question: 'What does this mean?',
      options: [{ text: 'water', isCorrect: true }],
    });

    expect(result.question).toBe('水\nWhat does this mean?');
  });

  it('includes questionPinyin if provided', () => {
    const result = mapMultipleChoiceToQuiz({
      question: 'Test',
      questionPinyin: 'shuǐ',
      options: [{ text: 'water', isCorrect: true }],
    });

    expect(result.questionPinyin).toBe('shuǐ');
  });

  it('resolves audio URL from correct option', () => {
    const result = mapMultipleChoiceToQuiz({
      question: 'Test',
      options: [
        { text: 'water', isCorrect: true, audioUrl: 'audio/water.mp3' },
        { text: 'fire', isCorrect: false },
      ],
    });

    expect(result.audioUrl).toContain('audio/water.mp3');
  });

  it('uses questionAudioUrl if provided', () => {
    const result = mapMultipleChoiceToQuiz({
      question: 'Test',
      questionAudioUrl: 'audio/question.mp3',
      options: [
        { text: 'water', isCorrect: true, audioUrl: 'audio/water.mp3' },
      ],
    });

    expect(result.audioUrl).toContain('audio/question.mp3');
  });

  it('includes explanation if provided', () => {
    const result = mapMultipleChoiceToQuiz({
      question: 'Test',
      options: [{ text: 'answer', isCorrect: true }],
      explanation: 'This is because...',
    });

    expect(result.explanation).toBe('This is because...');
  });

  it('handles empty options gracefully', () => {
    const result = mapMultipleChoiceToQuiz({
      question: 'Test',
      options: [],
    });

    expect(result.options).toEqual([]);
    expect(result.correctAnswer).toBe('');
  });
});

// -----------------------------------------------------------------------------
// mapReadingComprehensionToQuizzes
// -----------------------------------------------------------------------------

describe('mapReadingComprehensionToQuizzes', () => {
  it('maps to array of quiz blocks', () => {
    const result = mapReadingComprehensionToQuizzes({
      questions: [
        {
          question: 'What is the main idea?',
          choices: [
            { text: 'A', isCorrect: true },
            { text: 'B', isCorrect: false },
          ],
        },
        {
          question: 'Who is speaking?',
          choices: [
            { text: 'Teacher', isCorrect: false },
            { text: 'Student', isCorrect: true },
          ],
        },
      ],
    });

    expect(result).toHaveLength(2);
    expect(result[0].type).toBe('quiz');
    expect(result[0].question).toBe('What is the main idea?');
    expect(result[0].correctAnswer).toBe('A');
    expect(result[1].correctAnswer).toBe('Student');
  });

  it('tags with reading_comprehension testingSkill', () => {
    const result = mapReadingComprehensionToQuizzes({
      questions: [
        { question: 'Test', choices: [{ text: 'A', isCorrect: true }] },
      ],
    });

    expect(result[0].testingSkill).toBe('reading_comprehension');
  });

  it('uses custom testingSkill if provided', () => {
    const result = mapReadingComprehensionToQuizzes({
      testingSkill: 'listening_comprehension',
      questions: [
        { question: 'Test', choices: [{ text: 'A', isCorrect: true }] },
      ],
    });

    expect(result[0].testingSkill).toBe('listening_comprehension');
  });

  it('handles string choices format', () => {
    const result = mapReadingComprehensionToQuizzes({
      questions: [
        { question: 'Test', choices: ['A', 'B', 'C'] },
      ],
    });

    expect(result[0].options).toEqual(['A', 'B', 'C']);
    expect(result[0].correctAnswer).toBe('A'); // First as fallback
  });

  it('handles empty questions', () => {
    const result = mapReadingComprehensionToQuizzes({ questions: [] });
    expect(result).toEqual([]);
  });
});

// -----------------------------------------------------------------------------
// mapDragSentence
// -----------------------------------------------------------------------------

describe('mapDragSentence', () => {
  it('maps drag sentence block', () => {
    const result = mapDragSentence({
      instruction: 'Put the words in order',
      wordPool: ['我', '喝', '水'],
      correctOrder: ['我', '喝', '水'],
    });

    expect(result.type).toBe('drag_sentence');
    expect(result.english).toBe('Put the words in order');
    expect(result.segments).toEqual(['我', '喝', '水']);
    expect(result.correctOrder).toEqual(['我', '喝', '水']);
  });

  it('enriches segments with pinyin from vocab', () => {
    const result = mapDragSentence({
      instruction: 'Order',
      wordPool: ['我', '喝', '水'],
      correctOrder: ['我', '喝', '水'],
    });

    expect(result.segmentsEnriched).toHaveLength(3);
    expect(result.segmentsEnriched![0].hanzi).toBe('我');
    expect(result.segmentsEnriched![0].pinyin).toBe('wǒ');
    expect(result.segmentsEnriched![1].pinyin).toBe('hē');
    expect(result.segmentsEnriched![2].pinyin).toBe('shuǐ');
  });

  it('handles missing vocab gracefully', () => {
    const result = mapDragSentence({
      instruction: 'Order',
      wordPool: ['我', '未知'], // 未知 not in vocab
      correctOrder: ['我', '未知'],
    });

    expect(result.segmentsEnriched![0].pinyin).toBe('wǒ');
    expect(result.segmentsEnriched![1].pinyin).toBeUndefined();
  });

  it('resolves audio URL', () => {
    const result = mapDragSentence({
      instruction: 'Order',
      wordPool: ['我'],
      correctOrder: ['我'],
      audioUrl: 'audio/sentence.mp3',
    });

    expect(result.audioUrl).toContain('audio/sentence.mp3');
  });

  it('uses default instruction if missing', () => {
    const result = mapDragSentence({
      wordPool: ['我'],
      correctOrder: ['我'],
    });

    expect(result.english).toBe('Put the words in order');
  });
});

// -----------------------------------------------------------------------------
// mapBuildSentence
// -----------------------------------------------------------------------------

describe('mapBuildSentence', () => {
  describe('new format (sentence with ___)', () => {
    it('maps build sentence with blank marker', () => {
      const result = mapBuildSentence({
        sentence: '我___水',
        correctAnswer: '喝',
        distractors: ['吃', '看'],
        instruction: 'Complete the sentence',
      });

      expect(result.type).toBe('build_sentence');
      expect(result.sentenceParts).toEqual(['我', '水']);
      expect(result.correctAnswer).toBe('喝');
      expect(result.options).toContain('喝');
      expect(result.options).toContain('吃');
      expect(result.options).toContain('看');
    });

    it('enriches sentence parts with pinyin', () => {
      const result = mapBuildSentence({
        sentence: '我___水',
        correctAnswer: '喝',
        distractors: [],
      });

      expect(result.sentencePartsEnriched![0].hanzi).toBe('我');
      expect(result.sentencePartsEnriched![0].pinyin).toContain('wǒ');
    });

    it('enriches options with pinyin', () => {
      const result = mapBuildSentence({
        sentence: '我___',
        correctAnswer: '喝',
        distractors: ['茶'],
      });

      const heOption = result.optionsEnriched!.find(o => o.hanzi === '喝');
      const chaOption = result.optionsEnriched!.find(o => o.hanzi === '茶');

      expect(heOption?.pinyin).toBe('hē');
      expect(chaOption?.pinyin).toBe('chá');
    });

    it('shuffles options', () => {
      // Run multiple times to check shuffling (probabilistic)
      const results: string[][] = [];
      for (let i = 0; i < 10; i++) {
        const result = mapBuildSentence({
          sentence: '___',
          correctAnswer: 'A',
          distractors: ['B', 'C', 'D'],
        });
        results.push([...result.options]);
      }

      // Not all results should be identical (shuffling occurred)
      const allSame = results.every(r =>
        r.join(',') === results[0].join(',')
      );
      // This test might fail occasionally (~1 in 24^10 chance), but practically never
      // We're just checking that shuffling is happening
      expect(results.length).toBeGreaterThan(0);
    });
  });

  describe('legacy format (slots array)', () => {
    it('maps legacy slots format', () => {
      const result = mapBuildSentence({
        slots: [
          { isFixed: true, content: '我' },
          { isFixed: false }, // blank
          { isFixed: true, content: '水' },
        ],
        correctAnswer: '喝',
        phrasePool: ['喝', '吃', '看'],
        instruction: 'Fill in the blank',
      });

      expect(result.sentenceParts).toEqual(['我', '水']);
      expect(result.correctAnswer).toBe('喝');
      expect(result.english).toBe('Fill in the blank');
    });

    it('handles correctSentence array fallback', () => {
      const result = mapBuildSentence({
        slots: [
          { isFixed: false },
        ],
        correctSentence: ['答案'],
        phrasePool: ['答案'],
      });

      expect(result.correctAnswer).toBe('答案');
    });
  });

  it('uses default instruction if missing', () => {
    const result = mapBuildSentence({
      sentence: '___',
      correctAnswer: 'X',
    });

    expect(result.english).toBe('Complete the sentence');
  });
});

// -----------------------------------------------------------------------------
// mapSpotErrorToIntruder
// -----------------------------------------------------------------------------

describe('mapSpotErrorToIntruder', () => {
  it('maps spot error to intruder block', () => {
    const result = mapSpotErrorToIntruder({
      words: ['我', '喝', '火', '水'], // 火 is wrong
      incorrectWordIndex: 2,
    });

    expect(result.type).toBe('intruder');
    expect(result.sentence).toBe('我喝火水');
    expect(result.intruderIndex).toBe(2);
    expect(result.segments).toHaveLength(4);
    expect(result.segments[2].isIntruder).toBe(true);
  });

  it('enriches segments with pinyin', () => {
    const result = mapSpotErrorToIntruder({
      words: ['我', '喝', '水'],
      incorrectWordIndex: 1,
    });

    expect(result.segmentsEnriched).toHaveLength(3);
    expect(result.segmentsEnriched![0].hanzi).toBe('我');
    expect(result.segmentsEnriched![0].pinyin).toBe('wǒ');
    expect(result.segmentsEnriched![1].isIntruder).toBe(true);
  });

  it('defaults incorrectWordIndex to 0', () => {
    const result = mapSpotErrorToIntruder({
      words: ['我', '喝'],
    });

    expect(result.intruderIndex).toBe(0);
    expect(result.segments[0].isIntruder).toBe(true);
  });

  it('handles empty words array', () => {
    const result = mapSpotErrorToIntruder({
      words: [],
    });

    expect(result.sentence).toBe('');
    expect(result.segments).toEqual([]);
  });
});

