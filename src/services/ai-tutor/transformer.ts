/**
 * AI Tutor Transformer
 *
 * Transforms backend TutorLesson format into mobile LessonBlock[] format.
 * This is the bridge between AI-generated content and the existing lesson renderer.
 */

import type {
  TutorLesson,
  TutorExercise,
  ReadingContent,
  MultipleChoiceExercise,
  DragSentenceExercise,
  SpotErrorExercise,
  BuildSentenceExercise,
  ReadCompExercise,
} from './types';

import type {
  LessonBlock,
  ReadingBlockContent,
  QuizBlockContent,
  DragSentenceBlockContent,
  IntruderBlockContent,
  BuildSentenceBlockContent,
  HeroBlockContent,
  SummaryBlockContent,
} from '../../types/lesson';

// ═══════════════════════════════════════════════════════════════════════════
// MAIN TRANSFORMER
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Transform a TutorLesson into an array of LessonBlocks
 */
export function transformTutorLesson(lesson: TutorLesson): LessonBlock[] {
  const blocks: LessonBlock[] = [];

  // 1. Hero block (intro)
  blocks.push(createHeroBlock(lesson));

  // 2. Reading passage block
  blocks.push(transformReadingContent(lesson.reading));

  // 3. Transform each exercise
  for (const exercise of lesson.exercises) {
    const block = transformExercise(exercise);
    if (block) {
      blocks.push(block);
    }
  }

  // 4. Summary block (outro)
  blocks.push(createSummaryBlock(lesson));

  return blocks;
}

// ═══════════════════════════════════════════════════════════════════════════
// HERO & SUMMARY BLOCKS
// ═══════════════════════════════════════════════════════════════════════════

function createHeroBlock(lesson: TutorLesson): HeroBlockContent {
  // Generate a title from focus words or reading content
  const focusWordsPreview = lesson.input.focusWords.slice(0, 3).join('、');
  
  return {
    id: `${lesson.id}-hero`,
    type: 'hero',
    title: `AI Lesson`,
    subtitle: `Focus: ${focusWordsPreview}`,
    theme: 'calm_evening',
  };
}

