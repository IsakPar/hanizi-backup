/**
 * SpeechPracticeV2Block
 *
 * Advanced speaking practice with real tone scoring using the ToneGrading service.
 * Records audio, analyzes pronunciation, and provides per-syllable feedback.
 */

import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert, Platform } from 'react-native';
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, withRepeat, withTiming, useSharedValue, withSequence, Easing, cancelAnimation } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Mic, Volume2, ArrowRight, Check, SkipForward, RefreshCw, AlertCircle } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { useAudio } from '../../../services/audio';
import { ToneGrading, type SyllableResult, type ToneGradingResult } from '../../../services/tone-grading';
import { SpeechPracticeV2BlockContent, BlockResult } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows, typography } from '../../../theme';

interface SpeechPracticeV2BlockProps {
  data: SpeechPracticeV2BlockContent;
  onNext: (result?: BlockResult) => void;
}

const TONE_COLORS = {
  excellent: colors.jade,
  good: colors.jade,
  fair: colors.gold,
  poor: colors.vermilion,
};

// Recording configuration for WAV output
const RECORDING_OPTIONS: Audio.RecordingOptions = {
  android: {
    extension: '.wav',
    outputFormat: Audio.AndroidOutputFormat.DEFAULT,
    audioEncoder: Audio.AndroidAudioEncoder.DEFAULT,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 256000,
  },
  ios: {
    extension: '.wav',
    audioQuality: Audio.IOSAudioQuality.HIGH,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 256000,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: {
    mimeType: 'audio/wav',
    bitsPerSecond: 256000,
  },
};

export function SpeechPracticeV2Block({ data, onNext }: SpeechPracticeV2BlockProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [hasRecorded, setHasRecorded] = useState(false);
  const [gradingResult, setGradingResult] = useState<ToneGradingResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [startTime] = useState(Date.now());
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const { playFromPath } = useAudio();
  const pulseScale = useSharedValue(1);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  // Request microphone permission on mount
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Audio.requestPermissionsAsync();
        setPermissionGranted(status === 'granted');
        
        if (status !== 'granted') {
          setError('Microphone permission is required for speech practice.');
        }
      } catch (err) {
        console.error('[SpeechPracticeV2Block] Permission error:', err);
        setPermissionGranted(false);
        setError('Could not request microphone permission.');
      }
    })();
  }, []);

  // Cleanup recording on unmount
  useEffect(() => {
    return () => {
      if (recordingRef.current) {
        recordingRef.current.stopAndUnloadAsync().catch(() => {});
      }
      cancelAnimation(pulseScale);
    };
  }, []);

  const handlePlayReference = () => {
    if (data.audioUrl) {
      playFromPath(data.audioUrl);
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleStartRecording = async () => {
    if (!permissionGranted) {
      Alert.alert(
        'Permission Required',
        'Please enable microphone access in Settings to use speech practice.',
        [{ text: 'OK' }]
      );
      return;
    }

    try {
      // Reset state
      setError(null);
      setGradingResult(null);
      setHasRecorded(false);

      // Configure audio mode for recording
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      // Start recording
      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync(RECORDING_OPTIONS);
      await recording.startAsync();
      
      recordingRef.current = recording;
      setIsRecording(true);

      // Start pulse animation
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.15, { duration: 400 }),
          withTiming(1, { duration: 400 })
        ),
        -1
      );

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      console.log('[SpeechPracticeV2Block] Recording started');
    } catch (err) {
      console.error('[SpeechPracticeV2Block] Start recording error:', err);
      setError('Failed to start recording. Please try again.');
      setIsRecording(false);
    }
  };

  const handleStopRecording = async () => {
    if (!recordingRef.current || !isRecording) return;

    try {
      // Stop animation
      cancelAnimation(pulseScale);
      pulseScale.value = 1;
      setIsRecording(false);
      setIsAnalyzing(true);

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Stop recording
      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;

      // Reset audio mode
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
      });

      console.log('[SpeechPracticeV2Block] Recording stopped, URI:', uri);

      if (!uri) {
        throw new Error('No recording URI available');
      }

      // Verify file exists
      const fileInfo = await FileSystem.getInfoAsync(uri);
      if (!fileInfo.exists) {
        throw new Error('Recording file not found');
      }

      console.log('[SpeechPracticeV2Block] Recording file size:', fileInfo.size);

      // Prepare pinyin array from segments
      const pinyinWithTones = data.segments.map(s => s.pinyin);
      const characters = data.segments.map(s => s.word).join('');

      console.log('[SpeechPracticeV2Block] Grading:', { characters, pinyinWithTones });

      // Grade the recording
      const result = await ToneGrading.gradeWord({
        audioUri: uri,
        characters,
        pinyinWithTones,
      });

      console.log('[SpeechPracticeV2Block] Grading result:', result);

      setGradingResult(result);
      setHasRecorded(true);

      // Clean up the recording file
      try {
        await FileSystem.deleteAsync(uri, { idempotent: true });
      } catch (cleanupErr) {
        console.warn('[SpeechPracticeV2Block] Cleanup warning:', cleanupErr);
      }

    } catch (err) {
      console.error('[SpeechPracticeV2Block] Stop/grade error:', err);
      setError(err instanceof Error ? err.message : 'Failed to analyze recording');
      setHasRecorded(false);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRetry = () => {
    setHasRecorded(false);
    setGradingResult(null);
    setError(null);
  };

  const handleContinue = () => {
    onNext({
      correct: (gradingResult?.overallScore || 0) >= 70,
      durationMs: Date.now() - startTime,
    });
  };

  const handleSkip = () => {
    onNext({
      correct: false,
      durationMs: Date.now() - startTime,
    });
  };

  // Get color for a syllable result
  const getSyllableColor = (syllable: SyllableResult): string => {
    return TONE_COLORS[syllable.grade] || colors.textTertiary;
  };

  // Get overall score color
  const getScoreColor = (score: number): string => {
    if (score >= 90) return colors.jade;
    if (score >= 70) return colors.jade;
    if (score >= 50) return colors.gold;
    return colors.vermilion;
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

        {/* Error Display */}
        {error && (
          <Animated.View entering={FadeIn} style={styles.errorCard}>
            <AlertCircle size={20} color={colors.vermilion} />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={() => setError(null)} style={styles.errorDismiss}>
              <Text style={styles.errorDismissText}>Dismiss</Text>
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* Analyzing State */}
        {isAnalyzing && (
          <Animated.View entering={FadeIn} style={styles.analyzingCard}>
            <ActivityIndicator size="large" color={colors.vermilion} />
            <Text style={styles.analyzingText}>Analyzing your pronunciation...</Text>
          </Animated.View>
        )}

        {/* Results Display */}
        {hasRecorded && gradingResult && (
          <Animated.View entering={FadeIn} style={styles.resultsCard}>
            {/* Score Header */}
            <View style={styles.scoreHeader}>
              <Text style={styles.scoreLabel}>Your Score</Text>
              <Text style={[styles.scoreValue, { color: getScoreColor(gradingResult.overallScore) }]}>
                {gradingResult.overallScore}%
              </Text>
            </View>

            {/* Summary */}
            <Text style={styles.summaryText}>{gradingResult.summary}</Text>

            {/* Per-syllable Results */}
            <View style={styles.segmentsContainer}>
              {gradingResult.syllables.map((syllable, index) => (
                <Animated.View
                  key={index}
                  entering={FadeInDown.delay(index * 100).duration(300).easing(Easing.out(Easing.cubic))}
                  style={styles.segmentItem}
                >
                  <View style={[styles.segmentTone, { backgroundColor: getSyllableColor(syllable) }]} />
                  <Text style={styles.segmentWord}>{syllable.character}</Text>
                  <Text style={styles.segmentPinyin}>{syllable.pinyin}</Text>
                  <Text style={[styles.segmentScore, { color: getSyllableColor(syllable) }]}>
                    {syllable.score}
                  </Text>
                </Animated.View>
              ))}
            </View>

            {/* Feedback for worst syllable */}
            {gradingResult.syllables.some(s => s.grade === 'poor' || s.grade === 'fair') && (
              <View style={styles.feedbackContainer}>
                {gradingResult.syllables
                  .filter(s => s.grade === 'poor' || s.grade === 'fair')
                  .slice(0, 2)
                  .map((syllable, index) => (
                    <Text key={index} style={styles.feedbackText}>
                      <Text style={styles.feedbackChar}>{syllable.character}:</Text> {syllable.feedback}
                    </Text>
                  ))}
              </View>
            )}

            {/* Segmentation warning */}
            {gradingResult.warning && (
              <Text style={styles.warningText}>⚠️ {gradingResult.warning}</Text>
            )}

            {data.hint && (
              <Text style={styles.hintText}>{data.hint}</Text>
            )}
          </Animated.View>
        )}

        {/* Recording Button */}
        {!hasRecorded && !isAnalyzing && (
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
                disabled={!permissionGranted || isAnalyzing}
              >
                <LinearGradient
                  colors={
                    isRecording
                      ? [colors.vermilion, colors.vermilionDark]
                      : permissionGranted === false
                        ? [colors.textTertiary, colors.textTertiary]
                        : [colors.textSecondary, colors.textTertiary]
                  }
                  style={styles.recordGradient}
                >
                  <Mic size={36} color="#FFFFFF" />
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>

            <Text style={styles.recordingHint}>
              {isRecording 
                ? 'Speak now...' 
                : permissionGranted === false
                  ? 'Microphone access required'
                  : 'Hold to record'}
            </Text>
          </View>
        )}

        {/* Actions */}
        <View style={styles.actionsContainer}>
          {hasRecorded && gradingResult ? (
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
                    {gradingResult.overallScore >= 70 ? 'Great!' : 'Continue'}
                  </Text>
                  {gradingResult.overallScore >= 70 ? (
                    <Check size={20} color="#FFFFFF" />
                  ) : (
                    <ArrowRight size={20} color="#FFFFFF" />
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          ) : (
            !isAnalyzing && !data.isMandatory && (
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
  errorCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.vermilionSubtle,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    color: colors.vermilion,
  },
  errorDismiss: {
    paddingHorizontal: spacing.sm,
  },
  errorDismissText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.vermilion,
  },
  analyzingCard: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xxl,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: spacing.lg,
    ...shadows.md,
  },
  analyzingText: {
    fontSize: 16,
    color: colors.textSecondary,
    fontWeight: '500',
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
    marginBottom: spacing.sm,
  },
  scoreLabel: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  scoreValue: {
    fontSize: 28,
    fontWeight: '700',
  },
  summaryText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  segmentsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  segmentItem: {
    alignItems: 'center',
    padding: spacing.sm,
    minWidth: 60,
  },
  segmentTone: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: spacing.xs,
  },
  segmentWord: {
    fontSize: 24,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  segmentPinyin: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  segmentScore: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  feedbackContainer: {
    backgroundColor: colors.surfaceTertiary,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  feedbackText: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  feedbackChar: {
    fontWeight: '600',
    color: colors.textPrimary,
  },
  warningText: {
    fontSize: 13,
    color: colors.gold,
    textAlign: 'center',
    marginTop: spacing.sm,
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
