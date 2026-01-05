/**
 * VocabularyScreen - Premium Redesign v2
 *
 * New layout: Insights hero at top, mode cards, lesson carousel.
 */

import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { BookOpen, RefreshCw, ClipboardCheck, PenTool } from 'lucide-react-native';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { ModeCard } from '../components/ModeCard';
import { HSKSelector } from '../components/shared/HSKSelector';
import { InsightsCard, type InsightsData } from '../components/vocabulary/InsightsCard';
import { LessonCarousel, type Lesson } from '../components/vocabulary/LessonCarousel';
import { BrushDivider } from '../components/BrushStroke';
import { PracticeTypeSelector, type PracticeType } from '../components/vocabulary/PracticeTypeSelector';
import { colors, typography, spacing } from '../theme';
import type { QueueMode } from '../hooks/usePracticeQueue';

const MODES = [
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
    subtitle: 'Due for practice',
    icon: <RefreshCw size={22} color={colors.gold} />,
    color: colors.gold,
  },
  {
    id: 'test',
    queueMode: 'test' as QueueMode,
    title: 'Test',
    subtitle: '50 random words',
    icon: <ClipboardCheck size={22} color={colors.jade} />,
    color: colors.jade,
  },
  {
    id: 'writing',
    queueMode: 'learn' as QueueMode,
    title: 'Writing',
    subtitle: 'Stroke practice',
    icon: <PenTool size={22} color={colors.ink} />,
    color: colors.ink,
  },
];

const SAMPLE_LESSONS: Lesson[] = [
  { id: '1', number: 1, title: 'Greetings & Introductions', words: 15, progress: 100 },
  { id: '2', number: 2, title: 'Numbers & Counting', words: 20, progress: 60 },
  { id: '3', number: 3, title: 'Family Members', words: 18, progress: 0 },
  { id: '4', number: 4, title: 'Time & Dates', words: 22, progress: 0 },
  { id: '5', number: 5, title: 'Food & Drinks', words: 25, progress: 0 },
];

// Mock insights data
const SAMPLE_INSIGHTS: InsightsData = {
  wordsLearned: 127,
  dueToday: 23,
  retention: 89,
  streak: 5,
  weeklyProgress: [12, 8, 15, 10, 18, 14, 20],
  weakArea: 'Tone marks',
  recommendation: 'Review "hello" words today',
};

interface VocabularyScreenProps {
  onStartPractice?: (params: {
    mode: string;
    queueMode: QueueMode;
    type: PracticeType;
    hskLevel: number;
  }) => void;
}

export default function VocabularyScreen({ onStartPractice }: VocabularyScreenProps) {
  const [activeMode, setActiveMode] = useState('learn');
  const [currentLevel, setCurrentLevel] = useState(1);
  const [showTypeSelector, setShowTypeSelector] = useState(false);
  const [selectedModeForSession, setSelectedModeForSession] = useState<typeof MODES[0] | null>(null);

  const handleModeSelect = (modeId: string) => {
    setActiveMode(modeId);

    // Writing mode would navigate directly (not implemented in mock)
    if (modeId === 'writing') {
      console.log('[VocabularyScreen] Writing mode selected');
      return;
    }

    // Find the mode config
    const mode = MODES.find(m => m.id === modeId);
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
      });
    }

    setSelectedModeForSession(null);
  };

  const handleCancelTypeSelector = () => {
    setShowTypeSelector(false);
    setSelectedModeForSession(null);
  };

  const handleLessonPress = (lesson: Lesson) => {
    console.log('[VocabularyScreen] Lesson pressed:', lesson.title);
    // Would navigate to lesson detail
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
            <Text style={styles.title}>Vocabulary</Text>
            <Text style={styles.subtitle}>Build your foundation</Text>
          </View>
          <HSKSelector
            currentLevel={currentLevel}
            onLevelChange={setCurrentLevel}
          />
        </View>

        {/* Insights Card - Hero Position */}
        <View style={styles.insightsContainer}>
          <InsightsCard data={SAMPLE_INSIGHTS} />
        </View>

        <BrushDivider variant="light" style={styles.divider} />

        {/* Mode Grid */}
        <View style={styles.modeGrid}>
          {MODES.map((mode) => (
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
        <View style={styles.carouselSection}>
          <LessonCarousel
            lessons={SAMPLE_LESSONS}
            onPressLesson={handleLessonPress}
            onPressSeeAll={() => console.log('See all lessons')}
          />
        </View>
      </ScrollView>

      {/* Practice Type Selector Modal */}
      <PracticeTypeSelector
        visible={showTypeSelector}
        onSelect={handleTypeSelect}
        onCancel={handleCancelTypeSelector}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 120,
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
  insightsContainer: {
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
