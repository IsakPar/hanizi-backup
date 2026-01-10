/**
 * LessonCard - Individual lesson item in unit expansion
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Check, Lock, Play } from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import type { ProcessedLesson, LessonStatus } from './useLearnProgress';

interface LessonCardProps {
  lesson: ProcessedLesson;
  index: number;
  onPress: () => void;
}

export function LessonCard({ lesson, index, onPress }: LessonCardProps) {
  const isLocked = lesson.status === 'locked';
  const isActive = lesson.status === 'active';
  const isCompleted = lesson.status === 'completed';

  const typeLabel = getLessonTypeLabel(lesson.type);

  return (
    <TouchableOpacity
      activeOpacity={isLocked ? 1 : 0.7}
      onPress={isLocked ? undefined : onPress}
      style={[
        styles.card,
        isActive && styles.cardActive,
        isLocked && styles.cardLocked,
      ]}
    >
      {/* Number Badge */}
      <View style={[
        styles.numberBadge,
        isCompleted && styles.numberBadgeComplete,
        isLocked && styles.numberBadgeLocked,
      ]}>
        {isCompleted ? (
          <Check size={14} color="#FFFFFF" strokeWidth={3} />
        ) : (
          <Text style={[
            styles.numberText,
            isLocked && styles.numberTextLocked,
          ]}>
            {index + 1}
          </Text>
        )}
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Text style={[
          styles.title,
          isLocked && styles.titleLocked,
        ]} numberOfLines={1}>
          {typeLabel}{lesson.title}
        </Text>

        {lesson.subtitle && (
          <Text style={styles.subtitle} numberOfLines={1}>
            {lesson.subtitle}
          </Text>
        )}

        {/* Progress bar */}
        {!isLocked && lesson.progress > 0 && lesson.progress < 100 && (
          <View style={styles.progressContainer}>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${lesson.progress}%` }]} />
            </View>
            <Text style={styles.progressText}>{lesson.progress}%</Text>
          </View>
        )}

        {/* Meta */}
        <View style={styles.meta}>
          <Text style={styles.metaText}>{lesson.estimatedMinutes} min</Text>
          <View style={styles.metaDot} />
          <Text style={styles.metaText}>{lesson.targetVocabulary?.length || 0} words</Text>
          {lesson.difficulty && (
            <>
              <View style={styles.metaDot} />
              <Text style={styles.metaText}>{lesson.difficulty}</Text>
            </>
          )}
        </View>
      </View>

      {/* Action */}
      <View style={styles.action}>
        {isActive && (
          <View style={styles.playButton}>
            <Play size={14} color="#FFFFFF" fill="#FFFFFF" />
          </View>
        )}
        {isCompleted && (
          <View style={styles.completeIcon}>
            <Check size={16} color={colors.jade} strokeWidth={3} />
          </View>
        )}
        {isLocked && (
          <Lock size={16} color={colors.textMuted} />
        )}
      </View>
    </TouchableOpacity>
  );
}

function getLessonTypeLabel(type: string): string {
  switch (type) {
    case 'speaking': return '🎤 ';
    case 'mini_test': return '📝 ';
    case 'hsk_test': return '🏆 ';
    default: return '';
  }
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  cardActive: {
    backgroundColor: '#FFFBF7',
    borderColor: colors.vermilion + '40',
  },
  cardLocked: {
    backgroundColor: colors.surfaceTertiary,
    borderStyle: 'dashed',
  },
  numberBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  numberBadgeComplete: {
    backgroundColor: colors.jade,
  },
  numberBadgeLocked: {
    backgroundColor: colors.surfaceTertiary,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  numberText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  numberTextLocked: {
    color: colors.textMuted,
  },
  content: {
    flex: 1,
  },
  title: {
    ...typography.bodyMedium,
    fontWeight: '600',
  },
  titleLocked: {
    color: colors.textTertiary,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  progressTrack: {
    flex: 1,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.jade,
    borderRadius: 2,
  },
  progressText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.jade,
    minWidth: 32,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  metaText: {
    ...typography.caption,
    color: colors.textTertiary,
    fontSize: 11,
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.textTertiary,
    marginHorizontal: spacing.xs,
  },
  action: {
    marginLeft: spacing.md,
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.vermilion,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  completeIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.jadeSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
