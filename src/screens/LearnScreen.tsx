/**
 * LearnScreen - Premium Redesign
 *
 * Curriculum browser with elegant unit cards.
 * Clean progression visualization with brush-stroke accents.
 */

import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { ChevronDown, ChevronRight, Check, Lock } from 'lucide-react-native';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { SealBadge } from '../components/SealBadge';
import { HSKSelector } from '../components/shared/HSKSelector';
import { BrushProgress, BrushDivider, BrushAccent } from '../components/BrushStroke';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

const UNITS = [
  {
    id: '1',
    number: 1,
    title: 'Getting Started',
    description: 'Basic greetings and introductions',
    progress: 75,
    lessons: [
      { id: 'l1', title: 'Hello & Goodbye', type: 'lesson', status: 'completed', duration: '8 min' },
      { id: 'l2', title: 'Introducing Yourself', type: 'lesson', status: 'completed', duration: '10 min' },
      { id: 'l3', title: 'Speaking Practice', type: 'speaking', status: 'active', duration: '5 min' },
      { id: 'l4', title: 'Unit Review', type: 'test', status: 'locked', duration: '15 min' },
    ],
  },
  {
    id: '2',
    number: 2,
    title: 'Numbers & Time',
    description: 'Counting and telling time',
    progress: 0,
    lessons: [
      { id: 'l5', title: 'Numbers 1-10', type: 'lesson', status: 'locked', duration: '10 min' },
      { id: 'l6', title: 'Numbers 11-99', type: 'lesson', status: 'locked', duration: '12 min' },
      { id: 'l7', title: 'Telling Time', type: 'lesson', status: 'locked', duration: '10 min' },
    ],
  },
  {
    id: '3',
    number: 3,
    title: 'Family & People',
    description: 'Family members and relationships',
    progress: 0,
    lessons: [
      { id: 'l8', title: 'Immediate Family', type: 'lesson', status: 'locked', duration: '10 min' },
      { id: 'l9', title: 'Extended Family', type: 'lesson', status: 'locked', duration: '12 min' },
    ],
  },
];

const TYPE_ICONS: Record<string, string> = {
  lesson: '',
  speaking: '',
  test: '',
};

interface LearnScreenProps {
  onStartLesson?: (params: { lessonId: string; hskLevel: number }) => void;
}

