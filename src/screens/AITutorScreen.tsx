/**
 * AITutorScreen - Premium Redesign
 *
 * AI-powered personalized lessons with elegant scholar aesthetic.
 * Clean, contemplative design befitting a wise tutor.
 * 
 * Features dynamic hero card that changes based on generation status:
 * - idle: "Generate Lesson" button
 * - generating: Shows progress indicator
 * - ready: "Start Lesson" button with lesson title
 */

import React, { useRef, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Sparkles, RefreshCw, ArrowRight, Clock, BookMarked, Play, Check } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { InkCard } from '../components/InkCard';
import { SealBadge, SealStamp } from '../components/SealBadge';
import { BrushDivider } from '../components/BrushStroke';
import { useAITutor } from '../context/AITutorContext';
import { useOnboarding } from '../context/OnboardingContext';
import { useElementMeasure, createMeasureGetter } from '../hooks/useElementMeasure';
import { ScreenOnboarding, type OnboardingStep, type ScreenOnboardingRef } from '../components/onboarding';
import { useUsageGate } from '../hooks/useUsageGate';
import { UsageLimitModal } from '../components/paywall';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

const WEAK_WORDS = [
  { hanzi: '书', pinyin: 'shū' },
  { hanzi: '读', pinyin: 'dú' },
  { hanzi: '学', pinyin: 'xué' },
  { hanzi: '习', pinyin: 'xí' },
  { hanzi: '中', pinyin: 'zhōng' },
];

const HISTORY_LESSONS = [
  { id: '1', title: 'At the Library', focusWords: ['书', '读', '看'], completed: true, date: 'Yesterday' },
  { id: '2', title: 'Morning Routine', focusWords: ['早', '起', '吃'], completed: true, date: '2 days ago' },
  { id: '3', title: 'Weekend Plans', focusWords: ['去', '玩', '朋'], completed: false, date: '3 days ago' },
];

interface AITutorScreenProps {
  onStartGeneration?: () => void;
  onOpenLesson?: (lessonId: string) => void;
  // Callback to notify parent when onboarding needs to resume after generation demo
  onRegisterOnboardingResume?: (resumeFn: () => void) => void;
}

