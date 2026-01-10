/**
 * ScrambleBlock
 *
 * Reorder scrambled words to form the correct sentence.
 * Uses enriched word data for pinyin display.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Animated, { FadeInDown, FadeIn, Easing } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Shuffle, Check, ArrowRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { ScrambleBlockContent, BlockResult } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows } from '../../../theme';
import { LessonSettingsState } from '../LessonSettings';
import {
  useExerciseState,
  BlockHeader,
  BlockBottomActions,
  WordChip,
  WordChipVariant,
} from './shared';

interface EnrichedWord {
  hanzi: string;
  pinyin?: string;
}

interface ScrambleBlockProps {
  data: ScrambleBlockContent;
  onNext: (result?: BlockResult) => void;
  settings?: LessonSettingsState;
}

export function ScrambleBlock({ data, onNext, settings }: ScrambleBlockProps) {
  const [selectedWords, setSelectedWords] = useState<EnrichedWord[]>([]);
  const [availableWords, setAvailableWords] = useState<EnrichedWord[]>([]);

  const { isCorrect, isWrong, attempts, markCorrect, markWrong, reset, submitResult } =
    useExerciseState({ onNext });

  const showPinyin = settings?.showPinyin ?? true;

  // Build enriched words from segments or segmentsEnriched
  const enrichedSegments = useMemo((): EnrichedWord[] => {
    if (data.segmentsEnriched?.length) {
      return data.segmentsEnriched;
    }
    return data.segments.map(s => ({ hanzi: s }));
  }, [data.segments, data.segmentsEnriched]);

  // Initialize available words (shuffled)
  useEffect(() => {
    const shuffled = [...enrichedSegments].sort(() => Math.random() - 0.5);
    setAvailableWords(shuffled);
    setSelectedWords([]);
  }, [enrichedSegments]);

  const handleSelectWord = (word: EnrichedWord, index: number) => {
    if (isCorrect) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedWords([...selectedWords, word]);
    setAvailableWords(availableWords.filter((_, i) => i !== index));
  };

  const handleRemoveWord = (index: number) => {
    if (isCorrect) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const word = selectedWords[index];
    setAvailableWords([...availableWords, word]);
    setSelectedWords(selectedWords.filter((_, i) => i !== index));
  };

  const handleCheck = () => {
    const selectedHanzi = selectedWords.map(w => w.hanzi);
    const isOrderCorrect = selectedHanzi.every((word, index) => word === data.correctOrder[index]);

    if (isOrderCorrect) {
      markCorrect();
    } else {
      markWrong();
    }
  };

  const handleReset = () => {
    reset();
    const shuffled = [...enrichedSegments].sort(() => Math.random() - 0.5);
    setAvailableWords(shuffled);
    setSelectedWords([]);
  };

  const handleContinue = () => {
    submitResult(false);
  };

  const canCheck = selectedWords.length === data.segments.length;

  const getChipVariant = (): WordChipVariant => {
    if (isCorrect) return 'correct';
    if (isWrong) return 'wrong';
    return 'selected';
  };

  const wordEnterAnimation = (index: number) =>
    FadeInDown.delay(index * 50).duration(300).easing(Easing.out(Easing.cubic));

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <BlockHeader
            icon={<Shuffle size={16} color={colors.vermilion} />}
            label="Build the sentence"
            instruction={data.english}
          />

          {/* Answer Area */}
          <View style={[
            styles.answerArea,
            isCorrect && styles.answerAreaCorrect,
            isWrong && styles.answerAreaWrong,
          ]}>
            {selectedWords.length === 0 ? (
              <Text style={styles.placeholderText}>Tap words below to build the sentence</Text>
            ) : (
              <View style={styles.selectedWordsContainer}>
                {selectedWords.map((word, index) => (
                  <WordChip
                    key={`selected-${index}`}
                    hanzi={word.hanzi}
                    pinyin={word.pinyin}
                    showPinyin={showPinyin}
                    variant={getChipVariant()}
                    onPress={() => !isCorrect && handleRemoveWord(index)}
                    disabled={isCorrect}
                  />
                ))}
              </View>
            )}
          </View>

          {/* Available Words */}
          <View style={styles.wordsContainer}>
            {availableWords.map((word, index) => (
              <Animated.View
                key={`available-${word.hanzi}-${index}`}
                entering={wordEnterAnimation(index)}
              >
                <WordChip
                  hanzi={word.hanzi}
                  pinyin={word.pinyin}
                  showPinyin={showPinyin}
                  onPress={() => handleSelectWord(word, index)}
                />
              </Animated.View>
            ))}
          </View>

          {/* Show answer after 3 wrong attempts */}
          {isWrong && attempts >= 3 && !isCorrect && (
            <Animated.View entering={FadeIn.duration(200)} style={styles.hintSection}>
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

      {/* Fixed Bottom Actions */}
      <BlockBottomActions
        canCheck={canCheck}
        isCorrect={isCorrect}
        showReset={selectedWords.length > 0}
        onCheck={handleCheck}
        onReset={handleReset}
        placeholderText="Select words above to continue"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.xl,
    paddingTop: 80,
    paddingBottom: 40,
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
    alignItems: 'center',
  },
  wordsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xl,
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
