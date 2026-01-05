/**
 * InkCard - Premium card with subtle ink-wash gradient
 *
 * Inspired by traditional Chinese ink wash painting (水墨画)
 * Combined with Apple's refined elevation system
 */

import React from 'react';
import { View, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, borderRadius, shadows, spacing } from '../theme';

type CardVariant = 'default' | 'elevated' | 'vermilion' | 'jade' | 'gold';

interface InkCardProps {
  children: React.ReactNode;
  variant?: CardVariant;
  onPress?: () => void;
  style?: ViewStyle;
  padding?: keyof typeof spacing;
  active?: boolean;
}

const variantConfig: Record<CardVariant, {
  gradient: string[];
  borderColor?: string;
  shadow: typeof shadows.md;
}> = {
  default: {
    gradient: ['#FFFFFF', '#FAFAF9'],
    shadow: shadows.md,
  },
  elevated: {
    gradient: ['#FFFFFF', '#FAFAF9'],
    shadow: shadows.lg,
  },
  vermilion: {
    gradient: ['#FFFFFF', '#FFFBFB'],
    borderColor: colors.vermilion + '15',
    shadow: shadows.md,
  },
  jade: {
    gradient: ['#FFFFFF', '#FBFEFD'],
    borderColor: colors.jade + '15',
    shadow: shadows.md,
  },
  gold: {
    gradient: ['#FFFFFF', '#FFFDF7'],
    borderColor: colors.gold + '15',
    shadow: shadows.md,
  },
};

export function InkCard({
  children,
  variant = 'default',
  onPress,
  style,
  padding = 'lg',
  active = false,
}: InkCardProps) {
  const config = variantConfig[variant];

  const cardContent = (
    <LinearGradient
      colors={config.gradient as [string, string]}
      style={[
        styles.gradient,
        {
          padding: spacing[padding],
          borderColor: config.borderColor || colors.border,
        },
        active && styles.activeCard,
        style,
      ]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
    >
      {children}
    </LinearGradient>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onPress}
        style={[styles.container, config.shadow, active && shadows.vermilionGlow]}
      >
        {cardContent}
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.container, config.shadow]}>
      {cardContent}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
  },
  gradient: {
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  activeCard: {
    borderColor: colors.vermilion + '30',
    borderWidth: 1.5,
  },
});
