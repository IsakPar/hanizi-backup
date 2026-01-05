/**
 * SpeechPracticeV2Block
 *
 * Advanced speaking practice with tone scoring visualization.
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, withRepeat, withTiming, useSharedValue, withSequence } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Mic, Volume2, ArrowRight, Check, SkipForward, RefreshCw } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { SpeechPracticeV2BlockContent, BlockResult } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows, typography } from '../../../theme';

interface SpeechPracticeV2BlockProps {
  data: SpeechPracticeV2BlockContent;
  onNext: (result?: BlockResult) => void;
}

const TONE_COLORS = {
  correct: colors.jade,
  close: colors.gold,
  wrong: colors.vermilion,
};

export function SpeechPracticeV2Block({ data, onNext }: SpeechPracticeV2BlockProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [hasRecorded, setHasRecorded] = useState(false);
  const [toneResults, setToneResults] = useState<{ score: number; color: string }[]>([]);
  const [overallScore, setOverallScore] = useState<number | null>(null);
  const [startTime] = useState(Date.now());

  const pulseScale = useSharedValue(1);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  const handlePlayReference = () => {
    // In a real app, this would play the reference audio
    console.log('[SpeechPracticeV2Block] Playing reference audio:', data.audioUrl);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleStartRecording = () => {
    setIsRecording(true);
    setHasRecorded(false);
    setToneResults([]);
    setOverallScore(null);
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.15, { duration: 400 }),
        withTiming(1, { duration: 400 })
      ),
      -1
    );
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    console.log('[SpeechPracticeV2Block] Started recording');
  };

  const handleStopRecording = () => {
    setIsRecording(false);
    setHasRecorded(true);
    pulseScale.value = 1;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    console.log('[SpeechPracticeV2Block] Stopped recording');

    // Simulate tone analysis results
    const mockResults = data.segments.map(() => {
      const score = Math.random();
      let color = TONE_COLORS.wrong;
      if (score > 0.8) color = TONE_COLORS.correct;
      else if (score > 0.5) color = TONE_COLORS.close;
      return { score, color };
    });
    setToneResults(mockResults);
    setOverallScore(Math.round(mockResults.reduce((sum, r) => sum + r.score, 0) / mockResults.length * 100));
  };

  const handleRetry = () => {
    setHasRecorded(false);
    setToneResults([]);
    setOverallScore(null);
  };

  const handleContinue = () => {
    onNext({
      correct: (overallScore || 0) >= 70,
      durationMs: Date.now() - startTime,
    });
  };

  const handleSkip = () => {
    onNext({
      correct: false,
      durationMs: Date.now() - startTime,
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.iconBadge}>
            <Mic size={24} color="#FFFFFF" />
          </View>
          <Text style={styles.title}>Pronunciation Practice</Text>
          {data.instruction && (
            <Text style={styles.instruction}>{data.instruction}</Text>
          )}
        </View>

        {/* Target Sentence */}
        <View style={styles.sentenceCard}>
          <Text style={styles.sentenceHanzi}>{data.text}</Text>
          <Text style={styles.sentencePinyin}>{data.pinyin}</Text>
          <Text style={styles.sentenceMeaning}>{data.meaning}</Text>

          {data.audioUrl && (
            <TouchableOpacity
              style={styles.listenButton}
              onPress={handlePlayReference}
              activeOpacity={0.7}
            >
              <Volume2 size={20} color={colors.vermilion} />
              <Text style={styles.listenButtonText}>Listen first</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Tone Results Visualization */}
        {hasRecorded && toneResults.length > 0 && (
          <Animated.View entering={FadeIn} style={styles.resultsCard}>
            <View style={styles.scoreHeader}>
              <Text style={styles.scoreLabel}>Your Score</Text>
              <Text style={[
                styles.scoreValue,
                { color: overallScore! >= 70 ? colors.jade : overallScore! >= 50 ? colors.gold : colors.vermilion }
              ]}>
                {overallScore}%
              </Text>
            </View>

            <View style={styles.segmentsContainer}>
              {data.segments.map((segment, index) => (
                <Animated.View
                  key={index}
                  entering={FadeInDown.delay(index * 100).springify()}
                  style={styles.segmentItem}
                >
                  <View style={[
                    styles.segmentTone,
                    { backgroundColor: toneResults[index]?.color || colors.textTertiary }
                  ]} />
                  <Text style={styles.segmentWord}>{segment.word}</Text>
                  <Text style={styles.segmentPinyin}>{segment.pinyin}</Text>
                </Animated.View>
              ))}
            </View>

            {data.hint && (
              <Text style={styles.hintText}>{data.hint}</Text>
            )}
          </Animated.View>
        )}

        {/* Recording Button */}
        {!hasRecorded && (
          <View style={styles.recordingSection}>
            <Animated.View style={pulseStyle}>
              <TouchableOpacity
                style={[
                  styles.recordButton,
                  isRecording && styles.recordButtonActive,
                ]}
                onPressIn={handleStartRecording}
                onPressOut={handleStopRecording}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={
                    isRecording
                      ? [colors.vermilion, colors.vermilionDark]
                      : [colors.textSecondary, colors.textTertiary]
                  }
                  style={styles.recordGradient}
                >
                  <Mic size={36} color="#FFFFFF" />
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>

            <Text style={styles.recordingHint}>
              {isRecording ? 'Speak now...' : 'Hold to record'}
            </Text>
          </View>
        )}

        {/* Actions */}
        <View style={styles.actionsContainer}>
          {hasRecorded ? (
            <Animated.View entering={FadeIn} style={styles.recordedActions}>
              <TouchableOpacity style={styles.retryButton} onPress={handleRetry}>
                <RefreshCw size={18} color={colors.textSecondary} />
                <Text style={styles.retryButtonText}>Try Again</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={handleContinue} style={styles.continueButton}>
                <LinearGradient
                  colors={[colors.jade, colors.jadeDark]}
                  style={styles.continueGradient}
                >
                  <Text style={styles.continueText}>
                    {(overallScore || 0) >= 70 ? 'Great!' : 'Continue'}
                  </Text>
                  {(overallScore || 0) >= 70 ? (
                    <Check size={20} color="#FFFFFF" />
                  ) : (
                    <ArrowRight size={20} color="#FFFFFF" />
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          ) : (
            !data.isMandatory && (
              <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
                <SkipForward size={18} color={colors.textTertiary} />
                <Text style={styles.skipButtonText}>Skip for now</Text>
              </TouchableOpacity>
            )
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.xl,
    paddingBottom: 40,
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    marginTop: spacing.lg,
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.vermilion,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    ...shadows.vermilionGlow,
  },
  title: {
    ...typography.h2,
    textAlign: 'center',
  },
  instruction: {
    fontSize: 15,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  sentenceCard: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    ...shadows.md,
  },
  sentenceHanzi: {
    fontSize: 28,
    fontWeight: '500',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  sentencePinyin: {
    fontSize: 16,
    color: colors.vermilion,
    marginBottom: spacing.sm,
  },
  sentenceMeaning: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  listenButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.lg,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.vermilionSubtle,
    borderRadius: borderRadius.full,
  },
  listenButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.vermilion,
  },
  resultsCard: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.md,
  },
  scoreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  scoreLabel: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  scoreValue: {
    fontSize: 28,
    fontWeight: '700',
  },
  segmentsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
  },
  segmentItem: {
    alignItems: 'center',
    padding: spacing.sm,
  },
  segmentTone: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: spacing.xs,
  },
  segmentWord: {
    fontSize: 20,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  segmentPinyin: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  hintText: {
    fontSize: 14,
    color: colors.textTertiary,
    textAlign: 'center',
    marginTop: spacing.lg,
    fontStyle: 'italic',
  },
  recordingSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  recordButton: {
    marginBottom: spacing.md,
  },
  recordButtonActive: {
    // Active styling handled by gradient
  },
  recordGradient: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
  recordingHint: {
    fontSize: 16,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  actionsContainer: {
    width: '100%',
    alignItems: 'center',
  },
  recordedActions: {
    width: '100%',
    gap: spacing.md,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    backgroundColor: colors.surfaceTertiary,
    borderRadius: borderRadius.full,
  },
  retryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  continueButton: {
    width: '100%',
  },
  continueGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.full,
    gap: spacing.sm,
    ...shadows.md,
  },
  continueText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
  skipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
  },
  skipButtonText: {
    fontSize: 15,
    color: colors.textTertiary,
  },
});
