/**
 * BuildSentenceBlock
 *
 * Fill in the blank with the correct word option.
 * Uses enriched word data for pinyin display.
 */

import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Animated, { FadeInDown, FadeIn, Easing } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { PenTool, Check, ArrowRight } from 'lucide-react-native';
import { BuildSentenceBlockContent, BlockResult } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows } from '../../../theme';
import { LessonSettingsState } from '../LessonSettings';
import { useExerciseState, BlockHeader, WordChip } from './shared';

interface EnrichedWord {
  hanzi: string;
  pinyin?: string;
}

interface BuildSentenceBlockProps {
  data: BuildSentenceBlockContent;
  onNext: (result?: BlockResult) => void;
  settings?: LessonSettingsState;
}

export function BuildSentenceBlock({ data, onNext, settings }: BuildSentenceBlockProps) {
  const [selectedOption, setSelectedOption] = useState<string | null>(null);

  const { isCorrect, isWrong, attempts, markCorrect, markWrong, submitResult } =
    useExerciseState({ onNext });

  const showPinyin = settings?.showPinyin ?? true;

  // Build enriched options from optionsEnriched or raw options
  const enrichedOptions = useMemo((): EnrichedWord[] => {
    if (data.optionsEnriched?.length) {
      return data.optionsEnriched;
    }
    return data.options.map(o => ({ hanzi: o }));
  }, [data.options, data.optionsEnriched]);

  // Shuffle options but keep them stable
  const [shuffledOptions] = useState(() =>
    [...enrichedOptions].sort(() => Math.random() - 0.5)
  );

  // Get pinyin for the selected option
  const getSelectedPinyin = (): string | undefined => {
    if (!selectedOption) return undefined;
    const enriched = enrichedOptions.find(o => o.hanzi === selectedOption);
    return enriched?.pinyin;
  };

  const handleSelectOption = (option: EnrichedWord) => {
    if (isCorrect) return;

    setSelectedOption(option.hanzi);

    if (option.hanzi === data.correctAnswer) {
      markCorrect();
    } else {
      markWrong();
    }
  };

  const handleContinue = () => {
    submitResult(false);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <BlockHeader
          icon={<PenTool size={16} color={colors.vermilion} />}
          label="Complete the sentence"
          instruction={data.english}
        />

        {/* Sentence with blank */}
        <View style={styles.sentenceCard}>
          <View style={styles.sentenceRow}>
            {data.sentenceParts.map((part, index) => {
              const elements = [];
              
              if (part) {
                elements.push(
                  <Text key={`part-${index}`} style={styles.sentencePart}>{part}</Text>
                );
              }
              
              if (index < data.sentenceParts.length - 1) {
                elements.push(
                  <View 
                    key={`blank-${index}`}
                    style={[
                      styles.blankContainer,
                      selectedOption && styles.blankFilled,
                      isCorrect && styles.blankCorrect,
                      isWrong && styles.blankWrong,
                    ]}
                  >
                    <View style={styles.blankContent}>
                      <Text style={[
                        styles.blankText,
                        selectedOption && styles.blankTextFilled,
                        isCorrect && styles.blankTextCorrect,
                      ]}>
                        {selectedOption || '___'}
                      </Text>
                      {showPinyin && selectedOption && getSelectedPinyin() && (
                        <Text style={styles.blankPinyin}>{getSelectedPinyin()}</Text>
                      )}
                    </View>
                  </View>
                );
              }
              
              return elements;
            })}
          </View>
        </View>

        {/* Options using WordChip */}
        <View style={styles.optionsContainer}>
          {shuffledOptions.map((option, index) => {
            const isSelected = selectedOption === option.hanzi;
            const isThisCorrect = isCorrect && isSelected;
            const isThisWrong = isWrong && isSelected;

            return (
              <Animated.View
                key={`${option.hanzi}-${index}`}
                entering={FadeInDown.delay(index * 80).duration(300).easing(Easing.out(Easing.cubic))}
              >
                <WordChip
                  hanzi={option.hanzi}
                  pinyin={option.pinyin}
                  showPinyin={showPinyin}
                  variant={isThisCorrect ? 'correct' : isThisWrong ? 'wrong' : 'default'}
                  onPress={() => handleSelectOption(option)}
                  disabled={isCorrect}
                  size="large"
                />
              </Animated.View>
            );
          })}
        </View>

        {/* Success message */}
        {isCorrect && (
          <Animated.View entering={FadeIn.duration(200)} style={styles.successMessage}>
            <Check size={24} color={colors.jade} />
            <Text style={styles.successText}>Correct!</Text>
          </Animated.View>
        )}

        {/* Continue after too many wrong attempts */}
        {isWrong && attempts >= 3 && !isCorrect && (
          <Animated.View entering={FadeIn.duration(200)} style={styles.hintSection}>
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
    paddingTop: 80,
    paddingBottom: 40,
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
  blankContent: {
    alignItems: 'center',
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
  blankTextCorrect: {
    color: colors.jade,
  },
  blankPinyin: {
    fontSize: 12,
    color: colors.textTertiary,
    marginTop: 2,
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xl,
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
