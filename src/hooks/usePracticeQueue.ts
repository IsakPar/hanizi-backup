/**
 * usePracticeQueue Hook
 *
 * Builds practice queues from real curriculum vocabulary.
 * Supports different modes: learn, review, test, lesson, random.
 *
 * Features:
 * - Smart distractor selection (category/pinyin aware)
 * - Adaptive difficulty based on user performance
 * - 10% random variety to prevent pattern recognition
 * - Buffer results until session completes
 *
 * IMPORTANT: Call `commitSession()` when done to persist to Smart Layer.
 * If user exits early, buffered results are discarded automatically.
 */

import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { useMetrics } from '../context/MetricsContext';
import { useLessonContext } from '../context/LessonContext';
import {
  selectDistractors,
  estimateDifficulty,
  type DistractorDifficulty,
} from '../services/vocabulary/distractor-selection';
import type { PracticeResult, PracticeWord } from '../types/practice';
import type { R2Vocab } from '../services/content/types';

/** Buffered result for batch commit */
interface BufferedResult {
  targetId: string;
  correct: boolean;
  durationMs: number;
  attempts?: number;
  mode: 'flashcard' | 'quiz' | 'typing';
  selectedOption?: string;
}

// Fallback words when curriculum is empty
const FALLBACK_WORDS: PracticeWord[] = [
  {
    id: 'fallback-1',
    hanzi: '你好',
    pinyin: 'nǐ hǎo',
    meaning: 'Hello',
    options: ['Hello', 'Goodbye', 'Thank you', 'Sorry'],
  },
  {
    id: 'fallback-2',
    hanzi: '谢谢',
    pinyin: 'xiè xie',
    meaning: 'Thank you',
    options: ['Sorry', 'Thank you', 'Please', 'Goodbye'],
  },
];

/** Queue mode determines what words to practice */
export type QueueMode = 'learn' | 'review' | 'test' | 'lesson' | 'random';

interface UsePracticeQueueOptions {
  mode?: QueueMode;
  hskLevel?: number;
  lessonNumber?: number;
  currentLessonIndex?: number;
  maxItems?: number;
  /** Override difficulty for distractors */
  difficulty?: DistractorDifficulty;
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
  /** Current effective difficulty */
  effectiveDifficulty: DistractorDifficulty;
  /** Buffer a result (does NOT commit to Smart Layer yet) */
  recordResult: (result: PracticeResult) => void;
  /** Commit all buffered results to Smart Layer */
  commitSession: () => Promise<void>;
  /** Discard buffered results without committing */
  discardSession: () => void;
  /** Number of results in buffer */
  bufferedCount: number;
  skip: () => void;
  reset: () => void;
}

/**
 * Shuffle array using Fisher-Yates algorithm
 */
