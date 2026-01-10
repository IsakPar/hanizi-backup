/**
 * WordChip
 *
 * Reusable word chip component for displaying hanzi with optional pinyin.
 * Used in drag sentence, scramble, and other word-based exercises.
 */

import React from 'react';
import { Text, StyleSheet, TouchableOpacity, ViewStyle, TextStyle } from 'react-native';
import { colors, spacing, borderRadius, shadows } from '../../../../theme';

export type WordChipVariant = 'default' | 'selected' | 'correct' | 'wrong';

interface WordChipProps {
  hanzi: string;
  pinyin?: string;
  showPinyin?: boolean;
  variant?: WordChipVariant;
  onPress?: () => void;
  disabled?: boolean;
  size?: 'small' | 'medium' | 'large';
}

export function WordChip({
  hanzi,
  pinyin,
  showPinyin = true,
  variant = 'default',
  onPress,
  disabled = false,
  size = 'medium',
}: WordChipProps) {
  const chipStyle = [
    styles.chip,
    sizeStyles[size].chip,
    variantStyles[variant].chip,
  ];

  const hanziStyle = [
    styles.hanzi,
    sizeStyles[size].hanzi,
    variantStyles[variant].hanzi,
  ];

  const pinyinStyle = [
    styles.pinyin,
    sizeStyles[size].pinyin,
    variantStyles[variant].pinyin,
  ];

  return (
    <TouchableOpacity
      style={chipStyle}
      onPress={onPress}
      disabled={disabled || !onPress}
      activeOpacity={0.7}
    >
      <Text style={hanziStyle}>{hanzi}</Text>
      {showPinyin && pinyin && (
        <Text style={pinyinStyle}>{pinyin}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  hanzi: {
    fontWeight: '700',
    textAlign: 'center',
  },
  pinyin: {
    textAlign: 'center',
    marginTop: 2,
  },
});

// Size variants
const sizeStyles = {
  small: StyleSheet.create({
    chip: {
      paddingVertical: spacing.xs,
      paddingHorizontal: spacing.md,
      borderRadius: borderRadius.md,
      minWidth: 40,
    },
    hanzi: {
      fontSize: 16,
    },
    pinyin: {
      fontSize: 10,
    },
  }),
  medium: StyleSheet.create({
    chip: {
      paddingVertical: spacing.sm + 2,
      paddingHorizontal: spacing.lg,
      borderRadius: borderRadius.lg,
      minWidth: 56,
    },
    hanzi: {
      fontSize: 22,
    },
    pinyin: {
      fontSize: 12,
    },
  }),
  large: StyleSheet.create({
    chip: {
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.xl,
      borderRadius: borderRadius.lg,
      minWidth: 64,
    },
    hanzi: {
      fontSize: 26,
    },
    pinyin: {
      fontSize: 14,
    },
  }),
};

// Color variants
const variantStyles = {
  default: StyleSheet.create({
    chip: {
      backgroundColor: colors.surface,
      borderWidth: 2,
      borderColor: colors.border,
    },
    hanzi: {
      color: colors.textPrimary,
    },
    pinyin: {
      color: colors.textTertiary,
    },
  }),
  selected: StyleSheet.create({
    chip: {
      backgroundColor: colors.vermilion,
      borderWidth: 0,
    },
    hanzi: {
      color: '#FFFFFF',
    },
    pinyin: {
      color: 'rgba(255,255,255,0.8)',
    },
  }),
  correct: StyleSheet.create({
    chip: {
      backgroundColor: colors.jade,
      borderWidth: 0,
    },
    hanzi: {
      color: '#FFFFFF',
    },
    pinyin: {
      color: 'rgba(255,255,255,0.8)',
    },
  }),
  wrong: StyleSheet.create({
    chip: {
      backgroundColor: colors.vermilion,
      borderWidth: 0,
    },
    hanzi: {
      color: '#FFFFFF',
    },
    pinyin: {
      color: 'rgba(255,255,255,0.8)',
    },
  }),
};
