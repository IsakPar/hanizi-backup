/**
 * LearnScreen - Curriculum browser
 *
 * Clean orchestration layer using extracted components.
 * Includes interactive contextual onboarding.
 */

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { HSKSelector } from '../components/shared/HSKSelector';
import { BrushDivider } from '../components/BrushStroke';
import { ScreenOnboarding, type OnboardingStep, type SpotlightRect } from '../components/onboarding';
import { useLessonContext } from '../context/LessonContext';
import { useOnboarding } from '../context/OnboardingContext';
import { colors, typography, spacing } from '../theme';

import {
  useLearnProgress,
  CourseProgressCard,
  UnitCard,
  ProcessedLesson,
} from './learn';

interface LearnScreenProps {
  onStartLesson?: (params: { lessonId: string; lessonNumber: number; hskLevel: number }) => void;
}

export default function LearnScreen({ onStartLesson }: LearnScreenProps) {
  const [expandedUnit, setExpandedUnit] = useState<string | null>(null);
  const [currentLevel, setCurrentLevel] = useState(1);

  // Refs for onboarding measurement
  const scrollViewRef = useRef<ScrollView>(null);
  const progressCardRef = useRef<View>(null);
  const nextUpRef = useRef<View>(null);
  const firstUnitRef = useRef<View>(null);
  const nextLessonRef = useRef<View>(null);

  // Element positions for onboarding
  const [elementPositions, setElementPositions] = useState<{
    progressCard: SpotlightRect | null;
    nextUp: SpotlightRect | null;
    firstUnit: SpotlightRect | null;
    nextLesson: SpotlightRect | null;
  }>({
    progressCard: null,
    nextUp: null,
    firstUnit: null,
    nextLesson: null,
  });

  // Onboarding state
  const { isScreenOnboarded, state: onboardingState } = useOnboarding();
  const showOnboarding = onboardingState.initialComplete && !isScreenOnboarded('lessons');

  // For controlling unit expansion during onboarding
  const [onboardingControlledExpand, setOnboardingControlledExpand] = useState(false);

  const { curriculum, loadCurriculum, isLoading } = useLessonContext();

  const {
    processedUnits,
    overallProgress,
    levelVocabStats,
    nextLesson,
    recentAccuracy,
  } = useLearnProgress(curriculum);

  // Load curriculum on level change
  useEffect(() => {
    loadCurriculum(currentLevel);
  }, [currentLevel, loadCurriculum]);

  // Auto-expand first unit when curriculum loads (or during onboarding)
  useEffect(() => {
    if (curriculum?.units?.length && !expandedUnit) {
      setExpandedUnit(curriculum.units[0].id);
    }
  }, [curriculum]);

  // Measure elements after layout
  useEffect(() => {
    if (!showOnboarding) return;

    const measureElements = () => {
      progressCardRef.current?.measureInWindow((x, y, width, height) => {
        if (width > 0) {
          setElementPositions(prev => ({
            ...prev,
            progressCard: { x, y, width, height, borderRadius: 20 },
          }));
        }
      });

      nextUpRef.current?.measureInWindow((x, y, width, height) => {
        if (width > 0) {
          setElementPositions(prev => ({
            ...prev,
            nextUp: { x, y, width, height, borderRadius: 12 },
          }));
        }
      });

      firstUnitRef.current?.measureInWindow((x, y, width, height) => {
        if (width > 0) {
          setElementPositions(prev => ({
            ...prev,
            firstUnit: { x, y, width, height, borderRadius: 16 },
          }));
        }
      });
    };

    // Delay to ensure layout is complete
    const timer = setTimeout(measureElements, 500);
    return () => clearTimeout(timer);
  }, [showOnboarding, expandedUnit, curriculum]);

  // Measure next lesson when unit is expanded
  useEffect(() => {
    if (!showOnboarding || !expandedUnit) return;

    const measureNextLesson = () => {
      nextLessonRef.current?.measureInWindow((x, y, width, height) => {
        if (width > 0) {
          setElementPositions(prev => ({
            ...prev,
            nextLesson: { x, y, width, height, borderRadius: 12 },
          }));
        }
      });
    };

    const timer = setTimeout(measureNextLesson, 300);
    return () => clearTimeout(timer);
  }, [showOnboarding, expandedUnit]);

  const toggleUnit = (unitId: string) => {
    setExpandedUnit(expandedUnit === unitId ? null : unitId);
  };

  const handleLessonPress = (lesson: ProcessedLesson) => {
    if (lesson.status === 'locked') return;

    onStartLesson?.({
      lessonId: lesson.id,
      lessonNumber: lesson.lessonNumber,
      hskLevel: currentLevel,
    });
  };

  const handleNextLessonPress = () => {
    if (nextLesson) {
      handleLessonPress(nextLesson.lesson);
    }
  };

  // Onboarding steps
  const onboardingSteps: OnboardingStep[] = useMemo(() => [
    {
      id: 'progress',
      title: '📊 Your Course Progress',
      description: `This card shows your overall progress in HSK ${currentLevel}. Track words known, words in progress, and your recent accuracy.`,
      icon: '📊',
      getTarget: () => elementPositions.progressCard,
      onShow: () => {
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      },
    },
    {
      id: 'nextUp',
      title: '▶️ Quick Continue',
      description: 'Tap here to jump straight into your next lesson. We track where you left off so you never miss a beat!',
      icon: '▶️',
      getTarget: () => elementPositions.nextUp,
    },
    {
      id: 'unit',
      title: '📚 Units & Lessons',
      description: 'Lessons are organized into themed units. Tap to expand and see all lessons inside. Complete lessons to unlock the next ones!',
      icon: '📚',
      getTarget: () => elementPositions.firstUnit,
      onShow: () => {
        // Ensure first unit is expanded
        if (processedUnits.length > 0 && expandedUnit !== processedUnits[0].id) {
          setExpandedUnit(processedUnits[0].id);
          setOnboardingControlledExpand(true);
        }
        // Scroll to show the unit
        scrollViewRef.current?.scrollTo({ y: 200, animated: true });
      },
      interactiveAction: () => {
        // Expand the unit if not already
        if (processedUnits.length > 0) {
          setExpandedUnit(processedUnits[0].id);
        }
      },
    },
    {
      id: 'lesson',
      title: '📖 Start a Lesson',
      description: 'Each lesson teaches vocabulary through interactive exercises. The progress ring shows how many words you\'ve mastered. Tap any unlocked lesson to begin!',
      icon: '📖',
      getTarget: () => elementPositions.nextLesson,
      onShow: () => {
        // Re-measure after expansion
        setTimeout(() => {
          nextLessonRef.current?.measureInWindow((x, y, width, height) => {
            if (width > 0) {
              setElementPositions(prev => ({
                ...prev,
                nextLesson: { x, y, width, height, borderRadius: 12 },
              }));
            }
          });
        }, 100);
      },
      continueLabel: 'Start Learning!',
    },
  ], [elementPositions, currentLevel, processedUnits, expandedUnit]);

  if (isLoading) {
    return (
      <ScreenWrapper>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.vermilion} />
          <Text style={styles.loadingText}>Loading curriculum...</Text>
        </View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper>
      <ScrollView
        ref={scrollViewRef}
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

        {/* Progress Card */}
        <CourseProgressCard
          ref={progressCardRef}
          level={currentLevel}
          overallProgress={overallProgress}
          vocabStats={levelVocabStats}
          recentAccuracy={recentAccuracy}
          nextLesson={nextLesson}
          onStartLesson={handleNextLessonPress}
          nextUpRef={nextUpRef}
        />

        <BrushDivider variant="light" style={styles.divider} />

        {/* Units */}
        <View style={styles.unitsContainer}>
          {processedUnits.map((unit, index) => (
            <UnitCard
              key={unit.id}
              ref={index === 0 ? firstUnitRef : undefined}
              unit={unit}
              isExpanded={expandedUnit === unit.id}
              onToggle={() => toggleUnit(unit.id)}
              onLessonPress={handleLessonPress}
              nextLessonRef={index === 0 ? nextLessonRef : undefined}
              nextLessonId={nextLesson?.lesson.id}
            />
          ))}

          {/* Empty state */}
          {processedUnits.length === 0 && !isLoading && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📚</Text>
              <Text style={styles.emptyTitle}>No Curriculum Available</Text>
              <Text style={styles.emptyText}>
                Try selecting a different HSK level.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Contextual Onboarding */}
      {showOnboarding && (
        <ScreenOnboarding
          screenName="lessons"
          steps={onboardingSteps}
          scrollViewRef={scrollViewRef}
        />
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: spacing.xl,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  loadingText: {
    ...typography.secondary,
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
  divider: {
    marginVertical: spacing.xl,
  },
  unitsContainer: {
    gap: spacing.md,
  },
  emptyState: {
    alignItems: 'center',
    padding: spacing.xxl,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    ...typography.h3,
    marginBottom: spacing.sm,
  },
  emptyText: {
    ...typography.secondary,
    textAlign: 'center',
  },
});
