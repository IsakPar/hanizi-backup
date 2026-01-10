/**
 * VocabularyScreen - Premium Redesign v2
 *
 * New layout: Stats hero at top, mode cards, lesson carousel.
 * Wired to Smart Layer (MetricsContext) and LessonContext for real data.
 * Includes interactive contextual onboarding.
 */

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, Dimensions } from 'react-native';
import { BookOpen, RefreshCw, ClipboardCheck, PenTool, Shuffle } from 'lucide-react-native';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { ModeCard } from '../components/ModeCard';
import { HSKSelector } from '../components/shared/HSKSelector';
import { StatsCard } from '../components/vocabulary/StatsCard';
import { LessonCarousel, type Lesson } from '../components/vocabulary/LessonCarousel';
import { BrushDivider } from '../components/BrushStroke';
import { PracticeTypeSelector, type PracticeType } from '../components/vocabulary/PracticeTypeSelector';
import { ScreenOnboarding, type OnboardingStep, type SpotlightRect } from '../components/onboarding';
import { useMetrics } from '../context/MetricsContext';
import { useLessonContext } from '../context/LessonContext';
import { useOnboarding } from '../context/OnboardingContext';
import { colors, typography, spacing } from '../theme';
import type { QueueMode } from '../hooks/usePracticeQueue';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface VocabularyScreenProps {
  onStartPractice?: (params: {
    mode: string;
    queueMode: QueueMode;
    type: PracticeType;
    hskLevel: number;
    lessonNumber?: number;
  }) => void;
  onNavigateToProfile?: () => void;
}

