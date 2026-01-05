/**
 * SealBadge - Chinese seal stamp (印章) inspired badge
 *
 * Used for labels, status indicators, and decorative accents.
 * The traditional red seal is a symbol of authenticity in Chinese culture.
 */

import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, typography, spacing, borderRadius } from '../theme';

type SealVariant = 'vermilion' | 'jade' | 'gold' | 'ink' | 'subtle';
type SealSize = 'sm' | 'md' | 'lg';

interface SealBadgeProps {
  label: string;
  variant?: SealVariant;
  size?: SealSize;
  style?: ViewStyle;
  icon?: React.ReactNode;
}

const variantStyles: Record<SealVariant, { bg: string; text: string; border?: string }> = {
  vermilion: {
    bg: colors.vermilion,
    text: '#FFFFFF',
  },
  jade: {
    bg: colors.jade,
    text: '#FFFFFF',
  },
  gold: {
    bg: colors.gold,
    text: '#FFFFFF',
  },
  ink: {
    bg: colors.ink,
    text: '#FFFFFF',
  },
  subtle: {
    bg: colors.surfaceSecondary,
    text: colors.textSecondary,
    border: colors.border,
  },
};

const sizeStyles: Record<SealSize, { paddingH: number; paddingV: number; fontSize: number }> = {
  sm: { paddingH: 8, paddingV: 4, fontSize: 11 },
  md: { paddingH: 12, paddingV: 6, fontSize: 12 },
  lg: { paddingH: 16, paddingV: 8, fontSize: 13 },
};

export function SealBadge({
  label,
  variant = 'vermilion',
  size = 'md',
  style,
  icon,
}: SealBadgeProps) {
  const variantStyle = variantStyles[variant];
  const sizeStyle = sizeStyles[size];

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: variantStyle.bg,
          paddingHorizontal: sizeStyle.paddingH,
          paddingVertical: sizeStyle.paddingV,
          borderColor: variantStyle.border || 'transparent',
          borderWidth: variantStyle.border ? 1 : 0,
        },
        style,
      ]}
    >
      {icon && <View style={styles.icon}>{icon}</View>}
      <Text
        style={[
          styles.label,
          {
            color: variantStyle.text,
            fontSize: sizeStyle.fontSize,
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

/**
 * SealStamp - Circular seal stamp decoration
 * Used for profile avatars or special indicators
 */
export function SealStamp({
  children,
  size = 64,
  variant = 'vermilion',
}: {
  children: React.ReactNode;
  size?: number;
  variant?: 'vermilion' | 'jade' | 'gold';
}) {
  const bgColors = {
    vermilion: colors.vermilionSubtle,
    jade: colors.jadeSubtle,
    gold: colors.goldSubtle,
  };
  const borderColors = {
    vermilion: colors.vermilion,
    jade: colors.jade,
    gold: colors.gold,
  };

  return (
    <View
      style={[
        styles.stamp,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bgColors[variant],
          borderColor: borderColors[variant],
        },
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.sm,
    alignSelf: 'flex-start',
  },
  icon: {
    marginRight: spacing.xs,
  },
  label: {
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  stamp: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
