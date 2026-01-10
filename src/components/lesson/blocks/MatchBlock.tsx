/**
 * MatchBlock
 *
 * Match pairs of words (e.g., hanzi to meaning).
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Animated, { FadeInDown, FadeIn, Easing } from 'react-native-reanimated';
import { Shuffle, Check } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { MatchBlockContent, BlockResult } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows } from '../../../theme';

interface MatchBlockProps {
  data: MatchBlockContent;
  onNext: (result?: BlockResult) => void;
}

export function MatchBlock({ data, onNext }: MatchBlockProps) {
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [matchedPairs, setMatchedPairs] = useState<Set<string>>(new Set());
  const [wrongAttempt, setWrongAttempt] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [startTime] = useState(Date.now());

  // Shuffle options independently
  const [shuffledLeft] = useState(() =>
    [...data.pairs].sort(() => Math.random() - 0.5)
  );
  const [shuffledRight] = useState(() =>
    [...data.pairs].sort(() => Math.random() - 0.5)
  );

  const isComplete = matchedPairs.size === data.pairs.length;

  const handleLeftPress = (pairId: string) => {
    if (matchedPairs.has(pairId)) return;
    setSelectedLeft(pairId);
    setWrongAttempt(false);

    if (selectedRight) {
      checkMatch(pairId, selectedRight);
    }
  };

  const handleRightPress = (pairId: string) => {
    if (matchedPairs.has(pairId)) return;
    setSelectedRight(pairId);
    setWrongAttempt(false);

    if (selectedLeft) {
      checkMatch(selectedLeft, pairId);
    }
  };

  const checkMatch = (leftId: string, rightId: string) => {
    setAttempts(attempts + 1);

    if (leftId === rightId) {
      // Match found
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const newMatched = new Set(matchedPairs);
      newMatched.add(leftId);
      setMatchedPairs(newMatched);
      setSelectedLeft(null);
      setSelectedRight(null);

      // Check if all matched
      if (newMatched.size === data.pairs.length) {
        setTimeout(() => {
          onNext({
            correct: true,
            durationMs: Date.now() - startTime,
            attempts: attempts + 1,
          });
        }, 800);
      }
    } else {
      // Wrong match
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setWrongAttempt(true);
      setTimeout(() => {
        setSelectedLeft(null);
        setSelectedRight(null);
        setWrongAttempt(false);
      }, 500);
    }
  };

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
          <Text style={styles.title}>Match the Pairs</Text>
          <Text style={styles.subtitle}>
            {matchedPairs.size} / {data.pairs.length} matched
          </Text>
        </View>

        {/* Matching Grid */}
        <View style={styles.matchingContainer}>
          {/* Left Column */}
          <View style={styles.column}>
            {shuffledLeft.map((pair, index) => {
              const isMatched = matchedPairs.has(pair.id);
              const isSelected = selectedLeft === pair.id;
              const isWrong = wrongAttempt && isSelected;

              return (
                <Animated.View
                  key={pair.id}
                  entering={FadeInDown.delay(index * 60).duration(300).easing(Easing.out(Easing.cubic))}
                >
                  <TouchableOpacity
                    style={[
                      styles.matchItem,
                      isMatched && styles.matchItemMatched,
                      isSelected && styles.matchItemSelected,
                      isWrong && styles.matchItemWrong,
                    ]}
                    onPress={() => handleLeftPress(pair.id)}
                    disabled={isMatched}
                    activeOpacity={0.7}
                  >
                    <Text style={[
                      styles.matchText,
                      styles.matchTextHanzi,
                      isMatched && styles.matchTextMatched,
                    ]}>
                      {pair.left}
                    </Text>
                    {isMatched && (
                      <Check size={16} color={colors.jade} style={styles.checkIcon} />
                    )}
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </View>

          {/* Right Column */}
          <View style={styles.column}>
            {shuffledRight.map((pair, index) => {
              const isMatched = matchedPairs.has(pair.id);
              const isSelected = selectedRight === pair.id;
              const isWrong = wrongAttempt && isSelected;

              return (
                <Animated.View
                  key={pair.id}
                  entering={FadeInDown.delay(index * 60 + 30).duration(300).easing(Easing.out(Easing.cubic))}
                >
                  <TouchableOpacity
                    style={[
                      styles.matchItem,
                      isMatched && styles.matchItemMatched,
                      isSelected && styles.matchItemSelected,
                      isWrong && styles.matchItemWrong,
                    ]}
                    onPress={() => handleRightPress(pair.id)}
                    disabled={isMatched}
                    activeOpacity={0.7}
                  >
                    <Text style={[
                      styles.matchText,
                      isMatched && styles.matchTextMatched,
                    ]}>
                      {pair.right}
                    </Text>
                    {isMatched && (
                      <Check size={16} color={colors.jade} style={styles.checkIcon} />
                    )}
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </View>
        </View>

        {/* Success message */}
        {isComplete && (
          <Animated.View entering={FadeIn} style={styles.successMessage}>
            <Check size={24} color={colors.jade} />
            <Text style={styles.successText}>All matched!</Text>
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
  header: {
    alignItems: 'center',
    marginBottom: spacing.xl,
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
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  matchingContainer: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  column: {
    flex: 1,
    gap: spacing.sm,
  },
  matchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    minHeight: 56,
    ...shadows.sm,
  },
  matchItemSelected: {
    borderColor: colors.vermilion,
    backgroundColor: colors.vermilionSubtle,
  },
  matchItemMatched: {
    borderColor: colors.jade,
    backgroundColor: colors.jadeSubtle,
    opacity: 0.8,
  },
  matchItemWrong: {
    borderColor: colors.vermilion,
    backgroundColor: colors.vermilionSubtle,
  },
  matchText: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  matchTextHanzi: {
    fontSize: 20,
  },
  matchTextMatched: {
    color: colors.jade,
  },
  checkIcon: {
    position: 'absolute',
    right: 8,
    top: 8,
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
});