function shuffleArray<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function usePracticeQueue(options: UsePracticeQueueOptions = {}): UsePracticeQueueReturn {
  const {
    mode = 'learn',
    hskLevel = 1,
    lessonNumber,
    maxItems = 20,
    difficulty: overrideDifficulty,
  } = options;

  const {
    record,
    getWeakWords,
    getStrength,
    confusionPairs,
    insights,
  } = useMetrics();
  const { curriculum, loadCurriculum, isLoading: curriculumLoading } = useLessonContext();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFallback, setIsFallback] = useState(false);
  const [emptyReason, setEmptyReason] = useState<string | null>(null);
  const [bufferedCount, setBufferedCount] = useState(0);

  // Buffer for storing results until session completes
  const resultsBuffer = useRef<BufferedResult[]>([]);

  // Load curriculum on mount
  useEffect(() => {
    loadCurriculum(hskLevel);
  }, [hskLevel, loadCurriculum]);

  // Calculate effective difficulty based on user performance
  const effectiveDifficulty = useMemo((): DistractorDifficulty => {
    if (overrideDifficulty) return overrideDifficulty;

    // For test mode, always use adaptive
    if (mode === 'test') return 'adaptive';

    // For random mode, use easy (variety, not challenge)
    if (mode === 'random') return 'easy';

    // For learn mode, start easier
    if (mode === 'learn') return 'medium';

    // For review mode, adapt based on recent performance
    const recentAccuracy = (insights?.recentAccuracy ?? 70) / 100;
    if (recentAccuracy > 0.85) return 'hard';
    if (recentAccuracy < 0.5) return 'easy';
    return 'medium';
  }, [mode, overrideDifficulty, insights]);

  // Build confusion map for quick lookup
  const confusionMap = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const pair of confusionPairs || []) {
      const existing = map.get(pair.targetId) || [];
      existing.push(pair.confusedWithId);
      map.set(pair.targetId, existing);
    }
    return map;
  }, [confusionPairs]);

  /**
   * Transform R2Vocab to PracticeWord format with smart distractors
   */
  const vocabToPracticeWord = useCallback((
    vocab: R2Vocab,
    allVocab: R2Vocab[],
    wordDifficulty: DistractorDifficulty,
  ): PracticeWord => {
    // Get confusion pairs for this word
    const confusions = confusionMap.get(vocab.hanzi) || confusionMap.get(vocab.id) || [];

    // Select smart distractors
    const { distractors } = selectDistractors({
      target: vocab,
      pool: allVocab,
      count: 3,
      difficulty: wordDifficulty,
      confusionPairs: confusions,
      userAccuracy: (insights?.recentAccuracy ?? 70) / 100,
      addVariety: true, // 10% random for variety
    });

    // Build options: correct answer + distractors
    const options = shuffleArray([
      vocab.english,
      ...distractors.map(d => d.english),
    ]);

    return {
      id: vocab.id,
      hanzi: vocab.hanzi,
      pinyin: vocab.pinyin,
      meaning: vocab.english,
      options,
      sentence: vocab.exampleChinese,
      sentencePinyin: vocab.examplePinyin,
      sentenceMeaning: vocab.exampleEnglish,
    };
  }, [confusionMap, insights]);

  // Build the practice queue based on mode and curriculum
  const queue = useMemo((): PracticeWord[] => {
    const allVocab = curriculum?.vocabulary || [];

    // If no vocabulary, use fallback
    if (allVocab.length === 0) {
      setIsFallback(true);
      setEmptyReason('No vocabulary loaded');
      return FALLBACK_WORDS;
    }

    let selectedVocab: R2Vocab[] = [];

    switch (mode) {
      case 'lesson': {
        // Get vocabulary for a specific lesson
        if (lessonNumber !== undefined) {
          // Find the lesson and get its target vocabulary
          const allLessons = [
            ...(curriculum?.units.flatMap(u => u.lessons) || []),
            ...(curriculum?.ungroupedLessons || []),
          ];
          const lesson = allLessons.find(l => l.lessonNumber === lessonNumber);
          const targetHanzi = lesson?.targetVocabulary || [];

          // Filter vocabulary to only target words
          selectedVocab = allVocab.filter(v => targetHanzi.includes(v.hanzi));

          // TODO: When backend provides relatedVocabulary, include it here:
          // const relatedHanzi = lesson?.relatedVocabulary || [];
          // const relatedVocab = allVocab.filter(v => relatedHanzi.includes(v.hanzi));
          // selectedVocab = [...selectedVocab, ...relatedVocab];
        }

        if (selectedVocab.length === 0) {
          // Fallback to first N words
          selectedVocab = allVocab.slice(0, maxItems);
        }
        break;
      }

      case 'review': {
        // Get weak words from metrics
        const weakWordIds = getWeakWords(maxItems, 60);

        if (weakWordIds.length > 0) {
          // Find vocab items matching weak word IDs or hanzi
          selectedVocab = allVocab.filter(v =>
            weakWordIds.includes(v.id) || weakWordIds.includes(v.hanzi)
          );
        }

        if (selectedVocab.length === 0) {
          setEmptyReason('No weak words to review');
          // Fallback to random words
          selectedVocab = shuffleArray(allVocab).slice(0, maxItems);
        }
        break;
      }

      case 'test': {
        // Mix of all vocabulary, shuffled
        selectedVocab = shuffleArray(allVocab).slice(0, maxItems);
        break;
      }

      case 'random': {
        // Pure random mode - completely random selection with easy distractors
        selectedVocab = shuffleArray(allVocab).slice(0, maxItems);
        break;
      }

      case 'learn':
      default: {
        // For learn mode, prioritize new/unseen words
        // Sort by strength (lower strength = earlier in queue)
        const vocabWithStrength = allVocab.map(v => ({
          vocab: v,
          strength: getStrength(v.hanzi),
        }));

        // Sort: unseen (strength 0) first, then by strength ascending
        vocabWithStrength.sort((a, b) => {
          if (a.strength === 0 && b.strength !== 0) return -1;
          if (b.strength === 0 && a.strength !== 0) return 1;
          return a.strength - b.strength;
        });

        selectedVocab = vocabWithStrength.slice(0, maxItems).map(v => v.vocab);
        break;
      }
    }

    // Transform to PracticeWord format with smart distractors
    setIsFallback(false);
    setEmptyReason(null);

    return selectedVocab.map(v => {
      // Get word-specific difficulty if adaptive
      let wordDifficulty = effectiveDifficulty;
      if (effectiveDifficulty === 'adaptive') {
        const strength = getStrength(v.hanzi);
        const confusions = confusionMap.get(v.hanzi)?.length || 0;
        const accuracy = strength / 100; // Rough approximation
        wordDifficulty = estimateDifficulty(accuracy, (insights?.recentAccuracy ?? 70) / 100, confusions);
      }

      return vocabToPracticeWord(v, allVocab, wordDifficulty);
    });
  }, [
    curriculum,
    mode,
    lessonNumber,
    maxItems,
    getWeakWords,
    getStrength,
    effectiveDifficulty,
    vocabToPracticeWord,
    confusionMap,
    insights,
  ]);

  /**
   * Buffer a result locally (does NOT commit to Smart Layer)
   * Results are only persisted when commitSession() is called
   */
  const recordResult = useCallback((result: PracticeResult) => {
    const word = queue[currentIndex];
    if (!word) return;

    // Determine if correct based on result type
    const isCorrect = result.kind === 'mcq'
      ? result.attempts <= 3
      : result.correct;

    // Capture selected option for confusion tracking
    const selectedOption = result.kind === 'mcq' && !isCorrect
      ? result.selected
      : undefined;

    // Add to buffer
    resultsBuffer.current.push({
      targetId: word.hanzi, // Use hanzi as ID for metrics
      correct: isCorrect,
      durationMs: result.durationMs,
      attempts: result.kind === 'mcq' ? result.attempts : undefined,
      mode: result.kind === 'mcq' ? 'quiz' : result.kind,
      selectedOption,
    });

    setBufferedCount(resultsBuffer.current.length);

    // Move to next word
    setCurrentIndex(i => i + 1);
  }, [queue, currentIndex]);

  /**
   * Commit all buffered results to the Smart Layer
   * Call this when session completes successfully
   */
  const commitSession = useCallback(async () => {
    if (resultsBuffer.current.length === 0) return;

    // Commit each result to the Smart Layer
    for (const result of resultsBuffer.current) {
      await record({
        targetId: result.targetId,
        targetType: 'word',
        mode: result.mode,
        correct: result.correct,
        durationMs: result.durationMs,
        attempts: result.attempts,
        // Note: selectedOption tracked locally for confusion analysis but not stored in RecordInput
      });
    }

    // Clear buffer after committing
    resultsBuffer.current = [];
    setBufferedCount(0);

    if (__DEV__) {
      console.log('[usePracticeQueue] Session committed to Smart Layer');
    }
  }, [record]);

  /**
   * Discard all buffered results without committing
   * Call this when user exits early
   */
  const discardSession = useCallback(() => {
    const discardedCount = resultsBuffer.current.length;
    resultsBuffer.current = [];
    setBufferedCount(0);

    if (__DEV__ && discardedCount > 0) {
      console.log(`[usePracticeQueue] Discarded ${discardedCount} buffered results`);
    }
  }, []);

  const skip = useCallback(() => {
    setCurrentIndex(i => i + 1);
  }, []);

  const reset = useCallback(() => {
    setCurrentIndex(0);
    // Also clear buffer on reset
    resultsBuffer.current = [];
    setBufferedCount(0);
  }, []);

  const currentWord = queue[currentIndex];
  const isComplete = currentIndex >= queue.length && queue.length > 0;
  const progress = queue.length > 0 ? (currentIndex / queue.length) * 100 : 0;

  return {
    queue,
    currentIndex,
    currentWord,
    isLoading: curriculumLoading,
    isComplete,
    progress,
    isFallback,
    emptyReason,
    effectiveDifficulty,
    recordResult,
    commitSession,
    discardSession,
    bufferedCount,
    skip,
    reset,
  };
}
