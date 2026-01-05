/**
 * IntruderBlock
 *
 * Find and remove the word that doesn't belong.
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { Search, X, Check, ArrowRight } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { IntruderBlockContent, BlockResult } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows, typography } from '../../../theme';

interface IntruderBlockProps {
  data: IntruderBlockContent;
  onNext: (result?: BlockResult) => void;
}

export function IntruderBlock({ data, onNext }: IntruderBlockProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState(false);
  const [isWrong, setIsWrong] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [startTime] = useState(Date.now());

  const handleSelectWord = (index: number) => {
    if (isCorrect) return;

    setSelectedIndex(index);
    setAttempts(attempts + 1);

    const segment = data.segments[index];
    if (segment.isIntruder) {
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

  const intruderIndex = data.segments.findIndex(s => s.isIntruder);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.iconBadge}>
            <Search size={24} color="#FFFFFF" />
          </View>
          <Text style={styles.title}>Find the Mistake</Text>
          <Text style={styles.instruction}>Tap the word that doesn't belong</Text>
        </View>

        {/* Words */}
        <View style={styles.wordsContainer}>
          {data.segments.map((segment, index) => {
            const isSelected = selectedIndex === index;
            const isThisCorrect = isCorrect && isSelected;
            const isThisWrong = isWrong && isSelected;

            return (
              <Animated.View
                key={index}
                entering={FadeInDown.delay(index * 80).springify()}
              >
                <TouchableOpacity
                  style={[
                    styles.wordButton,
                    isThisCorrect && styles.wordCorrect,
                    isThisWrong && styles.wordWrong,
                  ]}
                  onPress={() => handleSelectWord(index)}
                  disabled={isCorrect}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.wordText,
                    (isThisCorrect || isThisWrong) && styles.wordTextWhite,
                    isThisCorrect && styles.wordTextStrike,
                  ]}>
                    {segment.text}
                  </Text>
                  {isThisCorrect && (
                    <View style={styles.strikeThrough} />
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
            <Text style={styles.successText}>Found it!</Text>
          </Animated.View>
        )}

        {/* Hint after wrong attempts */}
        {isWrong && attempts >= 3 && !isCorrect && (
          <Animated.View entering={FadeIn} style={styles.hintSection}>
            <Text style={styles.hintText}>
              The intruder is: <Text style={styles.hintAnswer}>{data.segments[intruderIndex]?.text}</Text>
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
    marginBottom: spacing.xxl,
    marginTop: spacing.lg,
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    ...shadows.md,
  },
  title: {
    ...typography.h2,
    marginBottom: spacing.xs,
  },
  instruction: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  wordsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  wordButton: {
    position: 'relative',
    backgroundColor: colors.surface,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  wordCorrect: {
    backgroundColor: colors.vermilion,
    borderColor: colors.vermilion,
  },
  wordWrong: {
    backgroundColor: colors.textTertiary,
    borderColor: colors.textTertiary,
  },
  wordText: {
    fontSize: 22,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  wordTextWhite: {
    color: '#FFFFFF',
  },
  wordTextStrike: {
    opacity: 0.8,
  },
  strikeThrough: {
    position: 'absolute',
    left: spacing.sm,
    right: spacing.sm,
    top: '50%',
    height: 3,
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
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
    color: colors.vermilion,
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
