/**
 * QuizMode - Multiple choice practice
 *
 * Premium design with elegant option cards.
 * Max 3 attempts before fail.
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { Check, X, Volume2, Loader } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { PracticeWord, McqResult } from '../../../types/practice';
import { colors, typography, spacing, borderRadius, shadows } from '../../../theme';

const MAX_ATTEMPTS = 3;

interface QuizModeProps {
  word: PracticeWord;
  onResult: (result: McqResult) => void;
  showPinyin?: boolean;
  onPlayAudio: () => void;
  isAudioPlaying?: boolean;
  isAudioLoading?: boolean;
}

export function QuizMode({
  word,
  onResult,
  showPinyin = true,
  onPlayAudio,
  isAudioPlaying = false,
  isAudioLoading = false,
}: QuizModeProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const cardStartTime = useRef(Date.now());

  // Shake animation for wrong answers
  const shakeAnimation = useRef(new Animated.Value(0)).current;

  const options = word.options || [word.meaning, 'Option B', 'Option C', 'Option D'];
  const correctIndex = options.findIndex(opt => opt === word.meaning);

  // Reset state when word changes
  useEffect(() => {
    setSelectedIndex(null);
    setAttempts(0);
    setShowResult(false);
    setIsCorrect(false);
    cardStartTime.current = Date.now();
    shakeAnimation.setValue(0);
  }, [word.id]);

  // Shake effect
  const shake = useCallback(() => {
    Animated.sequence([
      Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  }, [shakeAnimation]);

  // Handle option selection
  const handleSelect = useCallback((index: number) => {
    if (showResult) return;

    setSelectedIndex(index);
    const correct = index === correctIndex;
    const newAttempts = attempts + 1;
    setAttempts(newAttempts);

    if (correct) {
      setIsCorrect(true);
      setShowResult(true);

      // Auto-advance after delay
      setTimeout(() => {
        const durationMs = Date.now() - cardStartTime.current;
        onResult({
          kind: 'mcq',
          attempts: newAttempts,
          durationMs,
        });
      }, 800);
    } else {
      shake();

      // Check if max attempts reached
      if (newAttempts >= MAX_ATTEMPTS) {
        setIsCorrect(false);
        setShowResult(true);

        // Auto-advance after showing correct answer
        setTimeout(() => {
          const durationMs = Date.now() - cardStartTime.current;
          onResult({
            kind: 'mcq',
            attempts: newAttempts + 1, // 4 = failed
            durationMs,
            selected: options[index], // Track wrong answer for confusion pairs
          });
        }, 1500);
      } else {
        // Reset selection for next attempt
        setTimeout(() => setSelectedIndex(null), 300);
      }
    }
  }, [attempts, correctIndex, showResult, shake, onResult]);

  // Get option style based on state
  const getOptionStyle = (index: number) => {
    if (!showResult) {
      if (selectedIndex === index && !isCorrect) {
        return styles.optionWrong;
      }
      return {};
    }

    if (index === correctIndex) {
      return styles.optionCorrect;
    }
    if (selectedIndex === index && !isCorrect) {
      return styles.optionWrong;
    }
    return styles.optionDisabled;
  };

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
          {showPinyin && <Text style={styles.pinyin}>{word.pinyin}</Text>}
        </LinearGradient>
      </View>

      {/* Options */}
      <Animated.View
        style={[
          styles.optionsContainer,
          { transform: [{ translateX: shakeAnimation }] },
        ]}
      >
        {options.map((option, index) => (
          <TouchableOpacity
            key={index}
            activeOpacity={showResult ? 1 : 0.7}
            onPress={() => handleSelect(index)}
            disabled={showResult}
          >
            <View style={[styles.option, getOptionStyle(index)]}>
              <Text
                style={[
                  styles.optionText,
                  showResult && index === correctIndex && styles.optionTextCorrect,
                  showResult && selectedIndex === index && !isCorrect && styles.optionTextWrong,
                ]}
              >
                {option}
              </Text>

              {/* Result icons */}
              {showResult && index === correctIndex && (
                <Check size={20} color={colors.jade} />
              )}
              {showResult && selectedIndex === index && !isCorrect && (
                <X size={20} color={colors.vermilion} />
              )}
            </View>
          </TouchableOpacity>
        ))}
      </Animated.View>

      {/* Result feedback */}
      {showResult && (
        <View style={styles.feedbackContainer}>
          <Text style={[
            styles.feedbackText,
            isCorrect ? { color: colors.jade } : { color: colors.vermilion }
          ]}>
            {isCorrect
              ? attempts === 1 ? 'Perfect!' : 'Correct!'
              : 'The correct answer is highlighted'}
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
    marginBottom: spacing.xl,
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
    fontSize: 56,
    fontWeight: '300',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  pinyin: {
    fontSize: 20,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  optionsContainer: {
    gap: spacing.md,
  },
  option: {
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
    backgroundColor: colors.jadeSubtle,
    borderColor: colors.jade,
  },
  optionWrong: {
    backgroundColor: colors.vermilionSubtle,
    borderColor: colors.vermilion,
  },
  optionDisabled: {
    opacity: 0.5,
  },
  optionText: {
    ...typography.bodyMedium,
    flex: 1,
  },
  optionTextCorrect: {
    color: colors.jade,
    fontWeight: '600',
  },
  optionTextWrong: {
    color: colors.vermilion,
  },
  feedbackContainer: {
    marginTop: spacing.xl,
    alignItems: 'center',
  },
  feedbackText: {
    ...typography.bodyMedium,
  },
});