function createSummaryBlock(lesson: TutorLesson): SummaryBlockContent {
  return {
    id: `${lesson.id}-summary`,
    type: 'summary',
    xpEarned: 15 + lesson.exercises.length * 5, // Base XP + per exercise
    repairedWords: lesson.input.focusWords.map(word => ({
      hanzi: word,
      pinyin: '', // Will be enriched by compiler
    })),
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// READING CONTENT → READING BLOCK
// ═══════════════════════════════════════════════════════════════════════════

function transformReadingContent(reading: ReadingContent): ReadingBlockContent {
  return {
    id: reading.id,
    type: 'reading',
    title: 'Reading',
    content: reading.chinese,
    segmentedContent: reading.sentences.map(s => ({
      hanzi: s.chinese,
      pinyin: s.pinyin,
      translation: s.english,
      // audioUrl will be resolved from word audio
    })),
    pinyinMap: buildPinyinMap(reading),
  };
}

/**
 * Build a hanzi → pinyin lookup map for tap-to-hear functionality
 */
function buildPinyinMap(reading: ReadingContent): Record<string, string> {
  const map: Record<string, string> = {};

  // Extract from sentences
  for (const sentence of reading.sentences) {
    // Simple character-by-character extraction
    // In production, this would use proper segmentation
    const chars = sentence.chinese.split('');
    const pinyinParts = sentence.pinyin.split(/\s+/);

    // Best effort mapping (won't be perfect for multi-char words)
    chars.forEach((char, i) => {
      if (pinyinParts[i] && !map[char]) {
        map[char] = pinyinParts[i];
      }
    });
  }

  return map;
}

// ═══════════════════════════════════════════════════════════════════════════
// EXERCISE → BLOCK TRANSFORMERS
// ═══════════════════════════════════════════════════════════════════════════

function transformExercise(exercise: TutorExercise): LessonBlock | null {
  switch (exercise.type) {
    case 'multiple_choice':
      return transformMultipleChoice(exercise);
    case 'drag_sentence':
      return transformDragSentence(exercise);
    case 'spot_error':
      return transformSpotError(exercise);
    case 'build_sentence':
      return transformBuildSentence(exercise);
    case 'read_comp':
      return transformReadComp(exercise);
    default:
      if (__DEV__) {
        console.warn(`[Transformer] Unknown exercise type: ${(exercise as TutorExercise).type}`);
      }
      return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Multiple Choice → Quiz Block
// ─────────────────────────────────────────────────────────────────────────────

function transformMultipleChoice(exercise: MultipleChoiceExercise): QuizBlockContent {
  const correctOption = exercise.options.find(o => o.id === exercise.correctOptionId);

  return {
    id: exercise.id,
    type: 'quiz',
    question: exercise.question.chinese,
    questionPinyin: exercise.question.pinyin,
    options: exercise.options.map(o => o.chinese),
    correctAnswer: correctOption?.chinese || exercise.options[0].chinese,
    explanation: exercise.question.english,
    testingSkill: 'vocab',
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Drag Sentence → Drag Sentence Block
// ─────────────────────────────────────────────────────────────────────────────

function transformDragSentence(exercise: DragSentenceExercise): DragSentenceBlockContent {
  // Sort by correct position to get the answer
  const sortedWords = [...exercise.shuffledWords].sort(
    (a, b) => a.correctPosition - b.correctPosition
  );
  const correctOrder = sortedWords.map(w => w.chinese);

  return {
    id: exercise.id,
    type: 'drag_sentence',
    english: exercise.targetSentence.english,
    segments: exercise.shuffledWords.map(w => w.chinese),
    segmentsEnriched: exercise.shuffledWords.map(w => ({
      hanzi: w.chinese,
      pinyin: w.pinyin,
    })),
    correctOrder,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Spot Error → Intruder Block
// ─────────────────────────────────────────────────────────────────────────────

function transformSpotError(exercise: SpotErrorExercise): IntruderBlockContent {
  return {
    id: exercise.id,
    type: 'intruder',
    sentence: exercise.sentence.chinese,
    segments: exercise.words.map(w => ({
      text: w.chinese,
      isIntruder: w.isError,
    })),
    segmentsEnriched: exercise.words.map(w => ({
      hanzi: w.chinese,
      isIntruder: w.isError,
    })),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Build Sentence → Build Sentence Block
// ─────────────────────────────────────────────────────────────────────────────

function transformBuildSentence(exercise: BuildSentenceExercise): BuildSentenceBlockContent {
  // The expected answer becomes the sentence with a blank
  // Available words become the options
  const expectedChars = exercise.expectedAnswer.chinese;

  // Find where to put the blank (use first available word as the blank)
  // This is a simplification - real implementation might be smarter
  const blankWord = exercise.availableWords[0]?.chinese || '';
  const sentenceParts = expectedChars.includes(blankWord)
    ? expectedChars.split(blankWord)
    : [expectedChars, ''];

  return {
    id: exercise.id,
    type: 'build_sentence',
    sentenceParts,
    sentencePartsEnriched: sentenceParts.map(part => ({
      hanzi: part,
    })),
    options: exercise.availableWords.map(w => w.chinese),
    optionsEnriched: exercise.availableWords.map(w => ({
      hanzi: w.chinese,
      pinyin: w.pinyin,
    })),
    correctAnswer: blankWord,
    english: exercise.prompt.english,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Read Comp → Quiz Block (with passage context)
// ─────────────────────────────────────────────────────────────────────────────

function transformReadComp(exercise: ReadCompExercise): QuizBlockContent {
  const correctOption = exercise.options.find(o => o.id === exercise.correctOptionId);

  return {
    id: exercise.id,
    type: 'quiz',
    question: `${exercise.passage.chinese}\n\n${exercise.question.chinese}`,
    questionPinyin: exercise.question.pinyin,
    options: exercise.options.map(o => o.chinese),
    correctAnswer: correctOption?.chinese || exercise.options[0].chinese,
    explanation: exercise.question.english,
    testingSkill: 'reading_comprehension',
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Extract all unique hanzi characters from a lesson for audio preloading
 */
export function extractAllHanzi(lesson: TutorLesson): string[] {
  const hanziSet = new Set<string>();

  // From reading
  const addChars = (text: string) => {
    for (const char of text) {
      if (isHanzi(char)) {
        hanziSet.add(char);
      }
    }
  };

  addChars(lesson.reading.chinese);
  for (const sentence of lesson.reading.sentences) {
    addChars(sentence.chinese);
  }

  // From exercises
  for (const exercise of lesson.exercises) {
    switch (exercise.type) {
      case 'multiple_choice':
        addChars(exercise.question.chinese);
        exercise.options.forEach(o => addChars(o.chinese));
        break;
      case 'drag_sentence':
        addChars(exercise.targetSentence.chinese);
        exercise.shuffledWords.forEach(w => addChars(w.chinese));
        break;
      case 'spot_error':
        addChars(exercise.sentence.chinese);
        exercise.words.forEach(w => addChars(w.chinese));
        break;
      case 'build_sentence':
        addChars(exercise.expectedAnswer.chinese);
        exercise.availableWords.forEach(w => addChars(w.chinese));
        break;
      case 'read_comp':
        addChars(exercise.passage.chinese);
        addChars(exercise.question.chinese);
        exercise.options.forEach(o => addChars(o.chinese));
        break;
    }
  }

  return Array.from(hanziSet);
}

/**
 * Check if a character is a Chinese character
 */
function isHanzi(char: string): boolean {
  const code = char.charCodeAt(0);
  // CJK Unified Ideographs range
  return code >= 0x4e00 && code <= 0x9fff;
}

/**
 * Extract all words (multi-character) from a lesson
 * Used for vocabulary enrichment
 */
export function extractAllWords(lesson: TutorLesson): string[] {
  const words = new Set<string>();

  // Focus words are definitely words
  lesson.input.focusWords.forEach(w => words.add(w));

  // From exercises that have explicit words
  for (const exercise of lesson.exercises) {
    switch (exercise.type) {
      case 'drag_sentence':
        exercise.shuffledWords.forEach(w => words.add(w.chinese));
        break;
      case 'spot_error':
        exercise.words.forEach(w => words.add(w.chinese));
        break;
      case 'build_sentence':
        exercise.availableWords.forEach(w => words.add(w.chinese));
        break;
      case 'multiple_choice':
        exercise.options.forEach(o => words.add(o.chinese));
        break;
    }
  }

  return Array.from(words);
}
