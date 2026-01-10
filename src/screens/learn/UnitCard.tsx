/**
 * UnitCard - Expandable unit card with lessons
 */

import React, { forwardRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronDown, ChevronRight, Lock, Award } from 'lucide-react-native';
import { CircularProgress } from '../../components/shared/CircularProgress';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { LessonCard } from './LessonCard';
import type { ProcessedUnit, ProcessedLesson } from './useLearnProgress';

interface UnitCardProps {
  unit: ProcessedUnit;
  isExpanded: boolean;
  onToggle: () => void;
  onLessonPress: (lesson: ProcessedLesson) => void;
  lessonsContainerRef?: React.RefObject<View | null>;
  nextLessonRef?: React.RefObject<View | null>;
  nextLessonId?: string;
}

export const UnitCard = forwardRef<View, UnitCardProps>(
  function UnitCard(
    {
      unit,
      isExpanded,
      onToggle,
      onLessonPress,
      lessonsContainerRef,
      nextLessonRef,
      nextLessonId,
    },
    ref
  ) {
    const completedCount = unit.lessons.filter(l => l.status === 'completed').length;
    const totalCount = unit.lessons.length;
    const isComplete = unit.progress >= 100;

    return (
      <View ref={ref} collapsable={false} style={styles.wrapper}>
        {/* Header Card */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={unit.isLocked ? undefined : onToggle}
          style={[
            styles.card,
            isExpanded && styles.cardExpanded,
            unit.isLocked && styles.cardLocked,
          ]}
        >
          <LinearGradient
            colors={getGradientColors(unit.isLocked, isExpanded)}
            style={styles.gradient}
          >
            <View style={styles.header}>
              {/* Progress Ring */}
              <View style={styles.progressRing}>
                {unit.isLocked ? (
                  <View style={styles.lockedBadge}>
                    <Lock size={20} color={colors.textMuted} />
                  </View>
                ) : isComplete ? (
                  <View style={styles.completeBadge}>
                    <Award size={24} color="#FFFFFF" />
                  </View>
                ) : (
                  <CircularProgress
                    progress={unit.progress}
                    size={56}
                    strokeWidth={4}
                    color={colors.jade}
                    trackColor={colors.border}
                  >
                    <Text style={styles.unitNumber}>
                      {String(unit.unitNumber).padStart(2, '0')}
                    </Text>
                  </CircularProgress>
                )}
              </View>

              {/* Info */}
              <View style={styles.info}>
                <Text style={[styles.title, unit.isLocked && styles.titleLocked]}>
                  {unit.title}
                </Text>

                {unit.description && !unit.isLocked && (
                  <Text
                    style={styles.description}
                    numberOfLines={isExpanded ? undefined : 1}
                  >
                    {unit.description}
                  </Text>
                )}

                <View style={styles.meta}>
                  {unit.isLocked ? (
                    <Text style={styles.metaText}>Complete previous unit to unlock</Text>
                  ) : (
                    <>
                      <Text style={styles.metaText}>
                        {completedCount}/{totalCount} lessons
                      </Text>
                      {unit.progress > 0 && unit.progress < 100 && (
                        <>
                          <View style={styles.metaDot} />
                          <Text style={[styles.metaText, { color: colors.jade }]}>
                            {unit.progress}%
                          </Text>
                        </>
                      )}
                    </>
                  )}
                </View>
              </View>

              {/* Chevron */}
              {!unit.isLocked && (
                <View style={[styles.chevron, isExpanded && styles.chevronExpanded]}>
                  {isExpanded ? (
                    <ChevronDown size={20} color={colors.vermilion} />
                  ) : (
                    <ChevronRight size={20} color={colors.textTertiary} />
                  )}
                </View>
              )}
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Expanded Lessons */}
        {isExpanded && !unit.isLocked && (
          <View ref={lessonsContainerRef} collapsable={false} style={styles.lessonsContainer}>
            {unit.lessons.map((lesson, index) => {
              const isNextLesson = lesson.id === nextLessonId;
              return (
                <View
                  key={lesson.id}
                  ref={isNextLesson ? nextLessonRef : undefined}
                  collapsable={false}
                >
                  <LessonCard
                    lesson={lesson}
                    index={index}
                    onPress={() => onLessonPress(lesson)}
                  />
                </View>
              );
            })}
          </View>
        )}
      </View>
    );
  }
);

function getGradientColors(isLocked: boolean, isExpanded: boolean): readonly [string, string] {
  if (isLocked) return ['#F5F5F4', '#EEEEEC'];
  if (isExpanded) return ['#FFFBF7', '#FFF8F2'];
  return ['#FFFFFF', '#FAFAF9'];
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 0,
  },
  card: {
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    ...shadows.md,
  },
  cardExpanded: {
    ...shadows.lg,
  },
  cardLocked: {
    opacity: 0.7,
  },
  gradient: {
    padding: spacing.lg,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressRing: {
    marginRight: spacing.md,
  },
  lockedBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surfaceTertiary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  completeBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.jade,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  unitNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  info: {
    flex: 1,
  },
  title: {
    ...typography.h4,
    marginBottom: 2,
  },
  titleLocked: {
    color: colors.textTertiary,
  },
  description: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  metaDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.textTertiary,
    marginHorizontal: spacing.sm,
  },
  chevron: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronExpanded: {
    backgroundColor: colors.vermilionSubtle,
  },
  lessonsContainer: {
    backgroundColor: colors.surfaceSecondary,
    marginTop: -spacing.sm,
    marginHorizontal: spacing.sm,
    borderBottomLeftRadius: borderRadius.lg,
    borderBottomRightRadius: borderRadius.lg,
    padding: spacing.md,
    paddingTop: spacing.lg,
    gap: spacing.sm,
  },
});
