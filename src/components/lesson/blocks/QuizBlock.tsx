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
  withTiming,
  FadeInDown,
  FadeIn,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, X, HelpCircle, ArrowRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { QuizBlockContent, BlockResult } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows } from '../../../theme';
import { BlockHeader } from './shared';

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
        <BlockHeader
          icon={<HelpCircle size={16} color={colors.vermilion} />}
          label="Question"
          instruction={data.question}
          subtitle={data.questionPinyin}
        />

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
    if (isCorrect) {
      scale.value = withTiming(1.02, { duration: 200, easing: Easing.out(Easing.cubic) });
    } else if (isWrong) {
      scale.value = withTiming(0.98, { duration: 150, easing: Easing.out(Easing.cubic) });
      setTimeout(() => {
        scale.value = withTiming(1, { duration: 150, easing: Easing.out(Easing.cubic) });
      }, 150);
    } else {
      scale.value = withTiming(1, { duration: 150, easing: Easing.out(Easing.cubic) });
    }
  }, [isSelected, isWrong, isCorrect]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  let bgColors: readonly [string, string] = ['#FFFFFF', '#FAFAF9'];
  let borderColor = colors.border;
  let textColor = colors.textPrimary;

  if (isCorrect) {
    bgColors = [colors.jade, colors.jadeLight];
    borderColor = colors.jade;
    textColor = '#FFFFFF';
  } else if (isWrong) {
    bgColors = ['#FEF2F2', '#FEE2E2'];
    borderColor = colors.vermilion;
    textColor = colors.vermilion;
  }

  const enteringAnimation = FadeInDown
    .delay(index * 60)
    .duration(300)
    .easing(Easing.out(Easing.cubic));

  return (
    <Animated.View entering={enteringAnimation} style={animatedStyle}>
      <TouchableOpacity
        onPress={onSelect}
        activeOpacity={0.8}
        disabled={isDisabled}
      >
        <LinearGradient
          colors={bgColors}
          style={[styles.optionCard, { borderColor }]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Text style={[styles.optionText, { color: textColor }]}>{option}</Text>

          {isCorrect && (
            <Animated.View
              entering={FadeIn.duration(200)}
              style={styles.iconCircle}
            >
              <Check size={18} color="#FFFFFF" strokeWidth={3} />
            </Animated.View>
          )}
          {isWrong && (
            <Animated.View
              entering={FadeIn.duration(200)}
              style={[styles.iconCircle, styles.iconCircleWrong]}
            >
              <X size={16} color={colors.vermilion} strokeWidth={3} />
            </Animated.View>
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
    paddingTop: 80,
    paddingBottom: 40,
  },
  optionsContainer: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  optionCard: {
    padding: spacing.lg,
    paddingVertical: spacing.lg + 2,
    borderRadius: borderRadius.xl,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 68,
    ...shadows.sm,
  },
  optionText: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
  },
  iconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.md,
  },
  iconCircleWrong: {
    backgroundColor: 'rgba(220,38,38,0.1)',
  },
  explanationCard: {
    backgroundColor: '#F0FDF4',
    padding: spacing.lg,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.jade + '30',
    marginBottom: spacing.lg,
  },
  explanationTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.jade,
    marginBottom: spacing.sm,
  },
  correctAnswerText: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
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
