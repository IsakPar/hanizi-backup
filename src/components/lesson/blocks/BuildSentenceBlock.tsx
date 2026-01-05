/**
 * BuildSentenceBlock
 *
 * Fill in the blank with the correct word option.
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { PenTool, Check, ArrowRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { BuildSentenceBlockContent, BlockResult } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows, typography } from '../../../theme';

interface BuildSentenceBlockProps {
  data: BuildSentenceBlockContent;
  onNext: (result?: BlockResult) => void;
}

export function BuildSentenceBlock({ data, onNext }: BuildSentenceBlockProps) {
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState(false);
  const [isWrong, setIsWrong] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [startTime] = useState(Date.now());

  const handleSelectOption = (option: string) => {
    if (isCorrect) return;

    setSelectedOption(option);
    setAttempts(attempts + 1);

    if (option === data.correctAnswer) {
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

  // Shuffle options but keep them stable
  const [shuffledOptions] = useState(() =>
    [...data.options].sort(() => Math.random() - 0.5)
  );

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.iconBadge}>
            <PenTool size={24} color="#FFFFFF" />
          </View>
          <Text style={styles.instruction}>{data.english}</Text>
        </View>

        {/* Sentence with blank */}
        <View style={styles.sentenceCard}>
          <View style={styles.sentenceRow}>
            {data.sentenceParts.map((part, index) => (
              <React.Fragment key={index}>
                {part && <Text style={styles.sentencePart}>{part}</Text>}
                {index < data.sentenceParts.length - 1 && (
                  <View style={[
                    styles.blankContainer,
                    selectedOption && styles.blankFilled,
                    isCorrect && styles.blankCorrect,
                    isWrong && styles.blankWrong,
                  ]}>
                    <Text style={[
                      styles.blankText,
                      selectedOption && styles.blankTextFilled,
                    ]}>
                      {selectedOption || '___'}
                    </Text>
                  </View>
                )}
              </React.Fragment>
            ))}
          </View>
        </View>

        {/* Options */}
        <View style={styles.optionsContainer}>
          {shuffledOptions.map((option, index) => {
            const isSelected = selectedOption === option;
            const isThisCorrect = isCorrect && isSelected;
            const isThisWrong = isWrong && isSelected;

            return (
              <Animated.View
                key={option}
                entering={FadeInDown.delay(index * 80).springify()}
              >
                <TouchableOpacity
                  style={[
                    styles.optionButton,
                    isThisCorrect && styles.optionCorrect,
                    isThisWrong && styles.optionWrong,
                    isCorrect && !isSelected && styles.optionDisabled,
                  ]}
                  onPress={() => handleSelectOption(option)}
                  disabled={isCorrect}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.optionText,
                    (isThisCorrect || isThisWrong) && styles.optionTextWhite,
                  ]}>
                    {option}
                  </Text>
                  {isThisCorrect && (
                    <Check size={20} color="#FFFFFF" />
                  )}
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

        {/* Continue after too many wrong attempts */}
        {isWrong && attempts >= 3 && !isCorrect && (
          <Animated.View entering={FadeIn} style={styles.hintSection}>
            <Text style={styles.hintText}>
              The correct answer is: <Text style={styles.hintAnswer}>{data.correctAnswer}</Text>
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
    backgroundColor: colors.jade,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    ...shadows.jadeGlow,
  },
  instruction: {
    fontSize: 18,
    fontWeight: '500',
    color: colors.textSecondary,
    textAlign: 'center',
  },
  sentenceCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.md,
  },
  sentenceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sentencePart: {
    fontSize: 26,
    fontWeight: '400',
    color: colors.textPrimary,
  },
  blankContainer: {
    borderBottomWidth: 3,
    borderBottomColor: colors.textTertiary,
    paddingHorizontal: spacing.sm,
    paddingBottom: 4,
    marginHorizontal: 4,
    minWidth: 60,
    alignItems: 'center',
  },
  blankFilled: {
    borderBottomColor: colors.vermilion,
  },
  blankCorrect: {
    borderBottomColor: colors.jade,
  },
  blankWrong: {
    borderBottomColor: colors.vermilion,
  },
  blankText: {
    fontSize: 26,
    fontWeight: '400',
    color: colors.textTertiary,
  },
  blankTextFilled: {
    color: colors.vermilion,
    fontWeight: '500',
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  optionCorrect: {
    backgroundColor: colors.jade,
    borderColor: colors.jade,
  },
  optionWrong: {
    backgroundColor: colors.vermilion,
    borderColor: colors.vermilion,
  },
  optionDisabled: {
    opacity: 0.5,
  },
  optionText: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.textPrimary,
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
