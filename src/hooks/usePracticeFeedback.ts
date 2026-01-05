/**
 * usePracticeFeedback - Haptics & sound feedback for practice modes
 *
 * Provides haptic and sound feedback for correct/wrong answers.
 */

import { useCallback } from 'react';
import * as Haptics from 'expo-haptics';

interface FeedbackOptions {
  hapticsEnabled: boolean;
  soundEnabled: boolean;
}

export function usePracticeFeedback(options: FeedbackOptions) {
  const { hapticsEnabled, soundEnabled } = options;

  // Trigger success feedback
  const triggerSuccess = useCallback(async () => {
    if (hapticsEnabled) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    if (soundEnabled) {
      // Sound placeholder - can integrate expo-av later
      // For now, haptics provide the primary feedback
    }
  }, [hapticsEnabled, soundEnabled]);

  // Trigger error/wrong feedback
  const triggerError = useCallback(async () => {
    if (hapticsEnabled) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }

    if (soundEnabled) {
      // Sound placeholder
    }
  }, [hapticsEnabled, soundEnabled]);

  // Light tap feedback for selections
  const triggerTap = useCallback(async () => {
    if (hapticsEnabled) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, [hapticsEnabled]);

  // Medium impact for card flips
  const triggerFlip = useCallback(async () => {
    if (hapticsEnabled) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  }, [hapticsEnabled]);

  return {
    triggerSuccess,
    triggerError,
    triggerTap,
    triggerFlip,
  };
}
