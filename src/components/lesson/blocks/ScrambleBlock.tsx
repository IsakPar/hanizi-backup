/**
 * ScrambleBlock
 *
 * Reorder scrambled words to form the correct sentence.
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Animated, { FadeInDown, FadeIn, FadeOut } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Shuffle, Check, ArrowRight, X } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { ScrambleBlockContent, BlockResult } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows, typography } from '../../../theme';

interface ScrambleBlockProps {
  data: ScrambleBlockContent;
  onNext: (result?: BlockResult) => void;
}

export function ScrambleBlock({ data, onNext }: ScrambleBlockProps) {
  const [selectedOrder, setSelectedOrder] = useState<string[]>([]);
  const [availableWords, setAvailableWords] = useState<string[]>(() =>
    [...data.segments].sort(() => Math.random() - 0.5)
  );
  const [isCorrect, setIsCorrect] = useState(false);
  const [isWrong, setIsWrong] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [startTime] = useState(Date.now());

  const handleWordTap = (word: string) => {
    if (isCorrect) return;

    // Move word from available to selected
    setAvailableWords(availableWords.filter(w => w !== word));
    const newOrder = [...selectedOrder, word];
    setSelectedOrder(newOrder);
    setIsWrong(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleRemoveWord = (index: number) => {
    if (isCorrect) return;

    const word = selectedOrder[index];
    setSelectedOrder(selectedOrder.filter((_, i) => i !== index));
    setAvailableWords([...availableWords, word]);
    setIsWrong(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleCheck = () => {
    setAttempts(attempts + 1);

    const isOrderCorrect = selectedOrder.every((word, index) => word === data.correctOrder[index]);

    if (isOrderCorrect) {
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

  const handleContinue = () => {
    onNext({
      correct: false,
      durationMs: Date.now() - startTime,
      attempts,
    });
  };

  const canCheck = selectedOrder.length === data.segments.length;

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
          <Text style={styles.title}>Build the Sentence</Text>
          <Text style={styles.instruction}>{data.english}</Text>
        </View>

        {/* Answer Area */}
        <View style={[
          styles.answerArea,
          isCorrect && styles.answerAreaCorrect,
          isWrong && styles.answerAreaWrong,
        ]}>
          {selectedOrder.length === 0 ? (
            <Text style={styles.placeholderText}>Tap words below to build the sentence</Text>
          ) : (
            <View style={styles.selectedWordsContainer}>
              {selectedOrder.map((word, index) => (
                <Animated.View
                  key={`selected-${index}`}
                  entering={FadeIn.duration(150)}
                >
                  <TouchableOpacity
                    style={[
                      styles.selectedWord,
                      isCorrect && styles.selectedWordCorrect,
                    ]}
                    onPress={() => handleRemoveWord(index)}
                    disabled={isCorrect}
                  >
                    <Text style={[
                      styles.selectedWordText,
                      isCorrect && styles.selectedWordTextCorrect,
                    ]}>
                      {word}
                    </Text>
                    {!isCorrect && (
                      <X size={14} color={colors.textTertiary} />
                    )}
                  </TouchableOpacity>
                </Animated.View>
              ))}
            </View>
          )}
        </View>

        {/* Available Words */}
        <View style={styles.wordsContainer}>
          {availableWords.map((word, index) => (
            <Animated.View
              key={word}
              entering={FadeInDown.delay(index * 50).springify()}
            >
              <TouchableOpacity
                style={styles.wordButton}
                onPress={() => handleWordTap(word)}
                activeOpacity={0.7}
              >
                <Text style={styles.wordText}>{word}</Text>
              </TouchableOpacity>
            </Animated.View>
          ))}
        </View>

        {/* Check Button */}
        {canCheck && !isCorrect && (
          <TouchableOpacity onPress={handleCheck} style={styles.checkButton}>
            <LinearGradient
              colors={[colors.jade, colors.jadeDark]}
              style={styles.checkGradient}
            >
              <Text style={styles.checkText}>Check Answer</Text>
              <Check size={20} color="#FFFFFF" />
            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* Success message */}
        {isCorrect && (
          <Animated.View entering={FadeIn} style={styles.successMessage}>
            <Check size={24} color={colors.jade} />
            <Text style={styles.successText}>Perfect!</Text>
          </Animated.View>
        )}

        {/* Show answer after 3 wrong attempts */}
        {isWrong && attempts >= 3 && !isCorrect && (
          <Animated.View entering={FadeIn} style={styles.hintSection}>
            <Text style={styles.hintText}>
              Correct order: <Text style={styles.hintAnswer}>{data.correctOrder.join('')}</Text>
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
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    ...shadows.md,
  },
  title: {
    ...typography.h2,
    marginBottom: spacing.sm,
  },
  instruction: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  answerArea: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    minHeight: 100,
    marginBottom: spacing.xl,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    ...shadows.sm,
  },
  answerAreaCorrect: {
    borderColor: colors.jade,
    borderStyle: 'solid',
    backgroundColor: colors.jadeSubtle,
  },
  answerAreaWrong: {
    borderColor: colors.vermilion,
    borderStyle: 'solid',
  },
  placeholderText: {
    fontSize: 15,
    color: colors.textTertiary,
    textAlign: 'center',
  },
  selectedWordsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
  },
  selectedWord: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surfaceTertiary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
  },
  selectedWordCorrect: {
    backgroundColor: colors.jade,
  },
  selectedWordText: {
    fontSize: 20,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  selectedWordTextCorrect: {
    color: '#FFFFFF',
  },
  wordsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  wordButton: {
    backgroundColor: colors.surface,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  wordText: {
    fontSize: 20,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  checkButton: {
    marginBottom: spacing.lg,
  },
  checkGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.full,
    gap: spacing.sm,
    ...shadows.md,
  },
  checkText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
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
