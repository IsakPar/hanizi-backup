/**
 * LessonRenderer
 *
 * Core lesson navigation and block rendering.
 * Handles progress tracking, block switching, and exit confirmation.
 */

import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Settings } from 'lucide-react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { LessonBackground } from './LessonBackground';
import { LessonSettings, LessonSettingsState, defaultLessonSettings, loadLessonSettings, saveLessonSettings } from './LessonSettings';
import { LessonData, LessonBlock, BlockResult, SummaryBlockContent } from '../../types/lesson';
import { addXPDirectly, weightedScoreToXP } from '../../hooks/useXP';
import { useLessonTracking } from '../../hooks/useLessonTracking';
import { colors, spacing, shadows } from '../../theme';

// Import block components
import { HeroBlock } from './blocks/HeroBlock';
import { VocabularyBlock } from './blocks/VocabularyBlock';
import { QuizBlock } from './blocks/QuizBlock';
import { ExplainBlock } from './blocks/ExplainBlock';
import { TipBlock } from './blocks/TipBlock';
import { PatternBlock } from './blocks/PatternBlock';
import { DialogueBlock } from './blocks/DialogueBlock';
import { ReadingBlock } from './blocks/ReadingBlock';
import { SummaryBlock } from './blocks/SummaryBlock';
import { DragSentenceBlock } from './blocks/DragSentenceBlock';
import { BuildSentenceBlock } from './blocks/BuildSentenceBlock';
import { IntruderBlock } from './blocks/IntruderBlock';
import { FillBlankBlock } from './blocks/FillBlankBlock';
import { GrammarBlock } from './blocks/GrammarBlock';
import { MatchBlock } from './blocks/MatchBlock';
import { TranslationBlock } from './blocks/TranslationBlock';
import { ScrambleBlock } from './blocks/ScrambleBlock';
import { ListeningBlock } from './blocks/ListeningBlock';
import { SpeakingBlock } from './blocks/SpeakingBlock';
import { SpeechPracticeV2Block } from './blocks/SpeechPracticeV2Block';

// Placeholder for unimplemented blocks
function PlaceholderBlock({ type, onNext }: { type: string; onNext: () => void }) {
  return (
    <View style={styles.placeholderContainer}>
      <Text style={styles.placeholderTitle}>🚧 {type}</Text>
      <Text style={styles.placeholderText}>Block not yet implemented</Text>
      <TouchableOpacity style={styles.placeholderButton} onPress={onNext}>
        <Text style={styles.placeholderButtonText}>Skip →</Text>
      </TouchableOpacity>
    </View>
  );
}

interface LessonRendererProps {
  lesson: LessonData;
  onExit: () => void;
  onComplete?: () => void;
}

