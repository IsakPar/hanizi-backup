/**
 * TranslationBlock
 *
 * Translate a sentence by choosing from options.
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Animated, { FadeInDown, FadeIn, Easing } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Languages, Check, ArrowRight, Volume2 } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useAudio } from '../../../services/audio';
import { TranslationBlockContent, BlockResult } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows, typography } from '../../../theme';

interface TranslationBlockProps {
  data: TranslationBlockContent;
  onNext: (result?: BlockResult) => void;
}

export function TranslationBlock({ data, onNext }: TranslationBlockProps) {
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState(false);
  const [isWrong, setIsWrong] = useState(false);
  const [wrongAnswers, setWrongAnswers] = useState<Set<string>>(new Set());
  const [attempts, setAttempts] = useState(0);
  const [startTime] = useState(Date.now());

  const { playFromPath } = useAudio();
  const correctAnswer = data.correctAnswer || data.correctTarget;

  const handlePlayAudio = () => {
    if (data.audioUrl) {
      playFromPath(data.audioUrl);
    }
  };

  const [shuffledOptions] = useState(() =>
    [...data.options].sort(() => Math.random() - 0.5)
  );

  const handleSelectOption = (option: string) => {
    if (isCorrect || wrongAnswers.has(option)) return;

    setSelectedOption(option);
    setAttempts(attempts + 1);

    if (option === correctAnswer) {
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
      correct: false,
      durationMs: Date.now() - startTime,
      attempts,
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
            <Languages size={24} color="#FFFFFF" />
          </View>
          <Text style={styles.title}>Translate</Text>
        </View>

        {/* Source Sentence */}
        <View style={styles.sourceCard}>
          <Text style={styles.sourceText}>{data.sourceSentence}</Text>
          {data.audioUrl && (
            <TouchableOpacity style={styles.audioButton} onPress={handlePlayAudio}>
              <Volume2 size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Options */}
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
              The correct answer is: <Text style={styles.hintAnswer}>{correctAnswer}</Text>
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
  sourceCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    ...shadows.md,
  },
  sourceText: {
    fontSize: 24,
    fontWeight: '500',
    color: colors.textPrimary,
    textAlign: 'center',
    lineHeight: 36,
  },
  audioButton: {
    marginTop: spacing.md,
    padding: spacing.sm,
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
