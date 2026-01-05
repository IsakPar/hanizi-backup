/**
 * BrushStroke - Calligraphy-inspired decorative elements
 *
 * Used for dividers, progress bars, and visual accents.
 * Inspired by Chinese calligraphy brush strokes (书法).
 */

import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing } from '../theme';

interface BrushDividerProps {
  style?: ViewStyle;
  variant?: 'light' | 'medium' | 'ink';
}

/**
 * Horizontal brush stroke divider
 */
export function BrushDivider({ style, variant = 'light' }: BrushDividerProps) {
  const gradientColors = {
    light: ['transparent', colors.border, colors.border, 'transparent'],
    medium: ['transparent', colors.inkWash + '40', colors.inkWash + '40', 'transparent'],
    ink: ['transparent', colors.ink + '20', colors.ink + '20', 'transparent'],
  };

  return (
    <LinearGradient
      colors={gradientColors[variant] as [string, string, string, string]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={[styles.divider, style]}
    />
  );
}

interface BrushProgressProps {
  progress: number; // 0-100
  height?: number;
  style?: ViewStyle;
  variant?: 'vermilion' | 'jade' | 'gold' | 'ink';
}

/**
 * Progress bar with brush stroke aesthetic
 */
export function BrushProgress({
  progress,
  height = 4,
  style,
  variant = 'vermilion',
}: BrushProgressProps) {
  const colorMap = {
    vermilion: [colors.vermilion, colors.vermilionLight],
    jade: [colors.jade, colors.jadeLight],
    gold: [colors.gold, colors.goldLight],
    ink: [colors.ink, colors.inkLight],
  };

  const clampedProgress = Math.min(100, Math.max(0, progress));

  return (
    <View style={[styles.progressContainer, { height }, style]}>
      <LinearGradient
        colors={colorMap[variant] as [string, string]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[
          styles.progressFill,
          {
            width: `${clampedProgress}%`,
            height,
          },
        ]}
      />
    </View>
  );
}

interface BrushAccentProps {
  width?: number;
  color?: string;
  position?: 'left' | 'top';
}

/**
 * Vertical or horizontal brush accent line
 * Used to indicate active states or add visual interest
 */
export function BrushAccent({
  width = 3,
  color = colors.vermilion,
  position = 'left',
}: BrushAccentProps) {
  const isVertical = position === 'left';

  return (
    <LinearGradient
      colors={['transparent', color, color, 'transparent']}
      start={{ x: 0, y: 0 }}
      end={isVertical ? { x: 0, y: 1 } : { x: 1, y: 0 }}
      style={[
        isVertical ? styles.accentVertical : styles.accentHorizontal,
        isVertical ? { width } : { height: width },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  divider: {
    height: 1,
    marginVertical: spacing.lg,
  },
  progressContainer: {
    backgroundColor: colors.surfaceTertiary,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    borderRadius: 999,
  },
  accentVertical: {
    position: 'absolute',
    left: 0,
    top: '10%',
    bottom: '10%',
    borderRadius: 999,
  },
  accentHorizontal: {
    position: 'absolute',
    top: 0,
    left: '10%',
    right: '10%',
    borderRadius: 999,
  },
});
