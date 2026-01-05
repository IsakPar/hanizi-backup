/**
 * LessonScreen
 *
 * Main screen for displaying and navigating through a lesson.
 * Loads lesson data and renders blocks through LessonRenderer.
 */

import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RefreshCw, ArrowLeft } from 'lucide-react-native';
import { LessonRenderer } from '../components/lesson/LessonRenderer';
import { LessonBackground } from '../components/lesson/LessonBackground';
import { useLessonContext } from '../context/LessonContext';
import { colors, spacing, shadows } from '../theme';
import type { LessonData } from '../types/lesson';

interface LessonScreenProps {
  lessonId: string;
  hskLevel?: number;
  onExit: () => void;
}

export default function LessonScreen({ lessonId, hskLevel = 1, onExit }: LessonScreenProps) {
  const insets = useSafeAreaInsets();
  const { curriculum, isLoading, error, loadCurriculum, getLessonById } = useLessonContext();
  const [lesson, setLesson] = useState<LessonData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Load curriculum if not already loaded
  useEffect(() => {
    if (!curriculum || curriculum.hskLevel !== hskLevel) {
      loadCurriculum(hskLevel);
    }
  }, [curriculum, hskLevel, loadCurriculum]);

  // Get lesson once curriculum is loaded
  useEffect(() => {
    if (curriculum && !isLoading) {
      const lessonData = getLessonById(lessonId);
      if (lessonData) {
        setLesson(lessonData);
        setLoadError(null);
        console.log('[LessonScreen] Lesson loaded:', lessonData.title, '- Blocks:', lessonData.blocks.length);
      } else {
        setLoadError(`Lesson not found: ${lessonId}`);
      }
    }
  }, [curriculum, isLoading, lessonId, getLessonById]);

  // Loading state
  if (isLoading || (!lesson && !loadError && !error)) {
    return (
      <LessonBackground>
        <View style={[styles.centerContainer, { paddingTop: insets.top }]}>
          <ActivityIndicator size="large" color={colors.vermilion} />
          <Text style={styles.loadingText}>Loading lesson...</Text>
        </View>
      </LessonBackground>
    );
  }

  // Error state
  if (error || loadError) {
    return (
      <LessonBackground>
        <View style={[styles.centerContainer, { paddingTop: insets.top }]}>
          <Text style={styles.errorTitle}>Unable to Load</Text>
          <Text style={styles.errorMessage}>{error || loadError}</Text>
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

  // Render lesson
  if (lesson) {
    return (
      <LessonRenderer
        lesson={lesson}
        onExit={onExit}
        onComplete={() => {
          console.log('[LessonScreen] Lesson completed!');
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
  loadingText: {
    marginTop: spacing.lg,
    fontSize: 16,
    color: colors.textSecondary,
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
