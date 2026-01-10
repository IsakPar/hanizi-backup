/**
 * StoryPlayerScreen
 * 
 * Full-screen story playback using the existing LessonRenderer.
 * Handles download, validation, and tracking.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Download, WifiOff, RefreshCw } from 'lucide-react-native';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { LessonRenderer } from '../components/lesson/LessonRenderer';
import { LessonBackground } from '../components/lesson/LessonBackground';
import {
  getStoredStory,
  downloadAndStoreStory,
  validateStoredStory,
  trackListen,
  trackComplete,
  transformStoryToBlocks,
  type StoredStory,
  type DownloadProgress,
  type ValidationResult,
} from '../services/stories';
import { useMetrics } from '../context/MetricsContext';
import { colors, spacing, typography } from '../theme';

interface StoryPlayerScreenProps {
  storyId: string;
  storyTitle?: string;
  onExit: () => void;
}

type PlayerState =
  | { status: 'loading' }
  | { status: 'downloading'; progress: DownloadProgress }
  | { status: 'validating' }
  | { status: 'ready'; story: StoredStory }
  | { status: 'error'; error: string; canRetry: boolean }
  | { status: 'expired'; reason: 'offline' | 'removed' };

export default function StoryPlayerScreen({
  storyId,
  storyTitle,
  onExit,
}: StoryPlayerScreenProps) {
  const insets = useSafeAreaInsets();
  const { recordEvent } = useMetrics();
  const [state, setState] = useState<PlayerState>({ status: 'loading' });
  const [startTime] = useState(Date.now());

  // Load or download story
  useEffect(() => {
    loadStory();
  }, [storyId]);

  const loadStory = useCallback(async () => {
    setState({ status: 'loading' });

    try {
      // Check if already downloaded
      const stored = await getStoredStory(storyId);

      if (stored) {
        // Validate (30-day check)
        setState({ status: 'validating' });
        const result = await validateStoredStory(storyId);

        if (result.valid) {
          setState({ status: 'ready', story: result.story });
          trackListen(storyId, 'direct');
          return;
        }

        // Handle invalid
        if (result.reason === 'offline') {
          setState({ status: 'expired', reason: 'offline' });
        } else {
          setState({ status: 'expired', reason: 'removed' });
        }
        return;
      }

      // Need to download
      setState({
        status: 'downloading',
        progress: { phase: 'downloading', percent: 0 },
      });

      const downloaded = await downloadAndStoreStory(storyId, (progress) => {
        setState({ status: 'downloading', progress });
      });

      setState({ status: 'ready', story: downloaded });
      trackListen(storyId, 'download');
    } catch (err) {
      setState({
        status: 'error',
        error: err instanceof Error ? err.message : 'Failed to load story',
        canRetry: true,
      });
    }
  }, [storyId]);

  // Handle story completion
  const handleComplete = useCallback(() => {
    const durationSeconds = Math.round((Date.now() - startTime) / 1000);
    trackComplete(storyId, durationSeconds);

    // Track vocab exposure
    if (state.status === 'ready') {
      const vocabIds = state.story.bundle.vocabulary.map(v => v.vocabId);
      for (const vocabId of vocabIds) {
        recordEvent({
          targetId: vocabId,
          targetType: 'word',
          source: 'story_exposure',
          correct: null, // Passive exposure
        });
      }
    }

    onExit();
  }, [storyId, startTime, state, recordEvent, onExit]);

  // Render based on state
  if (state.status === 'loading' || state.status === 'validating') {
    return (
      <LessonBackground>
        <View style={[styles.centerContainer, { paddingTop: insets.top }]}>
          <ActivityIndicator size="large" color={colors.vermilion} />
          <Text style={styles.loadingText}>
            {state.status === 'validating' ? 'Checking access...' : 'Loading...'}
          </Text>
        </View>
      </LessonBackground>
    );
  }

  if (state.status === 'downloading') {
    return (
      <LessonBackground>
        <View style={[styles.centerContainer, { paddingTop: insets.top }]}>
          <Animated.View entering={FadeIn} style={styles.downloadCard}>
            <Download size={48} color={colors.vermilion} />
            <Text style={styles.downloadTitle}>Downloading Story</Text>
            <Text style={styles.downloadSubtitle}>{storyTitle || 'Preparing for offline use'}</Text>

            <View style={styles.progressContainer}>
              <View style={styles.progressTrack}>
                <Animated.View
                  style={[styles.progressFill, { width: `${state.progress.percent}%` }]}
                />
              </View>
              <Text style={styles.progressText}>
                {state.progress.phase === 'downloading' && 'Fetching content...'}
                {state.progress.phase === 'saving_audio' && 'Saving audio...'}
                {state.progress.phase === 'complete' && 'Complete!'}
              </Text>
            </View>

            <TouchableOpacity style={styles.cancelButton} onPress={onExit}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </LessonBackground>
    );
  }

  if (state.status === 'expired') {
    return (
      <LessonBackground>
        <View style={[styles.centerContainer, { paddingTop: insets.top }]}>
          <Animated.View entering={FadeInUp} style={styles.expiredCard}>
            <WifiOff size={48} color={colors.textSecondary} />
            <Text style={styles.expiredTitle}>
              {state.reason === 'offline' ? 'Story Expired' : 'Story Unavailable'}
            </Text>
            <Text style={styles.expiredText}>
              {state.reason === 'offline'
                ? 'Connect to the internet to refresh this story.'
                : 'This story is no longer available.'}
            </Text>
            <TouchableOpacity style={styles.backButton} onPress={onExit}>
              <ArrowLeft size={18} color={colors.textSecondary} />
              <Text style={styles.backText}>Go Back</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </LessonBackground>
    );
  }

  if (state.status === 'error') {
    return (
      <LessonBackground>
        <View style={[styles.centerContainer, { paddingTop: insets.top }]}>
          <Text style={styles.errorTitle}>Unable to Load</Text>
          <Text style={styles.errorMessage}>{state.error}</Text>
          <View style={styles.errorButtons}>
            {state.canRetry && (
              <TouchableOpacity style={styles.retryButton} onPress={loadStory}>
                <RefreshCw size={18} color="#FFFFFF" />
                <Text style={styles.retryText}>Retry</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.backButton} onPress={onExit}>
              <ArrowLeft size={18} color={colors.textSecondary} />
              <Text style={styles.backText}>Go Back</Text>
            </TouchableOpacity>
          </View>
        </View>
      </LessonBackground>
    );
  }

  // Ready - transform and render
  const blocks = transformStoryToBlocks(state.story.bundle);

  return (
    <LessonRenderer
      lessonId={storyId}
      lessonTitle={state.story.bundle.title}
      blocks={blocks}
      onComplete={handleComplete}
      onExit={onExit}
    />
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: 16,
    color: colors.textSecondary,
  },
  downloadCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.xl,
    alignItems: 'center',
    width: '100%',
    maxWidth: 320,
  },
  downloadTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.md,
  },
  downloadSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  progressContainer: {
    width: '100%',
    marginTop: spacing.lg,
  },
  progressTrack: {
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.vermilion,
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: colors.textTertiary,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  cancelButton: {
    marginTop: spacing.lg,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  cancelText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  expiredCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.xl,
    alignItems: 'center',
    width: '100%',
    maxWidth: 320,
  },
  expiredTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.md,
  },
  expiredText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    textAlign: 'center',
    lineHeight: 20,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  errorButtons: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.vermilion,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: 8,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  backText: {
    color: colors.textSecondary,
  },
});
