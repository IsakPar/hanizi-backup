/**
 * SpeakingBlock
 *
 * Basic speaking practice - record and compare pronunciation.
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, withRepeat, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Mic, Volume2, ArrowRight, Check, SkipForward } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useAudio } from '../../../services/audio';
import { SpeakingBlockContent, BlockResult } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows, typography } from '../../../theme';

interface SpeakingBlockProps {
  data: SpeakingBlockContent;
  onNext: (result?: BlockResult) => void;
}

export function SpeakingBlock({ data, onNext }: SpeakingBlockProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [hasRecorded, setHasRecorded] = useState(false);
  const [startTime] = useState(Date.now());

  const { playFromPath } = useAudio();

  const pulseStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          scale: isRecording
            ? withRepeat(withTiming(1.15, { duration: 800 }), -1, true)
            : 1,
        },
      ],
    };
  });

  const handlePlayReference = () => {
    if (data.audioUrl) {
      playFromPath(data.audioUrl);
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleStartRecording = () => {
    setIsRecording(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // In a real app, this would start recording
    console.log('[SpeakingBlock] Started recording');
  };

  const handleStopRecording = () => {
    setIsRecording(false);
    setHasRecorded(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    // In a real app, this would stop recording and analyze
    console.log('[SpeakingBlock] Stopped recording');
  };

  const handleContinue = () => {
    onNext({
      correct: true,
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
          <Text style={styles.title}>Speak</Text>
        </View>

        {/* Target Sentence */}
        <View style={styles.sentenceCard}>
          <Text style={styles.sentenceHanzi}>{data.targetSentence}</Text>
          <Text style={styles.sentencePinyin}>{data.pinyin}</Text>
          <Text style={styles.sentenceTranslation}>{data.translation}</Text>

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

        {/* Recording Button */}
        <View style={styles.recordingSection}>
          <Animated.View style={pulseStyle}>
            <TouchableOpacity
              style={[
                styles.recordButton,
                isRecording && styles.recordButtonActive,
                hasRecorded && styles.recordButtonDone,
              ]}
              onPressIn={handleStartRecording}
              onPressOut={handleStopRecording}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={
                  hasRecorded
                    ? [colors.jade, colors.jadeDark]
                    : isRecording
                    ? [colors.vermilion, colors.vermilionDark]
                    : [colors.textSecondary, colors.textTertiary]
                }
                style={styles.recordGradient}
              >
                {hasRecorded ? (
                  <Check size={36} color="#FFFFFF" />
                ) : (
                  <Mic size={36} color="#FFFFFF" />
                )}
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          <Text style={styles.recordingHint}>
            {hasRecorded
              ? 'Great job!'
              : isRecording
              ? 'Speak now...'
              : 'Hold to record'}
          </Text>
        </View>

        {/* Reference text */}
        {data.referenceText && (
          <View style={styles.referenceSection}>
            <Text style={styles.referenceLabel}>Reference:</Text>
            <Text style={styles.referenceText}>{data.referenceText}</Text>
            {data.referencePinyin && (
              <Text style={styles.referencePinyin}>{data.referencePinyin}</Text>
            )}
          </View>
        )}

        {/* Actions */}
        <View style={styles.actionsContainer}>
          {hasRecorded ? (
            <Animated.View entering={FadeIn} style={styles.continueButtonContainer}>
              <TouchableOpacity onPress={handleContinue} style={styles.continueButton}>
                <LinearGradient
                  colors={[colors.jade, colors.jadeDark]}
                  style={styles.continueGradient}
                >
                  <Text style={styles.continueText}>Continue</Text>
                  <ArrowRight size={20} color="#FFFFFF" />
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          ) : (
            <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
              <SkipForward size={18} color={colors.textTertiary} />
              <Text style={styles.skipButtonText}>Skip for now</Text>
            </TouchableOpacity>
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
  sentenceTranslation: {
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
  recordingSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  recordButton: {
    marginBottom: spacing.md,
  },
  recordButtonActive: {
    // Shadow effects handled by gradient
  },
  recordButtonDone: {
    // Shadow effects handled by gradient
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
  referenceSection: {
    width: '100%',
    backgroundColor: colors.surfaceSecondary,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  referenceLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
  },
  referenceText: {
    fontSize: 18,
    color: colors.textPrimary,
  },
  referencePinyin: {
    fontSize: 14,
    color: colors.vermilion,
    marginTop: 4,
  },
  actionsContainer: {
    width: '100%',
    alignItems: 'center',
  },
  continueButtonContainer: {
    width: '100%',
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