export function LessonRenderer({ lesson, onExit, onComplete }: LessonRendererProps) {
  const insets = useSafeAreaInsets();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [settings, setSettings] = useState<LessonSettingsState>(defaultLessonSettings);
  const blockStartTime = useRef<number>(Date.now());

  // Smart Layer tracking
  const { startLesson, recordBlockResult, completeLesson, isInteractiveBlock } = useLessonTracking();

  const currentBlock = lesson.blocks[currentIndex];
  const progress = ((currentIndex + 1) / lesson.blocks.length) * 100;

  // Load persisted settings on mount and start tracking
  useEffect(() => {
    loadLessonSettings().then(setSettings);
    startLesson(); // Begin tracking session
  }, [startLesson]);

  // Reset timer when block changes
  useEffect(() => {
    blockStartTime.current = Date.now();
  }, [currentIndex]);

  // Handle settings change with persistence
  const handleSettingsChange = (newSettings: LessonSettingsState) => {
    setSettings(newSettings);
    saveLessonSettings(newSettings);
  };

  const handleNext = (result?: BlockResult) => {
    // Track interactive block results to Smart Layer
    if (result && isInteractiveBlock(currentBlock.type)) {
      recordBlockResult(currentBlock, result);
    }

    if (currentIndex < lesson.blocks.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      // Lesson complete - get tracking stats
      const stats = completeLesson();
      
      // Calculate XP from weighted score (the TRUE measure of effort)
      const xpEarned = weightedScoreToXP(stats.weightedScore);
      
      if (xpEarned > 0) {
        addXPDirectly(xpEarned);
      }
      
      console.log('[LessonRenderer] Lesson completed!', {
        xpEarned,
        weightedScore: stats.weightedScore,
        accuracy: Math.round(stats.accuracy * 100),
        wordsTracked: stats.wordsTracked.length,
      });
      
      onComplete?.();
      onExit();
    }
  };

  const handleBack = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const renderBlock = (block: LessonBlock) => {
    const canGoBack = currentIndex > 0;

    switch (block.type) {
      case 'hero':
        return <HeroBlock data={block} onNext={handleNext} />;

      case 'vocabulary':
        return <VocabularyBlock data={block} onNext={handleNext} settings={settings} />;

      case 'quiz':
        return <QuizBlock data={block} onNext={handleNext} />;

      case 'explain':
        return <ExplainBlock data={block} onNext={handleNext} onBack={canGoBack ? handleBack : undefined} />;

      case 'tip':
        return <TipBlock data={block} onNext={handleNext} onBack={canGoBack ? handleBack : undefined} />;

      case 'pattern':
        return <PatternBlock data={block} onNext={handleNext} onBack={canGoBack ? handleBack : undefined} settings={settings} />;

      case 'dialogue':
        return <DialogueBlock data={block} onNext={handleNext} settings={settings} />;

      case 'reading':
        return <ReadingBlock data={block} onNext={handleNext} settings={settings} />;

      case 'summary':
        return <SummaryBlock data={block} onNext={handleNext} />;

      case 'drag_sentence':
        return <DragSentenceBlock data={block} onNext={handleNext} settings={settings} />;

      case 'build_sentence':
        return <BuildSentenceBlock data={block} onNext={handleNext} settings={settings} />;

      case 'intruder':
        return <IntruderBlock data={block} onNext={handleNext} settings={settings} />;

      case 'fill_blank':
        return <FillBlankBlock data={block} onNext={handleNext} />;

      case 'grammar':
        return <GrammarBlock data={block} onNext={handleNext} onBack={canGoBack ? handleBack : undefined} settings={settings} />;

      case 'match':
        return <MatchBlock data={block} onNext={handleNext} />;

      case 'translation':
        return <TranslationBlock data={block} onNext={handleNext} />;

      case 'scramble':
        return <ScrambleBlock data={block} onNext={handleNext} settings={settings} />;

      case 'listening':
        return <ListeningBlock data={block} onNext={handleNext} />;

      case 'speaking':
        return <SpeakingBlock data={block} onNext={handleNext} />;

      case 'speech_practice_v2':
        return <SpeechPracticeV2Block data={block} onNext={handleNext} />;

      default:
        return <PlaceholderBlock type={(block as { type: string }).type} onNext={handleNext} />;
    }
  };

  return (
    <LessonBackground>
      <View style={styles.container}>
        {/* Progress Bar */}
        <View style={[styles.progressContainer, { marginTop: insets.top }]}>
          <View style={[styles.progressBar, { width: `${progress}%` }]} />
        </View>

        {/* Exit Button */}
        <TouchableOpacity
          style={[styles.exitButton, { top: insets.top + 16 }]}
          onPress={() => setShowExitConfirm(true)}
          activeOpacity={0.7}
        >
          <X size={22} color={colors.textPrimary} />
        </TouchableOpacity>

        {/* Settings Button */}
        <TouchableOpacity
          style={[styles.settingsButton, { top: insets.top + 16 }]}
          onPress={() => setShowSettings(true)}
          activeOpacity={0.7}
        >
          <Settings size={20} color={colors.textSecondary} />
        </TouchableOpacity>

        {/* Block Counter */}
        <View style={[styles.blockCounter, { top: insets.top + 20 }]}>
          <Text style={styles.blockCounterText}>
            {currentIndex + 1} / {lesson.blocks.length}
          </Text>
        </View>

        {/* Block Content */}
        <Animated.View
          key={currentIndex}
          entering={FadeIn.duration(200)}
          style={styles.content}
        >
          {renderBlock(currentBlock)}
        </Animated.View>

        {/* Settings Modal */}
        <LessonSettings
          visible={showSettings}
          settings={settings}
          onSettingsChange={handleSettingsChange}
          onClose={() => setShowSettings(false)}
        />

        {/* Exit Confirmation Modal */}
        {showExitConfirm && (
          <Animated.View
            entering={FadeIn.duration(150)}
            exiting={FadeOut.duration(150)}
            style={styles.exitConfirmOverlay}
          >
            <View style={styles.exitConfirmModal}>
              <Text style={styles.exitConfirmTitle}>Leave Lesson?</Text>
              <Text style={styles.exitConfirmMessage}>
                Your progress will be saved.
              </Text>
              <View style={styles.exitConfirmButtons}>
                <TouchableOpacity
                  style={styles.exitConfirmCancel}
                  onPress={() => setShowExitConfirm(false)}
                >
                  <Text style={styles.exitConfirmCancelText}>Stay</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.exitConfirmLeave}
                  onPress={onExit}
                >
                  <Text style={styles.exitConfirmLeaveText}>Leave</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        )}
      </View>
    </LessonBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  progressContainer: {
    height: 4,
    backgroundColor: 'rgba(0,0,0,0.06)',
    width: '100%',
  },
  progressBar: {
    height: '100%',
    backgroundColor: colors.jade,
    borderRadius: 2,
  },
  exitButton: {
    position: 'absolute',
    left: spacing.lg,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
    ...shadows.sm,
  },
  settingsButton: {
    position: 'absolute',
    right: spacing.lg,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
    ...shadows.sm,
  },
  blockCounter: {
    position: 'absolute',
    right: spacing.lg + 48,
    zIndex: 20,
  },
  blockCounterText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textTertiary,
  },
  content: {
    flex: 1,
    marginTop: spacing.xxl,
  },
  // Placeholder styles
  placeholderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  placeholderTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  placeholderText: {
    fontSize: 16,
    color: colors.textTertiary,
    marginBottom: spacing.xl,
  },
  placeholderButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.surfaceTertiary,
    borderRadius: 20,
  },
  placeholderButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  // Exit confirmation
  exitConfirmOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  exitConfirmModal: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: spacing.xl,
    width: '80%',
    maxWidth: 320,
    alignItems: 'center',
    ...shadows.lg,
  },
  exitConfirmTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  exitConfirmMessage: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  exitConfirmButtons: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  exitConfirmCancel: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: colors.surfaceTertiary,
  },
  exitConfirmCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  exitConfirmLeave: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: colors.vermilion,
  },
  exitConfirmLeaveText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
