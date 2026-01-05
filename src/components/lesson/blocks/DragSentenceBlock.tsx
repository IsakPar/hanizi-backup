/**
 * DragSentenceBlock
 *
 * Drag words to build a sentence in correct order.
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Animated, { FadeInDown, FadeIn, useAnimatedStyle, withSpring, useSharedValue } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Shuffle, Check, RotateCcw, ArrowRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { DragSentenceBlockContent, BlockResult } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows, typography } from '../../../theme';

interface DragSentenceBlockProps {
  data: DragSentenceBlockContent;
  onNext: (result?: BlockResult) => void;
}

export function DragSentenceBlock({ data, onNext }: DragSentenceBlockProps) {
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [availableWords, setAvailableWords] = useState<string[]>([]);
  const [isCorrect, setIsCorrect] = useState(false);
  const [isWrong, setIsWrong] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [startTime] = useState(Date.now());

  // Initialize available words (shuffled)
  useEffect(() => {
    const shuffled = [...data.segments].sort(() => Math.random() - 0.5);
    setAvailableWords(shuffled);
  }, [data.segments]);

  const handleSelectWord = (word: string, index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedWords([...selectedWords, word]);
    setAvailableWords(availableWords.filter((_, i) => i !== index));
    setIsWrong(false);
  };

  const handleRemoveWord = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const word = selectedWords[index];
    setAvailableWords([...availableWords, word]);
    setSelectedWords(selectedWords.filter((_, i) => i !== index));
    setIsWrong(false);
  };

  const handleCheck = () => {
    setAttempts(attempts + 1);
    const isAnswerCorrect = selectedWords.join('') === data.correctOrder.join('');

    if (isAnswerCorrect) {
      setIsCorrect(true);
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

  const handleReset = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const shuffled = [...data.segments].sort(() => Math.random() - 0.5);
    setAvailableWords(shuffled);
    setSelectedWords([]);
    setIsWrong(false);
  };

  const canCheck = selectedWords.length === data.correctOrder.length;

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.iconBadge}>
            <Shuffle size={24} color="#FFFFFF" />
          </View>
          <Text style={styles.instruction}>{data.english}</Text>
        </View>

        {/* Answer area */}
        <View style={[
          styles.answerArea,
          isCorrect && styles.answerAreaCorrect,
          isWrong && styles.answerAreaWrong,
        ]}>
          {selectedWords.length === 0 ? (
            <Text style={styles.placeholderText}>Tap words to build the sentence</Text>
          ) : (
            <View style={styles.selectedWords}>
              {selectedWords.map((word, index) => (
                <TouchableOpacity
                  key={`selected-${index}`}
                  style={[
                    styles.wordChip,
                    styles.selectedChip,
                    isCorrect && styles.wordChipCorrect,
                    isWrong && styles.wordChipWrong,
                  ]}
                  onPress={() => !isCorrect && handleRemoveWord(index)}
                  disabled={isCorrect}
                  activeOpacity={0.7}
                >
                  <Text style={[
                    styles.wordText,
                    styles.selectedWordText,
                    (isCorrect || isWrong) && styles.wordTextWhite,
                  ]}>
                    {word}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Word pool */}
        <View style={styles.wordPool}>
          {availableWords.map((word, index) => (
            <Animated.View
              key={`available-${word}-${index}`}
              entering={FadeInDown.delay(index * 50).springify()}
            >
              <TouchableOpacity
                style={styles.wordChip}
                onPress={() => handleSelectWord(word, index)}
                activeOpacity={0.7}
              >
                <Text style={styles.wordText}>{word}</Text>
              </TouchableOpacity>
            </Animated.View>
          ))}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
            <RotateCcw size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          {canCheck && !isCorrect && (
            <TouchableOpacity onPress={handleCheck} activeOpacity={0.9} style={styles.checkButtonContainer}>
              <LinearGradient
                colors={[colors.vermilion, colors.vermilionLight]}
                style={styles.checkButton}
              >
                <Text style={styles.checkButtonText}>Check</Text>
                <ArrowRight size={20} color="#FFFFFF" />
              </LinearGradient>
            </TouchableOpacity>
          )}
        </View>

        {/* Success message */}
        {isCorrect && (
          <Animated.View entering={FadeIn} style={styles.successMessage}>
            <Check size={24} color={colors.jade} />
            <Text style={styles.successText}>Perfect!</Text>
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
  instruction: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  answerArea: {
    minHeight: 80,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  answerAreaCorrect: {
    borderColor: colors.jade,
    borderStyle: 'solid',
    backgroundColor: colors.jadeSubtle,
  },
  answerAreaWrong: {
    borderColor: colors.vermilion,
    borderStyle: 'solid',
    backgroundColor: colors.vermilionSubtle,
  },
  placeholderText: {
    fontSize: 15,
    color: colors.textTertiary,
  },
  selectedWords: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
  },
  wordPool: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  wordChip: {
    backgroundColor: colors.surface,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  selectedChip: {
    backgroundColor: colors.vermilion,
    borderColor: colors.vermilion,
  },
  wordChipCorrect: {
    backgroundColor: colors.jade,
    borderColor: colors.jade,
  },
  wordChipWrong: {
    backgroundColor: colors.vermilion,
    borderColor: colors.vermilion,
  },
  wordText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  selectedWordText: {
    color: '#FFFFFF',
  },
  wordTextWhite: {
    color: '#FFFFFF',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  resetButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surfaceTertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkButtonContainer: {
    flex: 1,
  },
  checkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.full,
    gap: spacing.sm,
    ...shadows.vermilionGlow,
  },
  checkButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
  successMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.xl,
    padding: spacing.md,
    backgroundColor: colors.jadeSubtle,
    borderRadius: borderRadius.lg,
  },
  successText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.jade,
  },
});
