/**
 * CourseProgressCard - Progress overview card for Learn screen
 */

import React, { forwardRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BookOpen, Target, Sparkles, Play } from 'lucide-react-native';
import { BrushProgress } from '../../components/BrushStroke';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import type { LevelVocabStats, NextLessonInfo } from './useLearnProgress';

interface CourseProgressCardProps {
  level: number;
  overallProgress: number;
  vocabStats: LevelVocabStats;
  recentAccuracy: number;
  nextLesson: NextLessonInfo | null;
  onStartLesson: () => void;
  nextUpRef?: React.RefObject<View | null>;
}

export const CourseProgressCard = forwardRef<View, CourseProgressCardProps>(
  function CourseProgressCard(
    {
      level,
      overallProgress,
      vocabStats,
      recentAccuracy,
      nextLesson,
      onStartLesson,
      nextUpRef,
    },
    ref
  ) {
    return (
      <View ref={ref} collapsable={false} style={styles.container}>
        <LinearGradient
          colors={['#FFFFFF', '#FAFAF9']}
          style={styles.gradient}
        >
          <View style={styles.header}>
            <Text style={styles.title}>HSK {level} Progress</Text>
            <Text style={styles.percent}>{overallProgress}%</Text>
          </View>

          <BrushProgress progress={overallProgress} height={6} variant="vermilion" />

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <BookOpen size={18} color={colors.jade} />
              <Text style={styles.statValue}>
                {vocabStats.mastered}
                <Text style={styles.statTotal}>/{vocabStats.total}</Text>
              </Text>
              <Text style={styles.statLabel}>Words Known</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <Sparkles size={18} color={colors.gold} />
              <Text style={styles.statValue}>{vocabStats.inProgress}</Text>
              <Text style={styles.statLabel}>Learning</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <Target size={18} color={colors.vermilion} />
              <Text style={styles.statValue}>
                {recentAccuracy > 0 ? `${recentAccuracy}%` : '—'}
              </Text>
              <Text style={styles.statLabel}>Accuracy</Text>
            </View>
          </View>

          {nextLesson && (
            <View ref={nextUpRef} collapsable={false}>
              <TouchableOpacity
                style={styles.nextUpContainer}
                onPress={onStartLesson}
                activeOpacity={0.8}
              >
                <View style={styles.nextUpContent}>
                  <Text style={styles.nextUpLabel}>Next Up</Text>
                  <Text style={styles.nextUpTitle} numberOfLines={1}>
                    {nextLesson.lesson.title}
                  </Text>
                  <Text style={styles.nextUpMeta}>
                    {nextLesson.unitTitle} • {nextLesson.lesson.estimatedMinutes} min
                  </Text>
                </View>
                <View style={styles.nextUpButton}>
                  <Play size={16} color="#FFFFFF" fill="#FFFFFF" />
                </View>
              </TouchableOpacity>
            </View>
          )}
        </LinearGradient>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    borderRadius: borderRadius.xxl,
    ...shadows.lg,
  },
  gradient: {
    borderRadius: borderRadius.xxl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.bodyMedium,
    fontWeight: '600',
  },
  percent: {
    ...typography.bodyMedium,
    color: colors.vermilion,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  statTotal: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textTertiary,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: colors.border,
  },
  nextUpContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.md,
  },
  nextUpContent: {
    flex: 1,
  },
  nextUpLabel: {
    ...typography.caption,
    color: colors.vermilion,
    fontWeight: '600',
    marginBottom: 2,
  },
  nextUpTitle: {
    ...typography.bodyMedium,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  nextUpMeta: {
    ...typography.caption,
    color: colors.textTertiary,
    marginTop: 2,
  },
  nextUpButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.vermilion,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
