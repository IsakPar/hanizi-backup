/**
 * usePracticeQueue Hook (Mock Version)
 *
 * Simplified version with sample data for the mock app.
 * The real version will be integrated from production later.
 */

import { useState, useCallback } from 'react';
import { useMetrics } from '../context/MetricsContext';
import type { PracticeResult, PracticeWord } from '../types/practice';

// Sample words for mock practice
const SAMPLE_WORDS: PracticeWord[] = [
  {
    id: 'word-1',
    hanzi: '你好',
    pinyin: 'nǐ hǎo',
    meaning: 'Hello',
    options: ['Hello', 'Goodbye', 'Thank you', 'Sorry'],
    sentence: '你好，很高兴见到你。',
    sentencePinyin: 'Nǐ hǎo, hěn gāoxìng jiàn dào nǐ.',
    sentenceMeaning: 'Hello, nice to meet you.'
  },
  {
    id: 'word-2',
    hanzi: '谢谢',
    pinyin: 'xiè xie',
    meaning: 'Thank you',
    options: ['Sorry', 'Thank you', 'Please', 'Excuse me'],
    sentence: '谢谢你的帮助。',
    sentencePinyin: 'Xièxie nǐ de bāngzhù.',
    sentenceMeaning: 'Thank you for your help.'
  },
  {
    id: 'word-3',
    hanzi: '再见',
    pinyin: 'zài jiàn',
    meaning: 'Goodbye',
    options: ['Hello', 'Good morning', 'Goodbye', 'Good night'],
    sentence: '再见，明天见。',
    sentencePinyin: 'Zàijiàn, míngtiān jiàn.',
    sentenceMeaning: 'Goodbye, see you tomorrow.'
  },
  {
    id: 'word-4',
    hanzi: '学习',
    pinyin: 'xué xí',
    meaning: 'To study',
    options: ['To eat', 'To study', 'To sleep', 'To work'],
    sentence: '我每天学习中文。',
    sentencePinyin: 'Wǒ měitiān xuéxí zhōngwén.',
    sentenceMeaning: 'I study Chinese every day.'
  },
  {
    id: 'word-5',
    hanzi: '朋友',
    pinyin: 'péng you',
    meaning: 'Friend',
    options: ['Family', 'Friend', 'Teacher', 'Student'],
    sentence: '他是我的好朋友。',
    sentencePinyin: 'Tā shì wǒ de hǎo péngyou.',
    sentenceMeaning: 'He is my good friend.'
  },
  {
    id: 'word-6',
    hanzi: '中国',
    pinyin: 'zhōng guó',
    meaning: 'China',
    options: ['Japan', 'Korea', 'China', 'America'],
    sentence: '我想去中国旅行。',
    sentencePinyin: 'Wǒ xiǎng qù zhōngguó lǚxíng.',
    sentenceMeaning: 'I want to travel to China.'
  },
];

/** Queue mode determines what words to practice */
export type QueueMode = 'learn' | 'review' | 'test' | 'lesson';

interface UsePracticeQueueOptions {
  mode?: QueueMode;
  hskLevel?: number;
  lessonNumber?: number;
  currentLessonIndex?: number;
  maxItems?: number;
}

interface UsePracticeQueueReturn {
  queue: PracticeWord[];
  currentIndex: number;
  currentWord: PracticeWord | undefined;
  isLoading: boolean;
  isComplete: boolean;
  progress: number;
  isFallback: boolean;
  emptyReason: string | null;
  recordResult: (result: PracticeResult) => Promise<void>;
  skip: () => void;
  reset: () => void;
}

export function usePracticeQueue(options: UsePracticeQueueOptions = {}): UsePracticeQueueReturn {
  const { mode = 'learn' } = options;
  const { record } = useMetrics();

  const [queue] = useState<PracticeWord[]>(SAMPLE_WORDS);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading] = useState(false);

  const recordResult = useCallback(async (result: PracticeResult) => {
    const word = queue[currentIndex];
    if (!word) return;

    // Record to metrics
    const isCorrect = result.kind === 'mcq'
      ? result.attempts <= 3
      : result.correct;

    await record({
      targetId: word.id,
      targetType: 'word',
      mode: result.kind === 'mcq' ? 'quiz' : result.kind,
      correct: isCorrect,
      durationMs: result.durationMs,
      attempts: result.kind === 'mcq' ? result.attempts : undefined,
    });

    // Move to next word
    setCurrentIndex(i => i + 1);
  }, [queue, currentIndex, record]);

  const skip = useCallback(() => {
    setCurrentIndex(i => i + 1);
  }, []);

  const reset = useCallback(() => {
    setCurrentIndex(0);
  }, []);

  const currentWord = queue[currentIndex];
  const isComplete = currentIndex >= queue.length && queue.length > 0;
  const progress = queue.length > 0 ? (currentIndex / queue.length) * 100 : 0;

  return {
    queue,
    currentIndex,
    currentWord,
    isLoading,
    isComplete,
    progress,
    isFallback: true, // Always fallback in mock
    emptyReason: null,
    recordResult,
    skip,
    reset,
  };
}
