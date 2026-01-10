/**
 * LessonLoadingScreen
 *
 * Beautiful loading screen for lessons with animated elements.
 * Shows progress and Chinese-inspired aesthetic.
 */

import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  withSequence,
  withSpring,
  withDelay,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookOpen } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, borderRadius, shadows } from '../../theme';

const LOADING_MESSAGES = [
  'Preparing your lesson...',
  'Loading vocabulary...',
  'Getting audio ready...',
  'Almost there...',
];

export function LessonLoadingScreen() {
  const insets = useSafeAreaInsets();
  const [messageIndex, setMessageIndex] = useState(0);

  // Animated values
  const iconScale = useSharedValue(0.8);
  const iconRotate = useSharedValue(0);
  const dotsOpacity = useSharedValue(0);
  const pulseScale = useSharedValue(1);
  const characterOpacity = useSharedValue(0);

  useEffect(() => {
    // Icon entrance animation
    iconScale.value = withSpring(1, { damping: 12, stiffness: 100 });

    // Subtle icon pulse
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.ease) })
      ),
      -1
    );

    // Loading dots animation
    dotsOpacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 600 }),
        withTiming(0.3, { duration: 600 })
      ),
      -1
    );

    // Character fade in
    characterOpacity.value = withDelay(300, withTiming(1, { duration: 800 }));

    // Cycle through messages
    const messageInterval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 2000);

    return () => clearInterval(messageInterval);
  }, []);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: iconScale.value * pulseScale.value },
    ],
  }));

  const dotsAnimatedStyle = useAnimatedStyle(() => ({
    opacity: dotsOpacity.value,
  }));

  const characterAnimatedStyle = useAnimatedStyle(() => ({
    opacity: characterOpacity.value,
    transform: [
      { translateY: interpolate(characterOpacity.value, [0, 1], [10, 0]) },
    ],
  }));

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.content}>
        {/* Main icon with glow */}
        <Animated.View style={[styles.iconContainer, iconAnimatedStyle]}>
          <LinearGradient
            colors={[colors.vermilion, colors.vermilionLight]}
            style={styles.iconGradient}
          >
            <BookOpen size={40} color="#FFFFFF" strokeWidth={1.5} />
          </LinearGradient>

          {/* Glow effect */}
          <View style={styles.glowRing} />
        </Animated.View>

        {/* Chinese character decoration */}
        <Animated.Text style={[styles.decorativeCharacter, characterAnimatedStyle]}>
          学
        </Animated.Text>

        {/* Loading message */}
        <View style={styles.messageContainer}>
          <Text style={styles.loadingMessage}>
            {LOADING_MESSAGES[messageIndex]}
          </Text>

          {/* Animated dots */}
          <View style={styles.dotsContainer}>
            {[0, 1, 2].map((i) => (
              <Animated.View
                key={i}
                style={[
                  styles.dot,
                  {
                    opacity: dotsOpacity.value,
                    transform: [{ translateY: i * 0 }],
                  },
                ]}
              />
            ))}
          </View>
        </View>

        {/* Progress bar */}
        <View style={styles.progressContainer}>
          <LoadingBar />
        </View>
      </View>

      {/* Bottom decoration */}
      <View style={styles.bottomDecoration}>
        <View style={styles.decorativeLine} />
      </View>
    </View>
  );
}

function LoadingBar() {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 0 })
      ),
      -1
    );
  }, []);

  const barStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  return (
    <View style={styles.progressBar}>
      <Animated.View style={[styles.progressFill, barStyle]}>
        <LinearGradient
          colors={[colors.vermilion, colors.gold]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.progressGradient}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  iconContainer: {
    marginBottom: spacing.xl,
    position: 'relative',
  },
  iconGradient: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.vermilionGlow,
  },
  glowRing: {
    position: 'absolute',
    top: -8,
    left: -8,
    right: -8,
    bottom: -8,
    borderRadius: 52,
    borderWidth: 2,
    borderColor: colors.vermilion + '20',
  },
  decorativeCharacter: {
    fontSize: 48,
    fontWeight: '200',
    color: colors.textTertiary,
    marginBottom: spacing.xl,
    letterSpacing: 4,
  },
  messageContainer: {
    alignItems: 'center',
    minHeight: 60,
  },
  loadingMessage: {
    fontSize: 17,
    fontWeight: '500',
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.vermilion,
  },
  progressContainer: {
    width: '60%',
    marginTop: spacing.xl,
  },
  progressBar: {
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressGradient: {
    flex: 1,
    borderRadius: 2,
  },
  bottomDecoration: {
    paddingBottom: spacing.xxl,
    alignItems: 'center',
  },
  decorativeLine: {
    width: 40,
    height: 3,
    backgroundColor: colors.border,
    borderRadius: 2,
  },
});
