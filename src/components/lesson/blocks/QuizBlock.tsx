/**
 * QuizBlock
 *
 * Multiple choice question block with premium styling.
 * Includes answer feedback and explanation.
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  FadeInDown,
  FadeIn,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, X, HelpCircle, ArrowRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { QuizBlockContent, BlockResult } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows, typography } from '../../../theme';

interface QuizBlockProps {
  data: QuizBlockContent;
  onNext: (result?: BlockResult) => void;
}

export function QuizBlock({ data, onNext }: QuizBlockProps) {
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [wrongAnswers, setWrongAnswers] = useState<Set<string>>(new Set());
  const [isCorrect, setIsCorrect] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [startTime] = useState(Date.now());

  const MAX_ATTEMPTS = 3;

  const handleSelect = (option: string) => {
    if (selectedOption === data.correctAnswer || wrongAnswers.has(option)) {
      return;
    }

    setSelectedOption(option);
    setAttempts(prev => prev + 1);

    if (option === data.correctAnswer) {
      setIsCorrect(true);
      setShowExplanation(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Auto-advance after delay
      setTimeout(() => {
        onNext({
          correct: true,
          durationMs: Date.now() - startTime,
          attempts: attempts + 1,
        });
      }, 1500);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setWrongAnswers(prev => new Set(prev).add(option));

      if (attempts + 1 >= MAX_ATTEMPTS) {
        setShowExplanation(true);
      }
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
        {/* Question header */}
        <View style={styles.header}>
          <View style={styles.iconBadge}>
            <HelpCircle size={28} color="#FFFFFF" />
          </View>
          <Text style={styles.question}>{data.question}</Text>
          {data.questionPinyin && (
            <Text style={styles.questionPinyin}>{data.questionPinyin}</Text>
          )}
        </View>

        {/* Options */}
        <View style={styles.optionsContainer}>
          {data.options.map((option, index) => (
            <QuizOption
              key={`${data.question}-${index}`}
              option={option}
              index={index}
              isSelected={selectedOption === option}
              isWrong={wrongAnswers.has(option)}
              isCorrect={isCorrect && selectedOption === option}
              isDisabled={isCorrect || wrongAnswers.has(option)}
              onSelect={() => handleSelect(option)}
            />
          ))}
        </View>

        {/* Explanation */}
        {showExplanation && (
          <Animated.View entering={FadeInDown} style={styles.explanationCard}>
            <Text style={styles.explanationTitle}>
              {isCorrect ? '✓ Correct!' : 'The correct answer:'}
            </Text>
            {!isCorrect && (
              <Text style={styles.correctAnswerText}>{data.correctAnswer}</Text>
            )}
            {data.explanation && (
              <Text style={styles.explanationText}>{data.explanation}</Text>
            )}
          </Animated.View>
        )}

        {/* Continue button for soft fail */}
        {showExplanation && !isCorrect && (
          <TouchableOpacity
            onPress={handleContinue}
            activeOpacity={0.9}
            style={styles.continueButtonContainer}
          >
            <LinearGradient
              colors={[colors.gold, colors.goldLight]}
              style={styles.continueButton}
            >
              <Text style={styles.continueText}>Continue</Text>
              <ArrowRight size={20} color="#FFFFFF" />
            </LinearGradient>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

function QuizOption({
  option,
  index,
  isSelected,
  isWrong,
  isCorrect,
  isDisabled,
  onSelect,
}: {
  option: string;
  index: number;
  isSelected: boolean;
  isWrong: boolean;
  isCorrect: boolean;
  isDisabled: boolean;
  onSelect: () => void;
}) {
  const scale = useSharedValue(1);

  useEffect(() => {
    if (isSelected || isWrong) {
      scale.value = withSpring(isSelected ? 1.02 : 1);
    } else {
      scale.value = withSpring(1);
    }
  }, [isSelected, isWrong]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  let bgColors: readonly [string, string] = ['#FFFFFF', '#FAFAF9'];
  let borderColor = colors.border;
  let textColor = colors.textPrimary;
  let iconBg = 'transparent';

  if (isCorrect) {
    bgColors = [colors.jade, colors.jadeLight];
    borderColor = colors.jade;
    textColor = '#FFFFFF';
    iconBg = 'rgba(255,255,255,0.2)';
  } else if (isWrong) {
    bgColors = [colors.vermilion, colors.vermilionLight];
    borderColor = colors.vermilion;
    textColor = '#FFFFFF';
    iconBg = 'rgba(255,255,255,0.2)';
  }

  return (
    <Animated.View entering={FadeInDown.delay(index * 80).springify()} style={animatedStyle}>
      <TouchableOpacity
        onPress={onSelect}
        activeOpacity={0.9}
        disabled={isDisabled}
      >
        <LinearGradient
          colors={bgColors}
          style={[styles.optionCard, { borderColor }]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <Text style={[styles.optionText, { color: textColor }]}>{option}</Text>

          {isCorrect && (
            <View style={[styles.iconCircle, { backgroundColor: iconBg }]}>
              <Check size={18} color="#FFFFFF" />
            </View>
          )}
          {isWrong && (
            <View style={[styles.iconCircle, { backgroundColor: iconBg }]}>
              <X size={18} color="#FFFFFF" />
            </View>
          )}
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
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
  question: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
    lineHeight: 32,
  },
  questionPinyin: {
    fontSize: 15,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  optionsContainer: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  optionCard: {
    padding: spacing.lg,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 64,
    ...shadows.sm,
  },
  optionText: {
    fontSize: 17,
    fontWeight: '600',
    flex: 1,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.md,
  },
  explanationCard: {
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.lg,
    borderRadius: borderRadius.xl,
    borderLeftWidth: 4,
    borderLeftColor: colors.jade,
    marginBottom: spacing.lg,
  },
  explanationTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  correctAnswerText: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.jade,
    marginBottom: spacing.sm,
  },
  explanationText: {
    fontSize: 15,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  continueButtonContainer: {
    marginTop: spacing.md,
  },
  continueButton: {
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    ...shadows.md,
  },
  continueText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
});
