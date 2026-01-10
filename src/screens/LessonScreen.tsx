/**
 * LessonScreen
 *
 * Main screen for displaying and navigating through a lesson.
 * Uses content compiler to enrich blocks and preload audio before rendering.
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RefreshCw, ArrowLeft } from 'lucide-react-native';
import { LessonRenderer } from '../components/lesson/LessonRenderer';
import { LessonBackground } from '../components/lesson/LessonBackground';
import { LessonLoadingScreen } from '../components/lesson/LessonLoadingScreen';
import { useLessonContext } from '../context/LessonContext';
import { useCompiledLesson } from '../services/content-compiler';
import { colors, spacing, shadows } from '../theme';

interface LessonScreenProps {
  lessonId: string;
  hskLevel?: number;
  onExit: () => void;
}

const MIN_LOADING_TIME = 1500; // Minimum time to show loading screen (ms)

export default function LessonScreen({ lessonId, hskLevel = 1, onExit }: LessonScreenProps) {
  const insets = useSafeAreaInsets();
  const { loadCurriculum } = useLessonContext();
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);

  // Use compiled lesson with enrichment and audio preloading
  const { lesson, isCompiling, error } = useCompiledLesson(lessonId, {
    hskLevel,
  });

  // Ensure skeleton shows for minimum time to prevent flash
  useEffect(() => {
    const timer = setTimeout(() => {
      setMinTimeElapsed(true);
    }, MIN_LOADING_TIME);

    return () => clearTimeout(timer);
  }, []);

  // Loading state - show skeleton (wait for both compilation AND minimum time)
  const isLoading = isCompiling || (!lesson && !error) || !minTimeElapsed;

  if (isLoading && !error) {
    return (
      <LessonBackground>
        <LessonLoadingScreen />
      </LessonBackground>
    );
  }

  // Error state
  if (error) {
    return (
      <LessonBackground>
        <View style={[styles.centerContainer, { paddingTop: insets.top }]}>
          <Text style={styles.errorTitle}>Unable to Load</Text>
          <Text style={styles.errorMessage}>{error}</Text>
          <View style={styles.errorButtons}>
            <TouchableOpacity style={styles.retryButton} onPress={() => loadCurriculum(hskLevel)}>
              <RefreshCw size={18} color="#FFFFFF" />
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.backButton} onPress={onExit}>
              <ArrowLeft size={18} color={colors.textSecondary} />
              <Text style={styles.backText}>Go Back</Text>
            </TouchableOpacity>
          </View>
        </View>
      </LessonBackground>
    );
  }

  // Render lesson with compiled content
  if (lesson) {
    return (
      <LessonRenderer
        lesson={lesson}
        onExit={onExit}
        onComplete={() => {
          console.log('[LessonScreen] Lesson completed!', {
            id: lesson.id,
            audioStats: lesson.audioStats,
          });
        }}
      />
    );
  }

  return null;
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  errorMessage: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
    maxWidth: 280,
  },
  errorButtons: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.vermilion,
    borderRadius: 12,
    ...shadows.sm,
  },
  retryText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surfaceTertiary,
    borderRadius: 12,
  },
  backText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textSecondary,
  },
});