export default function VocabularyScreen({
  onStartPractice,
  onNavigateToProfile,
}: VocabularyScreenProps) {
  const [activeMode, setActiveMode] = useState('learn');
  const [currentLevel, setCurrentLevel] = useState(1);
  const [showTypeSelector, setShowTypeSelector] = useState(false);
  const [selectedModeForSession, setSelectedModeForSession] = useState<{
    id: string;
    queueMode: QueueMode;
    title: string;
    subtitle: string;
    color: string;
    lessonNumber?: number;
  } | null>(null);

  // Refs for onboarding measurement
  const statsCardRef = useRef<View>(null);
  const modeGridRef = useRef<View>(null);
  const hskSelectorRef = useRef<View>(null);
  const carouselRef = useRef<View>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  // Element positions for onboarding
  const [elementPositions, setElementPositions] = useState<{
    statsCard: SpotlightRect | null;
    modeGrid: SpotlightRect | null;
    hskSelector: SpotlightRect | null;
    carousel: SpotlightRect | null;
  }>({
    statsCard: null,
    modeGrid: null,
    hskSelector: null,
    carousel: null,
  });

  // Onboarding state
  const { isScreenOnboarded, state: onboardingState } = useOnboarding();
  const showOnboarding = onboardingState.initialComplete && !isScreenOnboarded('vocabulary');

  // Smart Layer data
  const { dueCount, insights, getStrength } = useMetrics();

  // Curriculum data
  const { curriculum, loadCurriculum, isLoading: curriculumLoading } = useLessonContext();

  // Load curriculum when HSK level changes
  useEffect(() => {
    loadCurriculum(currentLevel);
  }, [currentLevel, loadCurriculum]);

  // Measure elements after layout
  useEffect(() => {
    if (!showOnboarding) return;

    const measureElements = () => {
      statsCardRef.current?.measureInWindow((x, y, width, height) => {
        if (width > 0) {
          setElementPositions(prev => ({
            ...prev,
            statsCard: { x, y, width, height, borderRadius: 16 },
          }));
        }
      });

      modeGridRef.current?.measureInWindow((x, y, width, height) => {
        if (width > 0) {
          setElementPositions(prev => ({
            ...prev,
            modeGrid: { x, y, width, height, borderRadius: 16 },
          }));
        }
      });

      hskSelectorRef.current?.measureInWindow((x, y, width, height) => {
        if (width > 0) {
          setElementPositions(prev => ({
            ...prev,
            hskSelector: { x, y, width, height, borderRadius: 20 },
          }));
        }
      });

      carouselRef.current?.measureInWindow((x, y, width, height) => {
        if (width > 0) {
          setElementPositions(prev => ({
            ...prev,
            carousel: { x, y, width, height, borderRadius: 16 },
          }));
        }
      });
    };

    // Delay to ensure layout is complete
    const timer = setTimeout(measureElements, 500);
    return () => clearTimeout(timer);
  }, [showOnboarding]);

  // Build modes with dynamic due count
  const modes = useMemo(() => [
    {
      id: 'learn',
      queueMode: 'learn' as QueueMode,
      title: 'Learn',
      subtitle: 'New vocabulary',
      icon: <BookOpen size={22} color={colors.vermilion} />,
      color: colors.vermilion,
    },
    {
      id: 'review',
      queueMode: 'review' as QueueMode,
      title: 'Review',
      subtitle: dueCount > 0 ? `${dueCount} due` : 'All caught up!',
      icon: <RefreshCw size={22} color={colors.gold} />,
      color: colors.gold,
    },
    {
      id: 'test',
      queueMode: 'test' as QueueMode,
      title: 'Test',
      subtitle: 'Challenge yourself',
      icon: <ClipboardCheck size={22} color={colors.jade} />,
      color: colors.jade,
    },
    {
      id: 'random',
      queueMode: 'random' as QueueMode,
      title: 'Random',
      subtitle: 'Mix it up!',
      icon: <Shuffle size={22} color={colors.inkWash} />,
      color: colors.inkWash,
    },
    {
      id: 'writing',
      queueMode: 'learn' as QueueMode,
      title: 'Writing',
      subtitle: 'Stroke practice',
      icon: <PenTool size={22} color={colors.ink} />,
      color: colors.ink,
    },
  ], [dueCount]);

  // Build lessons from curriculum with progress from Smart Layer
  const lessons: Lesson[] = useMemo(() => {
    if (!curriculum) return [];

    const allLessons = [
      ...(curriculum.units.flatMap(u => u.lessons) || []),
      ...(curriculum.ungroupedLessons || []),
    ];

    const sorted = allLessons.sort((a, b) => a.lessonNumber - b.lessonNumber);

    return sorted.slice(0, 10).map(lesson => {
      let progress = 0;
      if (lesson.targetVocabulary.length > 0) {
        const masteredCount = lesson.targetVocabulary.filter(hanzi => {
          const strength = getStrength(hanzi);
          return strength >= 70;
        }).length;
        progress = Math.round((masteredCount / lesson.targetVocabulary.length) * 100);
      }

      return {
        id: lesson.id,
        number: lesson.lessonNumber,
        title: lesson.title,
        words: lesson.targetVocabulary.length,
        progress,
      };
    });
  }, [curriculum, getStrength]);

  const handleModeSelect = (modeId: string) => {
    setActiveMode(modeId);

    if (modeId === 'writing') {
      console.log('[VocabularyScreen] Writing mode selected');
      return;
    }

    const mode = modes.find(m => m.id === modeId);
    if (mode) {
      setSelectedModeForSession(mode);
      setShowTypeSelector(true);
    }
  };

  const handleTypeSelect = (type: PracticeType) => {
    setShowTypeSelector(false);

    if (selectedModeForSession && onStartPractice) {
      onStartPractice({
        mode: selectedModeForSession.id,
        queueMode: selectedModeForSession.queueMode,
        type,
        hskLevel: currentLevel,
        lessonNumber: selectedModeForSession.lessonNumber,
      });
    }

    setSelectedModeForSession(null);
  };

  const handleCancelTypeSelector = () => {
    setShowTypeSelector(false);
    setSelectedModeForSession(null);
  };

  const handleLessonPress = (lesson: Lesson) => {
    setSelectedModeForSession({
      id: 'lesson',
      queueMode: 'lesson',
      title: `Lesson ${lesson.number}`,
      subtitle: lesson.title,
      color: colors.vermilion,
      lessonNumber: lesson.number,
    });
    setShowTypeSelector(true);
  };

  // Onboarding steps
  const onboardingSteps: OnboardingStep[] = useMemo(() => [
    {
      id: 'stats',
      title: '📊 Your Smart Insights',
      description: 'This card tracks your progress in real-time. See words due for review, mastery levels, and learning gaps—all powered by our smart algorithm.',
      icon: '📊',
      getTarget: () => elementPositions.statsCard,
      onShow: () => {
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      },
    },
    {
      id: 'hsk',
      title: '📚 HSK Levels',
      description: 'Switch between HSK levels 1-6. Each level has its own vocabulary, lessons, and progress tracking.',
      icon: '📚',
      getTarget: () => elementPositions.hskSelector,
    },
    {
      id: 'modes',
      title: '🎯 Practice Modes',
      description: 'Choose how you want to practice:\n\n• Learn — New vocabulary\n• Review — Words due for review\n• Test — Challenge yourself\n• Random — Mix it up!',
      icon: '🎯',
      getTarget: () => elementPositions.modeGrid,
      interactiveAction: () => {
        // Highlight the Learn mode briefly
        setActiveMode('learn');
      },
    },
    {
      id: 'lessons',
      title: '📖 Lesson Progress',
      description: 'Work through vocabulary lesson by lesson. Tap any card to practice those words. The progress bar shows how many you\'ve mastered.',
      icon: '📖',
      getTarget: () => elementPositions.carousel,
      onShow: () => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      },
      continueLabel: 'Start Learning!',
    },
  ], [elementPositions]);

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
            <Text style={styles.title}>Vocabulary</Text>
            <Text style={styles.subtitle}>Build your foundation</Text>
          </View>
          <View ref={hskSelectorRef} collapsable={false}>
            <HSKSelector
              currentLevel={currentLevel}
              onLevelChange={setCurrentLevel}
            />
          </View>
        </View>

        {/* Stats Card - Hero Position */}
        <View ref={statsCardRef} collapsable={false} style={styles.statsContainer}>
          <StatsCard
            insights={insights}
            dueCount={dueCount}
            onPressProfile={onNavigateToProfile}
          />
        </View>

        <BrushDivider variant="light" style={styles.divider} />

        {/* Mode Grid */}
        <View ref={modeGridRef} collapsable={false} style={styles.modeGrid}>
          {modes.map((mode) => (
            <ModeCard
              key={mode.id}
              title={mode.title}
              subtitle={mode.subtitle}
              icon={mode.icon}
              active={activeMode === mode.id}
              onPress={() => handleModeSelect(mode.id)}
              accentColor={mode.color}
            />
          ))}
        </View>

        {/* Lesson Carousel */}
        <View ref={carouselRef} collapsable={false} style={styles.carouselSection}>
          <LessonCarousel
            lessons={lessons}
            onPressLesson={handleLessonPress}
            onPressSeeAll={() => console.log('See all lessons')}
            isLoading={curriculumLoading}
          />
        </View>
      </ScrollView>

      {/* Practice Type Selector Modal */}
      <PracticeTypeSelector
        visible={showTypeSelector}
        onSelect={handleTypeSelect}
        onCancel={handleCancelTypeSelector}
      />

      {/* Contextual Onboarding */}
      {showOnboarding && (
        <ScreenOnboarding
          screenName="vocabulary"
          steps={onboardingSteps}
          scrollViewRef={scrollViewRef}
        />
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.h1,
  },
  subtitle: {
    ...typography.secondary,
    marginTop: spacing.xs,
  },
  statsContainer: {
    paddingHorizontal: spacing.xl,
  },
  divider: {
    marginVertical: spacing.xl,
    marginHorizontal: spacing.xl,
  },
  modeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  carouselSection: {
    marginTop: spacing.xl,
  },
});