export default function AITutorScreen({ 
  onStartGeneration, 
  onOpenLesson,
  onRegisterOnboardingResume,
}: AITutorScreenProps) {
  const { 
    status, 
    progress, 
    generatedLesson, 
    focusWords: generatingWords,
    startGeneration,
    markLessonViewed,
  } = useAITutor();
  
  const { isScreenOnboarded } = useOnboarding();
  const showOnboarding = !isScreenOnboarded('aiTutor');
  
  // Usage gate for freemium limits
  const { 
    checkAndUse, 
    remaining, 
    limit, 
    isPremium,
    showLimitModal, 
    setShowLimitModal 
  } = useUsageGate('aiTutor');
  
  // Element measurement for onboarding
  const { setRef, measureSync } = useElementMeasure();
  const scrollViewRef = useRef<ScrollView>(null);
  const onboardingRef = useRef<ScreenOnboardingRef>(null);

  // Get hanzi values from WEAK_WORDS for generation
  const weakWordHanzi = WEAK_WORDS.map(w => w.hanzi).filter(h => h);
  
  // Register resume callback with parent
  React.useEffect(() => {
    if (showOnboarding && onRegisterOnboardingResume) {
      onRegisterOnboardingResume(() => {
        // Resume onboarding after generation demo
        onboardingRef.current?.resume();
      });
    }
  }, [showOnboarding, onRegisterOnboardingResume]);

  const handleGeneratePress = useCallback(async () => {
    // Skip usage check during onboarding (it's a demo)
    if (!showOnboarding) {
      // Check if user has remaining usage
      const allowed = await checkAndUse();
      if (!allowed) {
        // Modal will be shown automatically by the hook
        return;
      }
    }
    
    const words = weakWordHanzi.length > 0 
      ? weakWordHanzi 
      : ['书', '读', '学', '习', '中'];
    
    // Start the background generation
    startGeneration(words);
    
    // Open the overlay modal
    onStartGeneration?.();
  }, [weakWordHanzi, startGeneration, onStartGeneration, showOnboarding, checkAndUse]);
  
  // Handle upgrade button press
  const handleUpgrade = useCallback(() => {
    setShowLimitModal(false);
    // TODO: Navigate to upgrade screen
    console.log('[AITutor] Navigate to upgrade screen');
  }, [setShowLimitModal]);
  
  // Onboarding step definitions
  const onboardingSteps: OnboardingStep[] = React.useMemo(() => [
    {
      id: 'hero-card',
      title: 'Your AI Tutor',
      description: 'This is your personal tutor. It analyzes your weak spots and creates custom lessons tailored specifically to you.',
      icon: '🤖',
      getTarget: createMeasureGetter(measureSync, 'heroCard'),
    },
    {
      id: 'weak-words',
      title: 'Personalized Focus',
      description: 'These words were identified from your practice sessions. The AI noticed you need more practice with these and will weave them into a story.',
      icon: '🎯',
      getTarget: createMeasureGetter(measureSync, 'weakWords'),
    },
    {
      id: 'generate-btn',
      title: 'Try It Now!',
      description: 'Tap to watch the AI craft a personalized lesson. You\'ll see it analyze, write, and polish in real-time!',
      icon: '✨',
      continueLabel: 'Generate Demo',
      getTarget: createMeasureGetter(measureSync, 'generateBtn'),
      interactiveAction: handleGeneratePress,
      pauseAfterAction: true, // Pause while modal is shown
    },
    {
      id: 'history',
      title: 'Lesson History',
      description: 'Your generated lessons live here. Replay them anytime to reinforce what you learned, or see which words you focused on.',
      icon: '📚',
      getTarget: createMeasureGetter(measureSync, 'history'),
      onShow: () => {
        // Scroll down to show history section
        scrollViewRef.current?.scrollTo({ y: 400, animated: true });
      },
    },
  ], [measureSync, handleGeneratePress]);

  const handleStartLessonPress = () => {
    if (generatedLesson) {
      // Mark as viewed (resets card to initial state)
      markLessonViewed();
      
      // Open the lesson
      onOpenLesson?.(generatedLesson.id);
    }
  };

  // Determine which words to show in the card
  const displayWords = status === 'generating' || status === 'ready'
    ? (generatingWords.length > 0 ? generatingWords : WEAK_WORDS)
    : WEAK_WORDS;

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
            <Text style={styles.title}>AI Tutor</Text>
            <Text style={styles.subtitle}>Personalized lessons</Text>
          </View>
          <View style={styles.headerRight}>
            {/* Usage Badge */}
            {!isPremium && (
              <View style={styles.usageBadge}>
                <Text style={styles.usageBadgeText}>{remaining}/{limit}</Text>
              </View>
            )}
            <SealStamp size={48} variant="vermilion">
              <Text style={styles.tutorIcon}>師</Text>
            </SealStamp>
          </View>
        </View>

        {/* Dynamic Hero Card */}
        <View ref={setRef('heroCard')} style={styles.heroCard}>
          <LinearGradient
            colors={status === 'ready' ? ['#FFFFFF', '#F0FFF4'] : ['#FFFFFF', '#FFFBFB']}
            style={styles.heroGradient}
          >
            {/* Decorative corner */}
            <View style={[
              styles.heroCorner,
              status === 'ready' && styles.heroCornerReady
            ]} />

            {/* Header */}
            <View style={styles.heroHeader}>
              <View style={[
                styles.heroIconContainer,
                status === 'ready' && styles.heroIconContainerReady
              ]}>
                {status === 'ready' ? (
                  <Check size={20} color={colors.jade} />
                ) : status === 'generating' ? (
                  <ActivityIndicator size="small" color={colors.vermilion} />
                ) : (
                  <Sparkles size={20} color={colors.vermilion} />
                )}
              </View>
              <View style={styles.heroHeaderText}>
                <Text style={styles.heroTitle}>
                  {status === 'ready' 
                    ? 'Your Lesson is Ready!' 
                    : status === 'generating'
                      ? 'Generating...'
                      : 'Suggested Focus'}
                </Text>
                <Text style={styles.heroSubtitle}>
                  {status === 'ready' && generatedLesson
                    ? generatedLesson.title
                    : status === 'generating'
                      ? `${Math.round((progress?.percent ?? 0) * 100)}% complete`
                      : 'Based on your weak spots'}
                </Text>
              </View>
              {status === 'idle' && (
                <TouchableOpacity style={styles.refreshBtn}>
                  <RefreshCw size={18} color={colors.textTertiary} />
                </TouchableOpacity>
              )}
            </View>

            {/* Words Display */}
            <View ref={setRef('weakWords')} style={styles.weakWordsContainer}>
              {(Array.isArray(displayWords[0]) ? displayWords : displayWords).map((word, index) => {
                const hanzi = typeof word === 'string' ? word : word.hanzi;
                const pinyin = typeof word === 'string' ? '' : word.pinyin;
                return (
                  <View key={index} style={[
                    styles.weakWordChip,
                    status === 'ready' && styles.weakWordChipReady
                  ]}>
                    <Text style={styles.weakWordHanzi}>{hanzi}</Text>
                    {pinyin && <Text style={styles.weakWordPinyin}>{pinyin}</Text>}
                  </View>
                );
              })}
            </View>

            {/* Dynamic Button */}
            <View ref={setRef('generateBtn')}>
              {status === 'ready' ? (
                // Ready state: Start Lesson button
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.startLessonBtn}
                  onPress={handleStartLessonPress}
                >
                  <LinearGradient
                    colors={[colors.jade, colors.jadeDark]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.generateGradient}
                  >
                    <Play size={20} color="#FFFFFF" fill="#FFFFFF" />
                    <Text style={styles.generateText}>Start Lesson</Text>
                  </LinearGradient>
                </TouchableOpacity>
              ) : status === 'generating' ? (
                // Generating state: Disabled button with progress
                <TouchableOpacity
                  activeOpacity={1}
                  style={[styles.generateBtn, styles.generatingBtn]}
                  onPress={onStartGeneration}
                >
                  <View style={styles.generatingContent}>
                    <ActivityIndicator size="small" color={colors.vermilion} />
                    <Text style={styles.generatingText}>
                      {progress?.stage ?? 'Generating...'}
                    </Text>
                  </View>
                  <View style={styles.miniProgress}>
                    <View 
                      style={[
                        styles.miniProgressBar, 
                        { width: `${(progress?.percent ?? 0) * 100}%` }
                      ]} 
                    />
                  </View>
                </TouchableOpacity>
              ) : (
                // Idle state: Generate button
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.generateBtn}
                  onPress={handleGeneratePress}
                >
                  <LinearGradient
                    colors={[colors.vermilion, colors.vermilionLight]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.generateGradient}
                  >
                    <Text style={styles.generateText}>Generate Lesson</Text>
                    <ArrowRight size={20} color="#FFFFFF" />
                  </LinearGradient>
                </TouchableOpacity>
              )}
            </View>

            {/* Context text */}
            <Text style={styles.lessonContext}>
              {status === 'ready'
                ? 'Tap to begin your personalized lesson'
                : status === 'generating'
                  ? 'Tap to view generation progress'
                  : "You're on Lesson 12 - this lesson will use grammar you know"}
            </Text>
          </LinearGradient>
        </View>

        <BrushDivider variant="light" style={styles.divider} />

        {/* History Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Previous Lessons</Text>
          <SealBadge label="3 Total" variant="subtle" size="sm" />
        </View>

        <View ref={setRef('history')} style={styles.historyContainer}>
          {HISTORY_LESSONS.map((lesson) => (
            <InkCard
              key={lesson.id}
              onPress={() => {}}
              padding="lg"
              variant={lesson.completed ? 'default' : 'vermilion'}
            >
              <View style={styles.historyHeader}>
                <View style={styles.historyIcon}>
                  <BookMarked size={18} color={lesson.completed ? colors.jade : colors.vermilion} />
                </View>
                <View style={styles.historyInfo}>
                  <Text style={styles.historyTitle}>{lesson.title}</Text>
                  <View style={styles.historyMeta}>
                    <Clock size={12} color={colors.textTertiary} />
                    <Text style={styles.historyDate}>{lesson.date}</Text>
                  </View>
                </View>
                {lesson.completed ? (
                  <SealBadge label="Done" variant="jade" size="sm" />
                ) : (
                  <SealBadge label="Resume" variant="vermilion" size="sm" />
                )}
              </View>
              <View style={styles.focusWordsRow}>
                <Text style={styles.focusLabel}>Focus:</Text>
                {lesson.focusWords.map((word, i) => (
                  <Text key={i} style={styles.focusWord}>{word}</Text>
                ))}
              </View>
            </InkCard>
          ))}
        </View>

        {/* Tip Card */}
        <View style={styles.tipCard}>
          <Text style={styles.tipIcon}>💡</Text>
          <Text style={styles.tipText}>
            AI lessons adapt to your skill level and focus on words you find difficult.
            The more you practice, the smarter it gets.
          </Text>
        </View>
      </ScrollView>
      
      {/* Contextual Onboarding */}
      {showOnboarding && (
        <ScreenOnboarding
          ref={onboardingRef}
          screenName="aiTutor"
          steps={onboardingSteps}
          scrollViewRef={scrollViewRef}
        />
      )}
      
      {/* Usage Limit Modal */}
      <UsageLimitModal
        visible={showLimitModal}
        onClose={() => setShowLimitModal(false)}
        onUpgrade={handleUpgrade}
        type="aiTutor"
      />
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
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  title: {
    ...typography.h1,
  },
  subtitle: {
    ...typography.secondary,
    marginTop: spacing.xs,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  usageBadge: {
    backgroundColor: colors.vermilion + '15',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.vermilion + '30',
  },
  usageBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.vermilion,
    fontVariant: ['tabular-nums'],
  },
  tutorIcon: {
    fontSize: 24,
  },
  heroCard: {
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    ...shadows.lg,
  },
  heroGradient: {
    padding: spacing.xl,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.vermilion + '20',
  },
  heroCorner: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 80,
    height: 80,
    backgroundColor: colors.vermilion + '05',
    borderBottomLeftRadius: 80,
  },
  heroCornerReady: {
    backgroundColor: colors.jade + '10',
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  heroIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.vermilion + '10',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  heroIconContainerReady: {
    backgroundColor: colors.jade + '15',
  },
  heroHeaderText: {
    flex: 1,
  },
  heroTitle: {
    ...typography.h4,
  },
  heroSubtitle: {
    ...typography.caption,
    marginTop: 2,
  },
  refreshBtn: {
    padding: spacing.sm,
  },
  weakWordsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  weakWordChip: {
    backgroundColor: colors.surface,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  weakWordChipReady: {
    borderColor: colors.jade + '30',
    backgroundColor: colors.jade + '05',
  },
  weakWordHanzi: {
    fontSize: 24,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  weakWordPinyin: {
    ...typography.captionSmall,
    color: colors.textTertiary,
    textTransform: 'lowercase',
  },
  generateBtn: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.vermilionGlow,
  },
  startLessonBtn: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.sm,
  },
  generatingBtn: {
    backgroundColor: colors.surfaceTertiary,
    borderWidth: 1,
    borderColor: colors.border,
    shadowOpacity: 0,
    elevation: 0,
  },
  generatingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.sm,
  },
  generatingText: {
    color: colors.textSecondary,
    fontSize: 15,
    fontWeight: '600',
  },
  miniProgress: {
    height: 3,
    backgroundColor: colors.border,
    borderBottomLeftRadius: borderRadius.lg,
    borderBottomRightRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  miniProgressBar: {
    height: '100%',
    backgroundColor: colors.vermilion,
  },
  generateGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.sm,
  },
  generateText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  lessonContext: {
    ...typography.caption,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
  divider: {
    marginVertical: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
  },
  historyContainer: {
    gap: spacing.md,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  historyIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.surfaceTertiary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  historyInfo: {
    flex: 1,
  },
  historyTitle: {
    ...typography.bodyMedium,
  },
  historyMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 2,
  },
  historyDate: {
    ...typography.caption,
  },
  focusWordsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    gap: spacing.sm,
  },
  focusLabel: {
    ...typography.caption,
  },
  focusWord: {
    fontSize: 18,
    color: colors.textPrimary,
  },
  tipCard: {
    flexDirection: 'row',
    backgroundColor: colors.goldSubtle,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginTop: spacing.xl,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.gold + '20',
  },
  tipIcon: {
    fontSize: 20,
  },
  tipText: {
    ...typography.secondary,
    flex: 1,
    lineHeight: 22,
  },
});
