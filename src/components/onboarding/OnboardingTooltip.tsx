/**
 * Onboarding Tooltip
 *
 * Explanation box shown during onboarding
 * Positioned relative to the spotlight target
 */

import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { colors, spacing, borderRadius, typography } from '../../theme';
import type { SpotlightRect } from './SpotlightOverlay';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface OnboardingTooltipProps {
  title: string;
  description: string;
  icon?: string;
  target: SpotlightRect | null;
  step: number;
  totalSteps: number;
}

export function OnboardingTooltip({
  title,
  description,
  icon,
  target,
  step,
  totalSteps,
}: OnboardingTooltipProps) {
  // Determine if tooltip should be above or below the target
  const targetBottom = target ? target.y + target.height : SCREEN_HEIGHT / 2;
  const shouldShowAbove = targetBottom > SCREEN_HEIGHT * 0.5;

  return (
    <Animated.View
      entering={FadeInDown.duration(300).delay(100)}
      exiting={FadeOutDown.duration(200)}
      style={[
        styles.container,
        shouldShowAbove ? styles.positionAbove : styles.positionBelow,
        shouldShowAbove && target
          ? { bottom: SCREEN_HEIGHT - target.y + 20 }
          : target
            ? { top: target.y + target.height + 20 }
            : {},
      ]}
    >
      {/* Step indicator */}
      <View style={styles.stepIndicator}>
        <Text style={styles.stepText}>
          {step} of {totalSteps}
        </Text>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {icon && <Text style={styles.icon}>{icon}</Text>}
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>

      {/* Arrow pointing to target */}
      <View
        style={[
          styles.arrow,
          shouldShowAbove ? styles.arrowDown : styles.arrowUp,
        ]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
    zIndex: 1001,
  },
  positionAbove: {
    // Will be set dynamically
  },
  positionBelow: {
    // Will be set dynamically
  },
  stepIndicator: {
    position: 'absolute',
    top: -10,
    right: spacing.lg,
    backgroundColor: colors.vermilion,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  stepText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '600',
  },
  content: {
    alignItems: 'center',
  },
  icon: {
    fontSize: 32,
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.h3,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  description: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  arrow: {
    position: 'absolute',
    left: '50%',
    marginLeft: -10,
    width: 0,
    height: 0,
    borderLeftWidth: 10,
    borderRightWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  arrowUp: {
    top: -10,
    borderBottomWidth: 10,
    borderBottomColor: colors.surface,
  },
  arrowDown: {
    bottom: -10,
    borderTopWidth: 10,
    borderTopColor: colors.surface,
  },
});
