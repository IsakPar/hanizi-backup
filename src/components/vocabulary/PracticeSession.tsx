/**
 * PracticeSession - Core practice orchestrator
 *
 * Manages the practice flow: header, current mode, completion.
 * Premium Chinese-inspired design.
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator, Text } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePracticeQueue, type QueueMode } from '../../hooks/usePracticeQueue';
import { usePracticeFeedback } from '../../hooks/usePracticeFeedback';
import { useAudio } from '../../services/audio';
import type { PracticeResult, FlashcardResult, McqResult, TypingResult } from '../../types/practice';
import { PracticeHeader } from './practice/PracticeHeader';
import { FlashcardMode } from './practice/FlashcardMode';
import { QuizMode } from './practice/QuizMode';
import { TypingMode } from './practice/TypingMode';
import { CelebrationScreen } from '../shared/CelebrationScreen';
import { ExitConfirmation } from './practice/ExitConfirmation';
import { PracticeSettings, type PracticeSettingsState } from './practice/PracticeSettings';
import { colors, typography, spacing } from '../../theme';

export type PracticeType = 'flashcards' | 'quiz' | 'typing';

interface PracticeSessionProps {
  mode: string;
  queueMode: QueueMode;
  practiceType: PracticeType;
  hskLevel: number;
  lessonNumber?: number;
  currentLessonIndex: number;
  onClose: () => void;
}

export function PracticeSession({
  mode,
  queueMode,
  practiceType,
  hskLevel,
  lessonNumber,
  currentLessonIndex,
  onClose,
}: PracticeSessionProps) {
  const insets = useSafeAreaInsets();
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const startTimeRef = useRef(Date.now());

  // Practice settings state
  const [settings, setSettings] = useState<PracticeSettingsState>({
    showPinyin: true,
    autoPlayAudio: false,
    hapticsEnabled: true,
    soundEnabled: false,
  });

  // Haptic/sound feedback
  const feedback = usePracticeFeedback({
    hapticsEnabled: settings.hapticsEnabled,
    soundEnabled: settings.soundEnabled,
  });

  // Audio playback
  const { playVocab, isPlaying, isLoading: isAudioLoading } = useAudio({ hskLevel });

  const {
    queue,
    currentIndex,
    currentWord,
    isLoading,
    isComplete,
    progress,
    isFallback,
    emptyReason,
    recordResult,
    commitSession,
    discardSession,
    reset,
  } = usePracticeQueue({
    mode: queueMode,
    hskLevel,
    lessonNumber,
    currentLessonIndex,
  });

  // Commit results when session completes
  useEffect(() => {
    if (isComplete) {
      commitSession();
    }
  }, [isComplete, commitSession]);

  // Play audio for current word
  const handlePlayAudio = useCallback(() => {
    if (currentWord?.hanzi) {
      playVocab(currentWord.hanzi);
    }
  }, [currentWord, playVocab]);

  // Auto-play audio when word changes (if setting enabled)
  useEffect(() => {
    if (settings.autoPlayAudio && currentWord?.hanzi && !isComplete) {
      playVocab(currentWord.hanzi);
    }
  }, [currentWord?.hanzi, settings.autoPlayAudio, isComplete, playVocab]);

  // Handle flashcard result (buffered, not committed yet)
  const handleFlashcardResult = useCallback((result: FlashcardResult) => {
    if (submitting) return;
    setSubmitting(true);

    if (result.correct) {
      setCorrectCount(c => c + 1);
      feedback.triggerSuccess();
    } else {
      feedback.triggerError();
    }
    recordResult(result);
    setSubmitting(false);
  }, [submitting, recordResult, feedback]);

  // Handle quiz result (buffered, not committed yet)
  const handleQuizResult = useCallback((result: McqResult) => {
    if (submitting) return;
    setSubmitting(true);

    if (result.attempts <= 3) {
      setCorrectCount(c => c + 1);
      feedback.triggerSuccess();
    } else {
      feedback.triggerError();
    }
    recordResult(result);
    setSubmitting(false);
  }, [submitting, recordResult, feedback]);

  // Handle typing result (buffered, not committed yet)
  const handleTypingResult = useCallback((result: TypingResult) => {
    if (submitting) return;
    setSubmitting(true);

    if (result.correct) {
      setCorrectCount(c => c + 1);
      feedback.triggerSuccess();
    } else {
      feedback.triggerError();
    }
    recordResult(result);
    setSubmitting(false);
  }, [submitting, recordResult, feedback]);

  // Close with confirmation - always confirm before leaving
  const handleClosePress = () => {
    if (!isComplete) {
      setShowExitConfirm(true);
    } else {
      onClose();
    }
  };

  // Handle confirmed exit - discard buffered results
  const handleConfirmExit = useCallback(() => {
    discardSession();
    onClose();
  }, [discardSession, onClose]);

  // Loading state
  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.vermilion} />
          <Text style={styles.loadingText}>Preparing your practice...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Empty queue state
  if (emptyReason) {
    return (
      <SafeAreaView style={styles.container}>
        <PracticeHeader progress={0} onClose={onClose} />
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📚</Text>
          <Text style={styles.emptyTitle}>No Words Available</Text>
          <Text style={styles.emptyText}>{emptyReason}</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Completion state
  if (isComplete) {
    const duration = Math.floor((Date.now() - startTimeRef.current) / 1000);
    const accuracy = queue.length > 0 ? Math.round((correctCount / queue.length) * 100) : 0;

    return (
      <CelebrationScreen
        wordsCompleted={queue.length}
        correctCount={correctCount}
        accuracy={accuracy}
        durationSeconds={duration}
        onContinue={onClose}
        onRetry={reset}
      />
    );
  }

  // Active practice
  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.headerWrapper}>
        <PracticeHeader
          progress={progress}
          onClose={handleClosePress}
          onSettings={() => setShowSettings(true)}
          isFallback={isFallback}
        />
      </View>

      <View style={styles.content}>
        {practiceType === 'flashcards' && currentWord && (
          <FlashcardMode
            word={currentWord}
            onResult={handleFlashcardResult}
            showPinyin={settings.showPinyin}
            onPlayAudio={handlePlayAudio}
            isAudioPlaying={isPlaying}
            isAudioLoading={isAudioLoading}
          />
        )}

        {practiceType === 'quiz' && currentWord && (
          <QuizMode
            word={currentWord}
            onResult={handleQuizResult}
            showPinyin={settings.showPinyin}
            onPlayAudio={handlePlayAudio}
            isAudioPlaying={isPlaying}
            isAudioLoading={isAudioLoading}
          />
        )}

        {practiceType === 'typing' && currentWord && (
          <TypingMode
            word={currentWord}
            onResult={handleTypingResult}
            onPlayAudio={handlePlayAudio}
            isAudioPlaying={isPlaying}
            isAudioLoading={isAudioLoading}
          />
        )}
      </View>

      {/* Exit confirmation modal */}
      <ExitConfirmation
        visible={showExitConfirm}
        onCancel={() => setShowExitConfirm(false)}
        onConfirm={handleConfirmExit}
        wordsCompleted={currentIndex}
      />

      {/* Settings modal */}
      <PracticeSettings
        visible={showSettings}
        settings={settings}
        onSettingsChange={setSettings}
        onClose={() => setShowSettings(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerWrapper: {
    paddingTop: spacing.sm,
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  loadingText: {
    ...typography.secondary,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    ...typography.h2,
    marginBottom: spacing.sm,
  },
  emptyText: {
    ...typography.secondary,
    textAlign: 'center',
  },
});
