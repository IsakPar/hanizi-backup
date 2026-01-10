/**
 * ListeningBlock
 *
 * Audio comprehension exercise - listen and select the correct answer.
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Animated, { FadeInDown, FadeIn, Easing } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Headphones, Play, Check, ArrowRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useAudio } from '../../../services/audio';
import { ListeningBlockContent, BlockResult } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows, typography } from '../../../theme';

interface ListeningBlockProps {
  data: ListeningBlockContent;
  onNext: (result?: BlockResult) => void;
}

export function ListeningBlock({ data, onNext }: ListeningBlockProps) {
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState(false);
  const [isWrong, setIsWrong] = useState(false);
  const [wrongAnswers, setWrongAnswers] = useState<Set<string>>(new Set());
  const [attempts, setAttempts] = useState(0);
  const [startTime] = useState(Date.now());
  const [hasPlayed, setHasPlayed] = useState(false);

  const { playFromPath } = useAudio();

  // Shuffle options
  const [shuffledOptions] = useState(() =>
    data.options ? [...data.options].sort(() => Math.random() - 0.5) : []
  );

  const handlePlay = () => {
    if (data.audioUrl) {
      playFromPath(data.audioUrl);
    }
    setHasPlayed(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleSelectOption = (option: string) => {
    if (isCorrect || wrongAnswers.has(option)) return;

    setSelectedOption(option);
    setAttempts(attempts + 1);

    if (option === data.correctOption) {
      setIsCorrect(true);
      setIsWrong(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTimeout(() => {
        onNext({
          correct: true,
          durationMs: Date.now() - startTime,
          attempts: attempts + 1,
        });
      }, 1200);
    } else {
      setIsWrong(true);
      setWrongAnswers(new Set(wrongAnswers).add(option));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const handleContinue = () => {
    onNext({
      correct: data.mode === 'player_only',
      durationMs: Date.now() - startTime,
      attempts,
    });
  };

  // Player-only mode (no quiz)
  if (data.mode === 'player_only') {
    return (
      <View style={styles.container}>
        <View style={styles.playerOnlyContent}>
          <View style={styles.header}>
            <View style={styles.iconBadge}>
              <Headphones size={24} color="#FFFFFF" />
            </View>
            <Text style={styles.title}>Listen</Text>
          </View>

          <TouchableOpacity
            style={[styles.playButton, hasPlayed && styles.playButtonPlayed]}
            onPress={handlePlay}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={hasPlayed ? [colors.jade, colors.jadeDark] : [colors.vermilion, colors.vermilionDark]}
              style={styles.playGradient}
            >
              <Play size={32} color="#FFFFFF" fill="#FFFFFF" />
              <Text style={styles.playText}>{hasPlayed ? 'Play Again' : 'Tap to Play'}</Text>
            </LinearGradient>
          </TouchableOpacity>

          {hasPlayed && (
            <Animated.View entering={FadeIn}>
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
          )}
        </View>
      </View>
    );
  }

  // Quiz mode
  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.iconBadge}>
            <Headphones size={24} color="#FFFFFF" />
          </View>
          <Text style={styles.title}>
            {data.mode === 'select_meaning' ? 'What does it mean?' : 'What did you hear?'}
          </Text>
        </View>

        {/* Play Button */}
        <TouchableOpacity
          style={styles.audioCard}
          onPress={handlePlay}
          activeOpacity={0.8}
        >
          <View style={[styles.audioIcon, hasPlayed && styles.audioIconPlayed]}>
            <Play size={24} color={hasPlayed ? colors.jade : colors.vermilion} fill={hasPlayed ? colors.jade : colors.vermilion} />
          </View>
          <Text style={styles.audioText}>
            {hasPlayed ? 'Tap to play again' : 'Tap to listen'}
          </Text>
        </TouchableOpacity>

        {/* Options */}
        {hasPlayed && shuffledOptions.length > 0 && (
          <View style={styles.optionsContainer}>
            {shuffledOptions.map((option, index) => {
              const isSelected = selectedOption === option;
              const isThisCorrect = isCorrect && isSelected;
              const isThisWrong = wrongAnswers.has(option);

              return (
                <Animated.View
                  key={option}
                  entering={FadeInDown.delay(index * 80).duration(300).easing(Easing.out(Easing.cubic))}
                >
                  <TouchableOpacity
                    style={[
                      styles.optionButton,
                      isThisCorrect && styles.optionCorrect,
                      isThisWrong && styles.optionWrong,
                    ]}
                    onPress={() => handleSelectOption(option)}
                    disabled={isCorrect || isThisWrong}
                    activeOpacity={0.7}
                  >
                    <Text style={[
                      styles.optionText,
                      data.mode === 'select_hanzi' && styles.optionTextHanzi,
                      (isThisCorrect || isThisWrong) && styles.optionTextWhite,
                    ]}>
                      {option}
                    </Text>
                    {isThisCorrect && <Check size={20} color="#FFFFFF" />}
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </View>
        )}

        {/* Success message */}
        {isCorrect && (
          <Animated.View entering={FadeIn} style={styles.successMessage}>
            <Check size={24} color={colors.jade} />
            <Text style={styles.successText}>Correct!</Text>
          </Animated.View>
        )}

        {/* Give up after too many attempts */}
        {wrongAnswers.size >= 3 && !isCorrect && (
          <Animated.View entering={FadeIn} style={styles.hintSection}>
            <Text style={styles.hintText}>
              The correct answer is: <Text style={styles.hintAnswer}>{data.correctOption}</Text>
            </Text>
            <TouchableOpacity onPress={handleContinue} style={styles.continueButton}>
              <LinearGradient
                colors={[colors.gold, colors.goldLight]}
                style={styles.continueGradient}
              >
                <Text style={styles.continueText}>Continue</Text>
                <ArrowRight size={20} color="#FFFFFF" />
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        )}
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
  },
  playerOnlyContent: {
    flex: 1,
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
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
  audioCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    ...shadows.md,
  },
  audioIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.vermilionSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  audioIconPlayed: {
    backgroundColor: colors.jadeSubtle,
  },
  audioText: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  playButton: {
    width: '100%',
    marginBottom: spacing.xl,
  },
  playButtonPlayed: {
    opacity: 0.9,
  },
  playGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
    borderRadius: borderRadius.xl,
    gap: spacing.md,
    ...shadows.lg,
  },
  playText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  optionsContainer: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  optionCorrect: {
    backgroundColor: colors.jade,
    borderColor: colors.jade,
  },
  optionWrong: {
    backgroundColor: colors.textMuted,
    borderColor: colors.textMuted,
  },
  optionText: {
    fontSize: 17,
    fontWeight: '500',
    color: colors.textPrimary,
    flex: 1,
  },
  optionTextHanzi: {
    fontSize: 22,
  },
  optionTextWhite: {
    color: '#FFFFFF',
  },
  successMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.jadeSubtle,
    borderRadius: borderRadius.lg,
  },
  successText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.jade,
  },
  hintSection: {
    alignItems: 'center',
    gap: spacing.lg,
  },
  hintText: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  hintAnswer: {
    fontWeight: '700',
    color: colors.jade,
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
});
