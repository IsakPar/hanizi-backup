/**
 * Placement Test Screen
 * Takes the actual placement test
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { X } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown, SlideInRight, FadeOut } from 'react-native-reanimated';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';

const { width } = Dimensions.get('window');

interface PlacementTestScreenProps {
  level: number;
  onComplete: (result: PlacementResult) => void;
  onCancel: () => void;
}

export interface PlacementResult {
  level: number;
  score: number;
  passed: boolean;
  totalQuestions: number;
  correctAnswers: number;
}

// Mock questions for demo - real ones come from R2
const MOCK_QUESTIONS = [
  { id: '1', hanzi: '你好', options: ['Hello', 'Goodbye', 'Thank you', 'Sorry'], correct: 0 },
  { id: '2', hanzi: '谢谢', options: ['Hello', 'Please', 'Thank you', 'Excuse me'], correct: 2 },
  { id: '3', hanzi: '再见', options: ['Hello', 'Goodbye', 'Good morning', 'Good night'], correct: 1 },
  { id: '4', hanzi: '对不起', options: ['Thank you', 'You\'re welcome', 'Sorry', 'Please'], correct: 2 },
  { id: '5', hanzi: '没关系', options: ['It\'s okay', 'I\'m sorry', 'Thank you', 'Goodbye'], correct: 0 },
  { id: '6', hanzi: '请', options: ['Sorry', 'Please', 'Thanks', 'Hello'], correct: 1 },
  { id: '7', hanzi: '是', options: ['No', 'Yes/Is', 'Not', 'Also'], correct: 1 },
  { id: '8', hanzi: '不', options: ['Yes', 'No/Not', 'Is', 'Are'], correct: 1 },
  { id: '9', hanzi: '我', options: ['You', 'He', 'I/Me', 'They'], correct: 2 },
  { id: '10', hanzi: '你', options: ['I', 'You', 'He', 'She'], correct: 1 },
];

export function PlacementTestScreen({ level, onComplete, onCancel }: PlacementTestScreenProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [questions, setQuestions] = useState(MOCK_QUESTIONS);

  useEffect(() => {
    // Simulate loading questions from backend
    const timer = setTimeout(() => setIsLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  const currentQuestion = questions[currentIndex];
  const progress = ((currentIndex + 1) / questions.length) * 100;

  const handleSelect = useCallback((optionIndex: number) => {
    if (showFeedback) return;
    
    setSelectedOption(optionIndex);
    setShowFeedback(true);

    const isCorrect = optionIndex === currentQuestion.correct;
    
    // Brief feedback then move on
    setTimeout(() => {
      setAnswers(prev => [...prev, isCorrect]);
      setSelectedOption(null);
      setShowFeedback(false);

      if (currentIndex < questions.length - 1) {
        setCurrentIndex(i => i + 1);
      } else {
        // Test complete
        const correctCount = [...answers, isCorrect].filter(Boolean).length;
        const score = Math.round((correctCount / questions.length) * 100);
        onComplete({
          level,
          score,
          passed: score >= 80,
          totalQuestions: questions.length,
          correctAnswers: correctCount,
        });
      }
    }, 800);
  }, [currentIndex, questions, currentQuestion, answers, showFeedback, level, onComplete]);

  if (isLoading) {
    return (
      <LinearGradient colors={[colors.background, colors.backgroundDeep]} style={styles.container}>
        <SafeAreaView style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.vermilion} />
          <Text style={styles.loadingText}>Loading HSK {level} test...</Text>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={[colors.background, colors.backgroundDeep]} style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeButton} onPress={onCancel}>
            <X size={24} color={colors.textSecondary} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>HSK {level} Placement</Text>
            <Text style={styles.headerProgress}>{currentIndex + 1} / {questions.length}</Text>
          </View>
          <View style={{ width: 40 }} />
        </View>

        {/* Progress bar with gradient */}
        <View style={styles.progressBar}>
          <LinearGradient
            colors={[colors.vermilion, colors.vermilionDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.progressFill, { width: `${progress}%` }]}
          />
        </View>

        {/* Question */}
        <View style={styles.questionContainer}>
          <Text style={styles.hanzi}>{currentQuestion.hanzi}</Text>
          <Text style={styles.prompt}>What does this mean?</Text>
        </View>

        {/* Options */}
        <View style={styles.options}>
          {currentQuestion.options.map((option, index) => {
            const isSelected = selectedOption === index;
            const isCorrect = index === currentQuestion.correct;
            const showCorrect = showFeedback && isCorrect;
            const showWrong = showFeedback && isSelected && !isCorrect;

            return (
              <TouchableOpacity
                key={index}
                style={[
                  styles.option,
                  showCorrect && styles.optionCorrect,
                  showWrong && styles.optionWrong,
                ]}
                onPress={() => handleSelect(index)}
                disabled={showFeedback}
                activeOpacity={0.8}
              >
                <Text style={[
                  styles.optionText,
                  showCorrect && styles.optionTextCorrect,
                  showWrong && styles.optionTextWrong,
                ]}>
                  {option}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Score indicator */}
        <View style={styles.scoreIndicator}>
          <Text style={styles.scoreText}>
            {answers.filter(Boolean).length} / {answers.length} correct
          </Text>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  loadingText: {
    ...typography.secondary,
    color: colors.textSecondary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    ...typography.h4,
  },
  headerProgress: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  progressBar: {
    height: 6,
    backgroundColor: colors.border,
    marginHorizontal: spacing.xl,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  questionContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  hanzi: {
    fontSize: 72,
    fontWeight: '300',
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  prompt: {
    ...typography.secondary,
    color: colors.textSecondary,
  },
  options: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  option: {
    backgroundColor: colors.surface,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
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
  optionText: {
    ...typography.bodyMedium,
  },
  optionTextCorrect: {
    color: colors.jade,
  },
  optionTextWrong: {
    color: colors.vermilion,
  },
  scoreIndicator: {
    paddingBottom: spacing.xl,
    alignItems: 'center',
  },
  scoreText: {
    ...typography.caption,
    color: colors.textTertiary,
  },
});
