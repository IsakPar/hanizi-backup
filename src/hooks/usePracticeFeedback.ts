/**
 * usePracticeFeedback - Haptics & sound feedback for practice modes
 *
 * Provides haptic and sound feedback for correct/wrong answers.
 */

import { useCallback, useRef, useEffect } from 'react';
import * as Haptics from 'expo-haptics';
import { Audio } from 'expo-av';

interface FeedbackOptions {
  hapticsEnabled: boolean;
  soundEnabled: boolean;
}

// Base URL for feedback sounds on R2
const SOUNDS_BASE_URL = 'https://hanzimaster-backend-v2.isak-parild.workers.dev/v1/releases/1/0.6.2/audio/feedback';

export function usePracticeFeedback(options: FeedbackOptions) {
  const { hapticsEnabled, soundEnabled } = options;

  // Cache loaded sounds for quick playback
  const soundsRef = useRef<{
    success?: Audio.Sound;
    error?: Audio.Sound;
    tap?: Audio.Sound;
  }>({});

  // Preload sounds when enabled
  useEffect(() => {
    if (!soundEnabled) return;

    const loadSounds = async () => {
      try {
        // Load success sound
        const { sound: successSound } = await Audio.Sound.createAsync(
          { uri: `${SOUNDS_BASE_URL}/success.mp3` },
          { shouldPlay: false, volume: 0.5 }
        );
        soundsRef.current.success = successSound;

        // Load error sound
        const { sound: errorSound } = await Audio.Sound.createAsync(
          { uri: `${SOUNDS_BASE_URL}/error.mp3` },
          { shouldPlay: false, volume: 0.4 }
        );
        soundsRef.current.error = errorSound;

        // Load tap sound
        const { sound: tapSound } = await Audio.Sound.createAsync(
          { uri: `${SOUNDS_BASE_URL}/tap.mp3` },
          { shouldPlay: false, volume: 0.3 }
        );
        soundsRef.current.tap = tapSound;
      } catch (err) {
        // Sounds may not exist yet - fail silently
        if (__DEV__) {
          console.log('[usePracticeFeedback] Could not load feedback sounds:', err);
        }
      }
    };

    loadSounds();

    // Cleanup on unmount
    return () => {
      soundsRef.current.success?.unloadAsync();
      soundsRef.current.error?.unloadAsync();
      soundsRef.current.tap?.unloadAsync();
    };
  }, [soundEnabled]);

  // Play a cached sound
  const playSound = useCallback(async (soundKey: 'success' | 'error' | 'tap') => {
    const sound = soundsRef.current[soundKey];
    if (!sound) return;

    try {
      await sound.setPositionAsync(0);
      await sound.playAsync();
    } catch (err) {
      // Ignore playback errors
    }
  }, []);

  // Trigger success feedback
  const triggerSuccess = useCallback(async () => {
    if (hapticsEnabled) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    if (soundEnabled) {
      playSound('success');
    }
  }, [hapticsEnabled, soundEnabled, playSound]);

  // Trigger error/wrong feedback
  const triggerError = useCallback(async () => {
    if (hapticsEnabled) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }

    if (soundEnabled) {
      playSound('error');
    }
  }, [hapticsEnabled, soundEnabled, playSound]);

  // Light tap feedback for selections
  const triggerTap = useCallback(async () => {
    if (hapticsEnabled) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    if (soundEnabled) {
      playSound('tap');
    }
  }, [hapticsEnabled, soundEnabled, playSound]);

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
