/**
 * TypingMode - Pinyin input practice
 *
 * Premium design with elegant input field.
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Keyboard,
} from 'react-native';
import { Check, X, ArrowRight, Volume2, Loader } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { PracticeWord, TypingResult } from '../../../types/practice';
import { colors, typography, spacing, borderRadius, shadows } from '../../../theme';

interface TypingModeProps {
  word: PracticeWord;
  onResult: (result: TypingResult) => void;
  onPlayAudio: () => void;
  isAudioPlaying?: boolean;
  isAudioLoading?: boolean;
}

// Normalize pinyin for comparison (remove tones, spaces)
function normalizePinyin(pinyin: string): string {
  return pinyin
    .toLowerCase()
    .replace(/[āáǎà]/g, 'a')
    .replace(/[ēéěè]/g, 'e')
    .replace(/[īíǐì]/g, 'i')
    .replace(/[ōóǒò]/g, 'o')
    .replace(/[ūúǔù]/g, 'u')
    .replace(/[ǖǘǚǜü]/g, 'v')
    .replace(/\s+/g, '')
    .trim();
}

export function TypingMode({
  word,
  onResult,
  onPlayAudio,
  isAudioPlaying = false,
  isAudioLoading = false,
}: TypingModeProps) {
  const [input, setInput] = useState('');
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const cardStartTime = useRef(Date.now());

  // Reset state when word changes
  useEffect(() => {
    setInput('');
    setShowResult(false);
    setIsCorrect(false);
    cardStartTime.current = Date.now();

    // Focus input
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 300);
    return () => clearTimeout(timer);
  }, [word.id]);

  // Submit answer
  const handleSubmit = useCallback(() => {
    if (!input.trim() || showResult) return;

    Keyboard.dismiss();

    const normalizedInput = normalizePinyin(input);
    const normalizedAnswer = normalizePinyin(word.pinyin);
    const correct = normalizedInput === normalizedAnswer;

    setIsCorrect(correct);
    setShowResult(true);

    // Auto-advance after delay
    setTimeout(() => {
      const durationMs = Date.now() - cardStartTime.current;
      onResult({
        kind: 'typing',
        correct,
        durationMs,
      });
    }, correct ? 800 : 1500);
  }, [input, word.pinyin, showResult, onResult]);

  return (
    <View style={styles.container}>
      {/* Question card */}
      <View style={styles.questionCard}>
        <LinearGradient
          colors={['#FFFFFF', '#FAFAF9']}
          style={styles.questionGradient}
        >
          {/* Audio button */}
          <TouchableOpacity
            style={[
              styles.audioButton,
              isAudioPlaying && styles.audioButtonActive,
            ]}
            onPress={() => !isAudioLoading && onPlayAudio()}
            activeOpacity={0.7}
            disabled={isAudioLoading}
          >
            {isAudioLoading ? (
              <Loader size={20} color={colors.vermilion} />
            ) : (
              <Volume2
                size={20}
                color={isAudioPlaying ? '#FFFFFF' : colors.vermilion}
              />
            )}
          </TouchableOpacity>
          <Text style={styles.hanzi}>{word.hanzi}</Text>
          <Text style={styles.meaning}>{word.meaning}</Text>
        </LinearGradient>
      </View>

      {/* Input area */}
      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Type the pinyin:</Text>

        <View style={[
          styles.inputWrapper,
          showResult && isCorrect && styles.inputCorrect,
          showResult && !isCorrect && styles.inputWrong,
        ]}>
          <TextInput
            ref={inputRef}
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="e.g., nǐ hǎo"
            placeholderTextColor={colors.textTertiary}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
            editable={!showResult}
          />

          {!showResult ? (
            <TouchableOpacity
              style={styles.submitButton}
              onPress={handleSubmit}
              disabled={!input.trim()}
              activeOpacity={0.7}
            >
              <ArrowRight
                size={22}
                color={input.trim() ? colors.vermilion : colors.textTertiary}
              />
            </TouchableOpacity>
          ) : (
            <View style={styles.resultIcon}>
              {isCorrect ? (
                <Check size={24} color={colors.jade} />
              ) : (
                <X size={24} color={colors.vermilion} />
              )}
            </View>
          )}
        </View>

        {/* Show correct answer on wrong */}
        {showResult && !isCorrect && (
          <View style={styles.correctAnswerContainer}>
            <Text style={styles.correctAnswerLabel}>Correct answer:</Text>
            <Text style={styles.correctAnswer}>{word.pinyin}</Text>
          </View>
        )}

        {/* Success message */}
        {showResult && isCorrect && (
          <View style={styles.successContainer}>
            <Text style={styles.successText}>Perfect!</Text>
          </View>
        )}
      </View>

      {/* Hint */}
      {!showResult && (
        <View style={styles.hintContainer}>
          <Text style={styles.hintText}>
            Tip: Tone marks are optional. "ni hao" works too!
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.xl,
  },
  questionCard: {
    marginBottom: spacing.xxl,
    borderRadius: borderRadius.xxl,
    ...shadows.lg,
  },
  questionGradient: {
    padding: spacing.xxl,
    borderRadius: borderRadius.xxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    position: 'relative',
  },
  audioButton: {
    position: 'absolute',
    top: spacing.lg,
    right: spacing.lg,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.vermilionSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  audioButtonActive: {
    backgroundColor: colors.vermilion,
  },
  hanzi: {
    fontSize: 64,
    fontWeight: '300',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  meaning: {
    ...typography.h3,
    color: colors.textSecondary,
  },
  inputContainer: {
    gap: spacing.md,
  },
  inputLabel: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    borderWidth: 2,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    ...shadows.md,
  },
  inputCorrect: {
    borderColor: colors.jade,
    backgroundColor: colors.jadeSubtle,
  },
  inputWrong: {
    borderColor: colors.vermilion,
    backgroundColor: colors.vermilionSubtle,
  },
  input: {
    flex: 1,
    fontSize: 20,
    color: colors.textPrimary,
    paddingVertical: spacing.lg,
  },
  submitButton: {
    padding: spacing.sm,
  },
  resultIcon: {
    padding: spacing.sm,
  },
  correctAnswerContainer: {
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  correctAnswerLabel: {
    ...typography.caption,
    marginBottom: spacing.xs,
  },
  correctAnswer: {
    fontSize: 24,
    fontWeight: '600',
    color: colors.vermilion,
  },
  successContainer: {
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  successText: {
    ...typography.h3,
    color: colors.jade,
  },
  hintContainer: {
    marginTop: 'auto',
    padding: spacing.lg,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: borderRadius.lg,
  },
  hintText: {
    ...typography.caption,
    textAlign: 'center',
  },
});
