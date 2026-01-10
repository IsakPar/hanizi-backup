/**
 * Exercise Block Mappers
 *
 * Maps exercise (testable) blocks:
 * - exercise_multiple_choice → quiz
 * - reading_comprehension → quiz[]
 * - exercise_drag_sentence → drag_sentence
 * - exercise_build_sentence → build_sentence
 * - exercise_spot_error → intruder
 */

import type {
  QuizBlockContent,
  DragSentenceBlockContent,
  BuildSentenceBlockContent,
  IntruderBlockContent,
} from '../../../types/lesson';
import { generateBlockId } from './utils';
import { resolveAudioUrl, getVocabPinyin } from './context';

export function mapMultipleChoiceToQuiz(content: Record<string, unknown>): QuizBlockContent {
  const options = ((content.options || []) as unknown[]).map((opt) =>
    typeof opt === 'string' ? opt : ((opt as Record<string, unknown>).text || '') as string
  );

  const correctOption = ((content.options || []) as Record<string, unknown>[]).find((opt) =>
    typeof opt !== 'string' && opt.isCorrect
  );
  const correctAnswer = correctOption
    ? (typeof correctOption === 'string' ? correctOption : (correctOption.text || '') as string)
    : options[0] || '';

  let question = (content.question || 'Choose the correct answer') as string;
  if (content.questionHanzi) {
    question = `${content.questionHanzi}\n${question}`;
  }

  let audioUrl: string | undefined;
  const rawAudioUrl = content.questionAudioUrl ||
    (correctOption as Record<string, unknown> | undefined)?.audioUrl ||
    content.audioUrl;
  if (rawAudioUrl) {
    audioUrl = resolveAudioUrl(rawAudioUrl as string);
  }

  return {
    id: generateBlockId(),
    type: 'quiz',
    question,
    questionPinyin: content.questionPinyin as string | undefined,
    options,
    correctAnswer,
    explanation: content.explanation as string | undefined,
    audioUrl,
  };
}

export function mapReadingComprehensionToQuizzes(content: Record<string, unknown>): QuizBlockContent[] {
  const questions = (content.questions || []) as Record<string, unknown>[];
  const testingSkill = (content.testingSkill || 'reading_comprehension') as string;

  return questions.map((q) => {
    const choices = (q.choices || []) as unknown[];
    const options = choices.map((c) =>
      typeof c === 'string' ? c : ((c as Record<string, unknown>).text || '') as string
    );

    const correctChoice = choices.find((c) =>
      typeof c !== 'string' && (c as Record<string, unknown>).isCorrect
    );
    const correctAnswer = correctChoice
      ? (typeof correctChoice === 'string' ? correctChoice : ((correctChoice as Record<string, unknown>).text || '') as string)
      : options[0] || '';

    return {
      id: generateBlockId(),
      type: 'quiz' as const,
      question: (q.question || 'Answer the question') as string,
      options,
      correctAnswer,
      testingSkill: testingSkill as 'reading_comprehension',
    };
  });
}

export function mapDragSentence(content: Record<string, unknown>): DragSentenceBlockContent {
  const wordPool = (content.wordPool || []) as string[];

  const segmentsEnriched = wordPool.map((hanzi) => ({
    hanzi,
    pinyin: getVocabPinyin(hanzi),
  }));

  return {
    id: generateBlockId(),
    type: 'drag_sentence',
    english: (content.instruction || 'Put the words in order') as string,
    segments: wordPool,
    segmentsEnriched,
    correctOrder: (content.correctOrder || []) as string[],
    audioUrl: content.audioUrl ? resolveAudioUrl(content.audioUrl as string) : undefined,
  };
}

export function mapBuildSentence(content: Record<string, unknown>): BuildSentenceBlockContent {
  let sentenceParts: string[] = [];
  let correctAnswer = '';
  let options: string[] = [];

  // Handle new format
  if (content.sentence && content.correctAnswer) {
    sentenceParts = (content.sentence as string).split('___');
    correctAnswer = content.correctAnswer as string;
    options = [correctAnswer, ...((content.distractors || []) as string[])].filter(Boolean);
  }
  // Handle legacy slots format
  else if ((content.slots as unknown[])?.length) {
    const parts: string[] = [];
    let currentPart = '';

    for (const slot of content.slots as Record<string, unknown>[]) {
      if (slot.isFixed && slot.content) {
        currentPart += slot.content as string;
      } else {
        parts.push(currentPart);
        currentPart = '';
      }
    }
    parts.push(currentPart);

    sentenceParts = parts;
    correctAnswer = (content.correctAnswer || ((content.correctSentence as string[] | undefined)?.[0] || '')) as string;
    options = (content.phrasePool || []) as string[];
  }

  const shuffledOptions = [...options].sort(() => Math.random() - 0.5);

  const sentencePartsEnriched = sentenceParts.map((part) => ({
    hanzi: part,
    pinyin: part ? getVocabPinyin(part) || part.split('').map(c => getVocabPinyin(c) || '').join(' ') : '',
  }));

  const optionsEnriched = shuffledOptions.map((hanzi) => ({
    hanzi,
    pinyin: getVocabPinyin(hanzi),
  }));

  return {
    id: generateBlockId(),
    type: 'build_sentence',
    sentenceParts,
    sentencePartsEnriched,
    options: shuffledOptions,
    optionsEnriched,
    correctAnswer,
    english: (content.instruction || 'Complete the sentence') as string,
    audioUrl: content.audioUrl ? resolveAudioUrl(content.audioUrl as string) : undefined,
  };
}

export function mapSpotErrorToIntruder(content: Record<string, unknown>): IntruderBlockContent {
  const words = (content.words || []) as string[];
  const incorrectIndex = (content.incorrectWordIndex ?? 0) as number;

  const segments = words.map((word, index) => ({
    text: word,
    isIntruder: index === incorrectIndex,
  }));

  const segmentsEnriched = words.map((word, index) => ({
    hanzi: word,
    pinyin: getVocabPinyin(word),
    isIntruder: index === incorrectIndex,
  }));

  return {
    id: generateBlockId(),
    type: 'intruder',
    sentence: words.join(''),
    intruderIndex: incorrectIndex,
    segments,
    segmentsEnriched,
  };
}