export default function LearnScreen({ onStartLesson }: LearnScreenProps) {
  const [expandedUnit, setExpandedUnit] = useState<string | null>('1');
  const [currentLevel, setCurrentLevel] = useState(1);

  const toggleUnit = (unitId: string) => {
    setExpandedUnit(expandedUnit === unitId ? null : unitId);
  };

  const handleLessonPress = (lessonId: string, status: string) => {
    if (status === 'locked') return;

    console.log('[LearnScreen] Starting lesson:', lessonId);
    onStartLesson?.({ lessonId, hskLevel: currentLevel });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <Check size={16} color={colors.jade} strokeWidth={3} />;
      case 'active':
        return <View style={styles.activeDot} />;
      case 'locked':
        return <Lock size={14} color={colors.textMuted} />;
      default:
        return null;
    }
  };

  return (
    <ScreenWrapper>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Learn</Text>
            <Text style={styles.subtitle}>HSK {currentLevel} Curriculum</Text>
          </View>
          <HSKSelector
            currentLevel={currentLevel}
            onLevelChange={setCurrentLevel}
          />
        </View>

        {/* Overall Progress */}
        <View style={styles.overallProgress}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>Course Progress</Text>
            <Text style={styles.progressValue}>25%</Text>
          </View>
          <BrushProgress progress={25} height={6} variant="vermilion" />
        </View>

        <BrushDivider variant="light" style={styles.divider} />

        {/* Units */}
        <View style={styles.unitsContainer}>
          {UNITS.map((unit, index) => {
            const isExpanded = expandedUnit === unit.id;
            const isLocked = index > 0 && UNITS[index - 1].progress < 100;

            return (
              <View key={unit.id} style={styles.unitWrapper}>
                {/* Unit Card Header */}
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => !isLocked && toggleUnit(unit.id)}
                  style={[
                    styles.unitCard,
                    isExpanded && styles.unitCardExpanded,
                    isLocked && styles.unitCardLocked,
                  ]}
                >
                  {/* Active accent line */}
                  {isExpanded && <BrushAccent color={colors.vermilion} width={3} />}

                  <View style={styles.unitHeader}>
                    <View style={[
                      styles.unitNumber,
                      isLocked && { backgroundColor: colors.surfaceTertiary },
                    ]}>
                      {isLocked ? (
                        <Lock size={16} color={colors.textMuted} />
                      ) : (
                        <Text style={styles.unitNumberText}>{unit.number}</Text>
                      )}
                    </View>
                    <View style={styles.unitInfo}>
                      <Text style={[
                        styles.unitTitle,
                        isLocked && { color: colors.textTertiary },
                      ]}>
                        {unit.title}
                      </Text>
                      <Text style={styles.unitDescription}>{unit.description}</Text>
                    </View>
                    {!isLocked && (
                      isExpanded
                        ? <ChevronDown size={20} color={colors.textTertiary} />
                        : <ChevronRight size={20} color={colors.textTertiary} />
                    )}
                  </View>

                  {/* Progress bar (only for non-locked units) */}
                  {!isLocked && unit.progress > 0 && (
                    <View style={styles.unitProgressContainer}>
                      <BrushProgress progress={unit.progress} height={4} variant="jade" />
                      <Text style={styles.unitProgressText}>{unit.progress}%</Text>
                    </View>
                  )}
                </TouchableOpacity>

                {/* Expanded Lessons */}
                {isExpanded && !isLocked && (
                  <View style={styles.lessonsContainer}>
                    {unit.lessons.map((lesson) => (
                      <TouchableOpacity
                        key={lesson.id}
                        activeOpacity={lesson.status === 'locked' ? 1 : 0.7}
                        onPress={() => handleLessonPress(lesson.id, lesson.status)}
                        style={[
                          styles.lessonItem,
                          lesson.status === 'active' && styles.lessonItemActive,
                        ]}
                      >
                        <View style={styles.lessonLeft}>
                          <View style={styles.lessonStatus}>
                            {getStatusIcon(lesson.status)}
                          </View>
                          <View>
                            <Text style={[
                              styles.lessonTitle,
                              lesson.status === 'locked' && { color: colors.textTertiary },
                            ]}>
                              {TYPE_ICONS[lesson.type]} {lesson.title}
                            </Text>
                            <Text style={styles.lessonDuration}>{lesson.duration}</Text>
                          </View>
                        </View>
                        {lesson.status === 'active' && (
                          <SealBadge label="Continue" variant="vermilion" size="sm" />
                        )}
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: spacing.xl,
    paddingBottom: 120,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xl,
  },
  title: {
    ...typography.h1,
  },
  subtitle: {
    ...typography.secondary,
    marginTop: spacing.xs,
  },
  overallProgress: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  progressLabel: {
    ...typography.bodyMedium,
  },
  progressValue: {
    ...typography.bodyMedium,
    color: colors.vermilion,
  },
  divider: {
    marginVertical: spacing.xl,
  },
  unitsContainer: {
    gap: spacing.lg,
  },
  unitWrapper: {
    marginBottom: spacing.sm,
  },
  unitCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadows.md,
  },
  unitCardExpanded: {
    borderColor: colors.vermilion + '30',
  },
  unitCardLocked: {
    opacity: 0.6,
  },
  unitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  unitNumber: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.vermilion + '10',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  unitNumberText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.vermilion,
  },
  unitInfo: {
    flex: 1,
  },
  unitTitle: {
    ...typography.h4,
  },
  unitDescription: {
    ...typography.caption,
    marginTop: 2,
  },
  unitProgressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    gap: spacing.sm,
  },
  unitProgressText: {
    ...typography.caption,
    color: colors.jade,
    fontWeight: '600',
    minWidth: 36,
    textAlign: 'right',
  },
  lessonsContainer: {
    backgroundColor: colors.surfaceSecondary,
    marginTop: -spacing.sm,
    marginHorizontal: spacing.sm,
    borderBottomLeftRadius: borderRadius.lg,
    borderBottomRightRadius: borderRadius.lg,
    padding: spacing.md,
    paddingTop: spacing.lg,
  },
  lessonItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
  },
  lessonItemActive: {
    backgroundColor: colors.vermilionSubtle,
  },
  lessonLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  lessonStatus: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  activeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.vermilion,
  },
  lessonTitle: {
    ...typography.body,
  },
  lessonDuration: {
    ...typography.caption,
    marginTop: 2,
  },
});
