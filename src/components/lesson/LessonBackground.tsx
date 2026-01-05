/**
 * LessonBackground
 *
 * Premium background for lesson screens with subtle Chinese-inspired textures.
 */

import React, { ReactNode } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../../theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface LessonBackgroundProps {
  children: ReactNode;
  variant?: 'default' | 'warm' | 'cool' | 'dark';
}

export function LessonBackground({ children, variant = 'default' }: LessonBackgroundProps) {
  const gradientColors = {
    default: ['#FAF9F7', '#F5F3F0', '#EEEBE7'] as const,
    warm: ['#FEF9E7', '#FAF9F7', '#F5F3F0'] as const,
    cool: ['#F0FDF9', '#FAF9F7', '#F5F3F0'] as const,
    dark: ['#292524', '#1C1917', '#0C0A09'] as const,
  };

  const circleOpacity = variant === 'dark' ? 0.05 : 0.04;

  return (
    <View style={styles.container}>
      {/* Base gradient */}
      <LinearGradient
        colors={gradientColors[variant]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.3, y: 1 }}
      />

      {/* Decorative circles (subtle ink wash effect) */}
      <View
        style={[
          styles.decorativeCircle,
          styles.circleTopRight,
          { opacity: circleOpacity },
        ]}
      />
      <View
        style={[
          styles.decorativeCircle,
          styles.circleBottomLeft,
          { opacity: circleOpacity * 0.7 },
        ]}
      />

      {/* Content */}
      <View style={styles.content}>{children}</View>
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
  },
  decorativeCircle: {
    position: 'absolute',
    borderRadius: 9999,
    backgroundColor: colors.ink,
  },
  circleTopRight: {
    width: SCREEN_WIDTH * 0.8,
    height: SCREEN_WIDTH * 0.8,
    top: -SCREEN_WIDTH * 0.3,
    right: -SCREEN_WIDTH * 0.3,
  },
  circleBottomLeft: {
    width: SCREEN_WIDTH * 0.6,
    height: SCREEN_WIDTH * 0.6,
    bottom: -SCREEN_WIDTH * 0.2,
    left: -SCREEN_WIDTH * 0.2,
  },
});
