/**
 * HeroBlock - Premium Redesign
 *
 * Elegant lesson introduction with smooth animations.
 * Clean, sophisticated Chinese-inspired design.
 */

import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { BookOpen, Sparkles } from 'lucide-react-native';
import { BlockFooter } from '../BlockFooter';
import { HeroBlockContent } from '../../../types/lesson';
import { colors, spacing, shadows, typography } from '../../../theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface HeroBlockProps {
  data: HeroBlockContent;
  onNext: () => void;
}

export function HeroBlock({ data, onNext }: HeroBlockProps) {
  // Smooth fade-in animations
  const headerOpacity = useSharedValue(0);
  const headerTranslate = useSharedValue(20);
  const titleOpacity = useSharedValue(0);
  const titleTranslate = useSharedValue(30);
  const subtitleOpacity = useSharedValue(0);
  const decorOpacity = useSharedValue(0);

  useEffect(() => {
    // Smooth sequential fade-in
    headerOpacity.value = withDelay(100, withTiming(1, { duration: 400, easing: Easing.out(Easing.quad) }));
    headerTranslate.value = withDelay(100, withTiming(0, { duration: 500, easing: Easing.out(Easing.quad) }));

    titleOpacity.value = withDelay(250, withTiming(1, { duration: 500, easing: Easing.out(Easing.quad) }));
    titleTranslate.value = withDelay(250, withTiming(0, { duration: 600, easing: Easing.out(Easing.quad) }));

    subtitleOpacity.value = withDelay(450, withTiming(1, { duration: 400, easing: Easing.out(Easing.quad) }));
    decorOpacity.value = withDelay(600, withTiming(1, { duration: 600, easing: Easing.out(Easing.quad) }));
  }, []);

  const headerStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.value,
    transform: [{ translateY: headerTranslate.value }],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleTranslate.value }],
  }));

  const subtitleStyle = useAnimatedStyle(() => ({
    opacity: subtitleOpacity.value,
  }));

  const decorStyle = useAnimatedStyle(() => ({
    opacity: decorOpacity.value,
  }));

  // Theme variants
  const isDark = data.theme === 'dark_mystery';
  const gradientColors = isDark
    ? ['#1C1917', '#292524'] as const
    : ['#DC2626', '#B91C1C'] as const;

  return (
    <View style={styles.container}>
      {/* Background gradient */}
      <LinearGradient
        colors={gradientColors}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.3, y: 1 }}
      />

      {/* Subtle pattern overlay */}
      <View style={styles.patternOverlay}>
        <Animated.View style={[styles.patternCircle, styles.patternCircle1, decorStyle]} />
        <Animated.View style={[styles.patternCircle, styles.patternCircle2, decorStyle]} />
      </View>

      {/* Soft glow effect */}
      <Animated.View style={[styles.glowOverlay, decorStyle]}>
        <View style={styles.glowSpot} />
        <View style={styles.glowSpotSecondary} />
      </Animated.View>

      {/* Main content */}
      <View style={styles.content}>
        {/* Top section with icon */}
        <Animated.View style={[styles.header, headerStyle]}>
          <View style={styles.iconContainer}>
            <BookOpen size={28} color="rgba(255,255,255,0.9)" strokeWidth={1.5} />
          </View>
          <Text style={styles.lessonLabel}>LESSON</Text>
        </Animated.View>

        {/* Title section */}
        <Animated.View style={[styles.titleSection, titleStyle]}>
          <Text style={styles.title}>{data.title}</Text>
          {data.subtitle && (
            <Animated.Text style={[styles.subtitle, subtitleStyle]}>
              {data.subtitle}
            </Animated.Text>
          )}
        </Animated.View>

        {/* Bottom decorative element */}
        <Animated.View style={[styles.decorativeSection, decorStyle]}>
          <View style={styles.dividerLine} />
          <View style={styles.sealContainer}>
            <Text style={styles.sealCharacter}>学</Text>
          </View>
          <View style={styles.dividerLine} />
        </Animated.View>
      </View>

      {/* Footer */}
      <BlockFooter
        onNext={onNext}
        nextLabel="Begin"
        showBack={false}
        variant="light"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: -120,
    paddingTop: 120,
  },
  patternOverlay: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  patternCircle: {
    position: 'absolute',
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  patternCircle1: {
    top: -150,
    right: -100,
    width: 400,
    height: 400,
  },
  patternCircle2: {
    bottom: 50,
    left: -150,
    width: 350,
    height: 350,
  },
  glowOverlay: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  glowSpot: {
    position: 'absolute',
    top: '20%',
    right: -50,
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(255,200,150,0.12)',
  },
  glowSpotSecondary: {
    position: 'absolute',
    bottom: '30%',
    left: -80,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl * 2,
    paddingBottom: 100,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  lessonLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 3,
  },
  titleSection: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    marginTop: -spacing.xxl,
  },
  title: {
    fontSize: 42,
    fontWeight: '300',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: -1,
    lineHeight: 52,
  },
  subtitle: {
    fontSize: 17,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    marginTop: spacing.lg,
    lineHeight: 26,
    maxWidth: 300,
    fontWeight: '400',
  },
  decorativeSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    marginBottom: spacing.xl,
  },
  dividerLine: {
    height: 1,
    width: 60,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  sealContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sealCharacter: {
    fontSize: 22,
    color: 'rgba(255,255,255,0.4)',
    fontWeight: '300',
  },
});
