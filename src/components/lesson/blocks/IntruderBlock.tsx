/**
 * IntruderBlock
 *
 * Find and remove the word that doesn't belong.
 * Uses enriched word data for pinyin display.
 */

import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Animated, { FadeInDown, FadeIn, Easing } from 'react-native-reanimated';
import { Search, Check, ArrowRight } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { IntruderBlockContent, BlockResult } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows } from '../../../theme';
import { LessonSettingsState } from '../LessonSettings';
import { useExerciseState, BlockHeader, WordChip } from './shared';

interface EnrichedSegment {
  hanzi: string;
  pinyin?: string;
  isIntruder: boolean;
}

interface IntruderBlockProps {
  data: IntruderBlockContent;
  onNext: (result?: BlockResult) => void;
  settings?: LessonSettingsState;
}

export function IntruderBlock({ data, onNext, settings }: IntruderBlockProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const { isCorrect, isWrong, attempts, markCorrect, markWrong, submitResult } =
    useExerciseState({ onNext });

  const showPinyin = settings?.showPinyin ?? true;

  // Build enriched segments from segmentsEnriched or raw segments
  const enrichedSegments = useMemo((): EnrichedSegment[] => {
    if (data.segmentsEnriched?.length) {
      return data.segmentsEnriched.map((s, i) => ({
        hanzi: s.hanzi,
        pinyin: s.pinyin,
        isIntruder: s.isIntruder ?? data.segments[i]?.isIntruder ?? false,
      }));
    }
    return data.segments.map(s => ({
      hanzi: s.text,
      pinyin: undefined,
      isIntruder: s.isIntruder,
    }));
  }, [data.segments, data.segmentsEnriched]);

  const handleSelectWord = (index: number) => {
    if (isCorrect) return;

    setSelectedIndex(index);

    const segment = enrichedSegments[index];
    if (segment.isIntruder) {
      markCorrect();
    } else {
      markWrong();
    }
  };

  const handleContinue = () => {
    submitResult(false);
  };

  const intruderIndex = enrichedSegments.findIndex(s => s.isIntruder);
  const intruderWord = enrichedSegments[intruderIndex];

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <BlockHeader
          icon={<Search size={16} color={colors.vermilion} />}
          label="Find the mistake"
          instruction="Tap the word that doesn't belong"
        />

        {/* Words using WordChip */}
        <View style={styles.wordsContainer}>
          {enrichedSegments.map((segment, index) => {
            const isSelected = selectedIndex === index;
            const isThisCorrect = isCorrect && isSelected;
            const isThisWrong = isWrong && isSelected;

            return (
              <Animated.View
                key={index}
                entering={FadeInDown.delay(index * 80).duration(300).easing(Easing.out(Easing.cubic))}
              >
                <WordChip
                  hanzi={segment.hanzi}
                  pinyin={segment.pinyin}
                  showPinyin={showPinyin}
                  variant={isThisCorrect ? 'wrong' : isThisWrong ? 'wrong' : 'default'}
                  onPress={() => handleSelectWord(index)}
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
            <Text style={styles.successText}>Found it!</Text>
          </Animated.View>
        )}

        {/* Hint after wrong attempts */}
        {isWrong && attempts >= 3 && !isCorrect && (
          <Animated.View entering={FadeIn.duration(200)} style={styles.hintSection}>
            <Text style={styles.hintText}>
              The intruder is: <Text style={styles.hintAnswer}>{intruderWord?.hanzi}</Text>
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
  wordsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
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
