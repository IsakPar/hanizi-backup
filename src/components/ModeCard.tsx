/**
 * ModeCard - Practice mode selection card
 *
 * Premium card design for vocabulary practice modes.
 * Features ink-wash gradient with colored accent bar.
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';
import { BrushAccent } from './BrushStroke';

const SCREEN_WIDTH = Dimensions.get('window').width;
const CARD_WIDTH = (SCREEN_WIDTH - spacing.xl * 2 - spacing.md) / 2;

interface ModeCardProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  active?: boolean;
  onPress: () => void;
  accentColor?: string;
}

export function ModeCard({
  title,
  subtitle,
  icon,
  active = false,
  onPress,
  accentColor = colors.vermilion,
}: ModeCardProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={[
        styles.container,
        active && { ...shadows.vermilionGlow },
      ]}
    >
      <LinearGradient
        colors={active ? ['#FFFFFF', '#FFFBFB'] : ['#FFFFFF', '#FAFAF9']}
        style={[
          styles.gradient,
          active && { borderColor: accentColor + '30' },
        ]}
      >
        {/* Color accent - always visible */}
        <BrushAccent color={accentColor} width={3} />

        {/* Icon container */}
        <View style={[styles.iconContainer, { backgroundColor: accentColor + '10' }]}>
          {icon}
        </View>

        {/* Text content */}
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    width: CARD_WIDTH,
    borderRadius: borderRadius.xl,
    ...shadows.md,
  },
  gradient: {
    padding: spacing.lg,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 140,
    overflow: 'hidden',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h4,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textTertiary,
  },
});
