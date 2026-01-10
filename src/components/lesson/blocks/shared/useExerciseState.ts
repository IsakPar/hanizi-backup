/**
 * useExerciseState
 *
 * Shared hook for exercise block state management.
 * Handles correct/wrong state, attempts tracking, and result submission.
 */

import { useState, useCallback } from 'react';
import * as Haptics from 'expo-haptics';
import { BlockResult } from '../../../../types/lesson';

interface UseExerciseStateOptions {
  onNext: (result?: BlockResult) => void;
  successDelay?: number;
}

interface ExerciseState {
  isCorrect: boolean;
  isWrong: boolean;
  attempts: number;
  startTime: number;
}

interface ExerciseActions {
  markCorrect: () => void;
  markWrong: () => void;
  reset: () => void;
  submitResult: (correct: boolean) => void;
}

export function useExerciseState({
  onNext,
  successDelay = 1200,
}: UseExerciseStateOptions): ExerciseState & ExerciseActions {
  const [isCorrect, setIsCorrect] = useState(false);
  const [isWrong, setIsWrong] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [startTime] = useState(Date.now());

  const markCorrect = useCallback(() => {
    setAttempts(prev => prev + 1);
    setIsCorrect(true);
    setIsWrong(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    setTimeout(() => {
      onNext({
        correct: true,
        durationMs: Date.now() - startTime,
        attempts: attempts + 1,
      });
    }, successDelay);
  }, [onNext, startTime, attempts, successDelay]);

  const markWrong = useCallback(() => {
    setAttempts(prev => prev + 1);
    setIsWrong(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  }, []);

  const reset = useCallback(() => {
    setIsWrong(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, []);

  const submitResult = useCallback((correct: boolean) => {
    onNext({
      correct,
      durationMs: Date.now() - startTime,
      attempts,
    });
  }, [onNext, startTime, attempts]);

  return {
    isCorrect,
    isWrong,
    attempts,
    startTime,
    markCorrect,
    markWrong,
    reset,
    submitResult,
  };
}
