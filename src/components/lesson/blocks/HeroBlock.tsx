/**
 * HeroBlock
 *
 * Lesson introduction screen with title and decorative elements.
 * Premium Chinese-inspired design.
 */

import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
} from 'react-native-reanimated';
import { Sparkles, BookOpen } from 'lucide-react-native';
import { BlockFooter } from '../BlockFooter';
import { HeroBlockContent } from '../../../types/lesson';
import { colors, spacing, shadows } from '../../../theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface HeroBlockProps {
  data: HeroBlockContent;
  onNext: () => void;
}

export function HeroBlock({ data, onNext }: HeroBlockProps) {
  const scale = useSharedValue(0.9);
  const opacity = useSharedValue(0);

  useEffect(() => {
    scale.value = withDelay(100, withSpring(1, { damping: 12 }));
    opacity.value = withDelay(100, withSpring(1));
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  // Theme colors
  const isDark = data.theme === 'dark_mystery';
  const gradientColors = isDark
    ? (['#1C1917', '#292524', '#44403C'] as const)
    : (['#C23A3A', '#E85D5D', '#F87171'] as const);

  return (
    <View style={styles.container}>
      {/* Background */}
      <LinearGradient
        colors={gradientColors}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {/* Decorative circles */}
      <View style={[styles.circle, styles.circle1]} />
      <View style={[styles.circle, styles.circle2]} />
      <View style={[styles.circle, styles.circle3]} />

      {/* Content */}
      <Animated.View style={[styles.content, animatedStyle]}>
        {/* Icon badge */}
        <View style={styles.iconBadge}>
          <BookOpen size={32} color="#FFFFFF" />
        </View>

        {/* Title */}
        <Text style={styles.title}>{data.title}</Text>

        {/* Subtitle */}
        {data.subtitle && (
          <Text style={styles.subtitle}>{data.subtitle}</Text>
        )}

        {/* Decorative seal */}
        <View style={styles.seal}>
          <View style={styles.sealInner}>
            <Text style={styles.sealText}>学</Text>
          </View>
        </View>
      </Animated.View>

      <BlockFooter onNext={onNext} nextLabel="Begin Lesson" showBack={false} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: -60, // Extend behind progress bar
    paddingTop: 60,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    marginBottom: 100, // Space for footer
  },
  iconBadge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    ...shadows.lg,
  },
  title: {
    fontSize: 36,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: spacing.md,
    letterSpacing: -0.5,
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  subtitle: {
    fontSize: 17,
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
    maxWidth: 300,
    lineHeight: 24,
  },
  seal: {
    position: 'absolute',
    bottom: 40,
    right: 30,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '15deg' }],
  },
  sealInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sealText: {
    fontSize: 24,
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '300',
  },
  // Decorative circles
  circle: {
    position: 'absolute',
    borderRadius: 9999,
  },
  circle1: {
    top: -100,
    right: -100,
    width: 300,
    height: 300,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  circle2: {
    bottom: 100,
    left: -80,
    width: 200,
    height: 200,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  circle3: {
    top: '30%',
    left: '40%',
    width: 400,
    height: 400,
    backgroundColor: 'rgba(255,255,255,0.02)',
    transform: [{ translateX: -200 }, { translateY: -200 }],
  },
});
