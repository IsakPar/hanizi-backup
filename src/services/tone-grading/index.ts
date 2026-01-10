/**
 * Tone Grading Service
 *
 * 100% on-device Mandarin tone analysis for pronunciation practice.
 *
 * Features:
 * - Single syllable grading
 * - Multi-syllable word grading
 * - Full sentence grading
 * - Tone sandhi support
 * - Visual pitch contour data
 * - Detailed feedback generation
 *
 * @example
 * ```typescript
 * import { ToneGrading } from '@/services/tone-grading';
 *
 * // Grade a single syllable
 * const result = await ToneGrading.gradeSyllable({
 *   audioUri: 'file:///path/to/recording.wav',
 *   character: '好',
 *   expectedTone: 3,
 *   pinyin: 'hǎo',
 * });
 *
 * console.log(result.score);    // 85
 * console.log(result.feedback); // "Good dipping tone. Try going lower in the middle."
 *
 * // Grade a word
 * const wordResult = await ToneGrading.gradeWord({
 *   audioUri: 'file:///path/to/nihao.wav',
 *   characters: '你好',
 *   pinyinWithTones: ['nǐ', 'hǎo'],
 * });
 *
 * console.log(wordResult.summary); // "2/2 tones correct"
 *
 * // Grade a sentence
 * const sentenceResult = await ToneGrading.gradeSentence({
 *   audioUri: 'file:///path/to/sentence.wav',
 *   characters: '你好吗',
 *   pinyinWithTones: ['nǐ', 'hǎo', 'ma'],
 * });
 * ```
 */

// Re-export types
export type {
  ToneNumber,
  Grade,
  SyllableResult,
  ToneGradingResult,
  GradeSyllableParams,
  GradeWordParams,
  GradeSentenceParams,
  SegmentationConfidence,
  PitchContour,
  AudioSegment,
} from './types';

// Import grading functions
import {
  gradeSyllable,
  gradeWord,
  gradeSentence,
  validateAudioFile,
  getAudioDuration,
} from './grader';

// Import utilities for advanced usage
import { getToneDescription, getToneChineseName, applySandhiRules } from './templates';
import { resampleContour } from './dtw';

// ═══════════════════════════════════════════════════════════════════════════
// MAIN API
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Tone Grading Service
 *
 * Main entry point for all tone grading operations.
 * All methods are 100% on-device with no network calls.
 */
export const ToneGrading = {
  /**
   * Grade a single syllable
   *
   * @param params - Grading parameters
   * @returns Syllable result with score, detected tone, and feedback
   */
  gradeSyllable,

  /**
   * Grade a multi-syllable word
   *
   * @param params - Grading parameters
   * @returns Full grading result with per-syllable breakdown
   */
  gradeWord,

  /**
   * Grade a full sentence
   *
   * @param params - Grading parameters
   * @returns Full grading result with per-syllable breakdown
   */
  gradeSentence,

  /**
   * Validate that an audio file exists and can be read
   *
   * @param audioUri - Path to audio file
   * @returns true if file is valid
   */
  validateAudioFile,

  /**
   * Get the duration of an audio file in milliseconds
   *
   * @param audioUri - Path to audio file
   * @returns Duration in milliseconds
   */
  getAudioDuration,

  // ═══════════════════════════════════════════════════════════════════════════
  // UTILITIES
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Get human-readable description for a tone number
   *
   * @param tone - Tone number (1-5)
   * @returns Description like "high and flat"
   */
  getToneDescription,

  /**
   * Get Chinese name for a tone
   *
   * @param tone - Tone number (1-5)
   * @returns Chinese name like "阴平"
   */
  getToneChineseName,

  /**
   * Apply tone sandhi rules to get acceptable tones per position
   *
   * @param characters - Array of characters
   * @param expectedTones - Array of expected tones
   * @returns Array of acceptable tone arrays per position
   */
  applySandhiRules,

  /**
   * Resample a pitch contour to a target length
   * Useful for visualization normalization
   *
   * @param contour - Input pitch contour
   * @param targetLength - Desired output length
   * @returns Resampled contour
   */
  resampleContour,
};

// Default export
export default ToneGrading;

// ═══════════════════════════════════════════════════════════════════════════
// REACT HOOK (Optional)
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useCallback } from 'react';
import type { ToneGradingResult, SyllableResult } from './types';

interface UseToneGradingState {
  isGrading: boolean;
  result: ToneGradingResult | SyllableResult | null;
  error: string | null;
}

interface UseToneGradingReturn extends UseToneGradingState {
  gradeSyllable: (params: Parameters<typeof gradeSyllable>[0]) => Promise<SyllableResult | null>;
  gradeWord: (params: Parameters<typeof gradeWord>[0]) => Promise<ToneGradingResult | null>;
  gradeSentence: (params: Parameters<typeof gradeSentence>[0]) => Promise<ToneGradingResult | null>;
  reset: () => void;
}

/**
 * React hook for tone grading with loading state management
 *
 * @example
 * ```tsx
 * function PracticeScreen() {
 *   const { isGrading, result, error, gradeWord, reset } = useToneGrading();
 *
 *   const handleRecordingComplete = async (audioUri: string) => {
 *     await gradeWord({
 *       audioUri,
 *       characters: '你好',
 *       pinyinWithTones: ['nǐ', 'hǎo'],
 *     });
 *   };
 *
 *   if (isGrading) return <ActivityIndicator />;
 *   if (result) return <ToneResult result={result} onDismiss={reset} />;
 *   // ...
 * }
 * ```
 */
export function useToneGrading(): UseToneGradingReturn {
  const [state, setState] = useState<UseToneGradingState>({
    isGrading: false,
    result: null,
    error: null,
  });

  const handleGradeSyllable = useCallback(
    async (params: Parameters<typeof gradeSyllable>[0]) => {
      setState({ isGrading: true, result: null, error: null });
      try {
        const result = await gradeSyllable(params);
        setState({ isGrading: false, result, error: null });
        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Grading failed';
        setState({ isGrading: false, result: null, error: message });
        return null;
      }
    },
    []
  );

  const handleGradeWord = useCallback(
    async (params: Parameters<typeof gradeWord>[0]) => {
      setState({ isGrading: true, result: null, error: null });
      try {
        const result = await gradeWord(params);
        setState({ isGrading: false, result, error: null });
        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Grading failed';
        setState({ isGrading: false, result: null, error: message });
        return null;
      }
    },
    []
  );

  const handleGradeSentence = useCallback(
    async (params: Parameters<typeof gradeSentence>[0]) => {
      setState({ isGrading: true, result: null, error: null });
      try {
        const result = await gradeSentence(params);
        setState({ isGrading: false, result, error: null });
        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Grading failed';
        setState({ isGrading: false, result: null, error: message });
        return null;
      }
    },
    []
  );

  const reset = useCallback(() => {
    setState({ isGrading: false, result: null, error: null });
  }, []);

  return {
    ...state,
    gradeSyllable: handleGradeSyllable,
    gradeWord: handleGradeWord,
    gradeSentence: handleGradeSentence,
    reset,
  };
}
