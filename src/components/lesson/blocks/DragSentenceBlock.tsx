/**
 * DragSentenceBlock
 *
 * Drag words to build a sentence in correct order.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { FadeInDown, FadeIn, Easing } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Shuffle, Check } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { DragSentenceBlockContent, BlockResult } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows } from '../../../theme';
import { LessonSettingsState } from '../LessonSettings';
import {
  useExerciseState,
  BlockBottomActions,
  BlockHeader,
  WordChip,
  WordChipVariant,
} from './shared';

interface EnrichedWord {
  hanzi: string;
  pinyin?: string;
}

interface DragSentenceBlockProps {
  data: DragSentenceBlockContent;
  onNext: (result?: BlockResult) => void;
  settings?: LessonSettingsState;
}

export function DragSentenceBlock({ data, onNext, settings }: DragSentenceBlockProps) {
  const [selectedWords, setSelectedWords] = useState<EnrichedWord[]>([]);
  const [availableWords, setAvailableWords] = useState<EnrichedWord[]>([]);

  const { isCorrect, isWrong, markCorrect, markWrong, reset } = useExerciseState({ onNext });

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
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedWords([...selectedWords, word]);
    setAvailableWords(availableWords.filter((_, i) => i !== index));
  };

  const handleRemoveWord = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const word = selectedWords[index];
    setAvailableWords([...availableWords, word]);
    setSelectedWords(selectedWords.filter((_, i) => i !== index));
  };

  const handleCheck = () => {
    const selectedHanzi = selectedWords.map(w => w.hanzi).join('');
    const correctHanzi = data.correctOrder.join('');

    if (selectedHanzi === correctHanzi) {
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

  const canCheck = selectedWords.length === data.correctOrder.length;

  const getChipVariant = (): WordChipVariant => {
    if (isCorrect) return 'correct';
    if (isWrong) return 'wrong';
    return 'selected';
  };

  const wordEnterAnimation = (index: number) =>
    FadeInDown.delay(index * 50).duration(300).easing(Easing.out(Easing.cubic));

  return (
    <View style={styles.container}>
      {/* Main Content */}
      <View style={styles.content}>
        <BlockHeader
          icon={<Shuffle size={16} color={colors.vermilion} />}
          label="Build the sentence"
          instruction={data.english}
        />

        {/* Answer Area */}
        <Animated.View
          entering={FadeInDown.delay(100).duration(300).easing(Easing.out(Easing.cubic))}
        >
          <LinearGradient
            colors={
              isCorrect
                ? [colors.jade, colors.jadeLight]
                : isWrong
                ? [colors.vermilion, colors.vermilionLight]
                : ['#E8E4DF', '#D4CFC8']
            }
            style={styles.answerGradientBorder}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={[
              styles.answerCard,
              isCorrect && styles.answerCardCorrect,
              isWrong && styles.answerCardWrong,
            ]}>
              <View style={styles.answerContent}>
                {selectedWords.length === 0 ? (
                  <View style={styles.placeholderContainer}>
                    <View style={styles.placeholderDots}>
                      <View style={styles.placeholderDot} />
                      <View style={styles.placeholderDot} />
                      <View style={styles.placeholderDot} />
                    </View>
                    <Text style={styles.placeholderText}>Tap words to build</Text>
                  </View>
                ) : (
                  <View style={styles.selectedWords}>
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

              {isCorrect && (
                <Animated.View
                  entering={FadeIn.duration(200)}
                  style={styles.successBadge}
                >
                  <Check size={18} color="#FFFFFF" strokeWidth={3} />
                </Animated.View>
              )}
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Word Bank */}
        <Animated.View
          entering={FadeInDown.delay(200).duration(300).easing(Easing.out(Easing.cubic))}
          style={styles.wordBankSection}
        >
          <Text style={styles.wordBankLabel}>Available words</Text>
          <View style={styles.wordBank}>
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

            {availableWords.length === 0 && (
              <Text style={styles.emptyBankText}>All words placed</Text>
            )}
          </View>
        </Animated.View>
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
    paddingHorizontal: spacing.xl,
    paddingTop: 100,
  },

  // Answer Card
  answerGradientBorder: {
    borderRadius: borderRadius.xl + 2,
    padding: 3,
    marginBottom: spacing.xl,
  },
  answerCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    minHeight: 100,
    position: 'relative',
  },
  answerCardCorrect: {
    backgroundColor: '#F0FDF4',
  },
  answerCardWrong: {
    backgroundColor: '#FEF2F2',
  },
  answerContent: {
    flex: 1,
    justifyContent: 'center',
    minHeight: 64,
  },
  placeholderContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  placeholderDots: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  placeholderDot: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.surfaceTertiary,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  placeholderText: {
    fontSize: 14,
    color: colors.textMuted,
  },
  selectedWords: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  successBadge: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.jade,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },

  // Word Bank
  wordBankSection: {
    marginTop: spacing.md,
  },
  wordBankLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  wordBank: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
    minHeight: 60,
    alignItems: 'center',
  },
  emptyBankText: {
    fontSize: 14,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
});
