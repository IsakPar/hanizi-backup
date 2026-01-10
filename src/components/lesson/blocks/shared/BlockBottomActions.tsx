/**
 * BlockBottomActions
 *
 * Fixed bottom action bar for exercise blocks.
 * Includes check button, reset button, and success message.
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Animated, { FadeIn, FadeInUp, Easing } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, ArrowRight, RotateCcw } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, borderRadius, shadows } from '../../../../theme';

interface BlockBottomActionsProps {
  canCheck: boolean;
  isCorrect: boolean;
  showReset?: boolean;
  onCheck: () => void;
  onReset?: () => void;
  checkLabel?: string;
  resetLabel?: string;
  successLabel?: string;
  placeholderText?: string;
}

export function BlockBottomActions({
  canCheck,
  isCorrect,
  showReset = false,
  onCheck,
  onReset,
  checkLabel = 'Check Answer',
  resetLabel = 'Start over',
  successLabel = 'Perfect!',
  placeholderText = 'Select an answer to continue',
}: BlockBottomActionsProps) {
  const insets = useSafeAreaInsets();

  return (
    <Animated.View
      entering={FadeInUp.delay(300).duration(300).easing(Easing.out(Easing.cubic))}
      style={[styles.container, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}
    >
      {/* Success message */}
      {isCorrect && (
        <Animated.View
          entering={FadeIn.duration(200)}
          style={styles.successMessage}
        >
          <Check size={20} color={colors.jade} />
          <Text style={styles.successText}>{successLabel}</Text>
        </Animated.View>
      )}

      {/* Check button */}
      {canCheck && !isCorrect && (
        <TouchableOpacity
          onPress={onCheck}
          activeOpacity={0.9}
          style={styles.checkButtonContainer}
        >
          <LinearGradient
            colors={[colors.vermilion, colors.vermilionLight]}
            style={styles.checkButton}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.checkButtonText}>{checkLabel}</Text>
            <ArrowRight size={20} color="#FFFFFF" />
          </LinearGradient>
        </TouchableOpacity>
      )}

      {/* Reset button */}
      {showReset && !isCorrect && onReset && (
        <TouchableOpacity
          style={styles.resetButton}
          onPress={onReset}
          activeOpacity={0.7}
        >
          <RotateCcw size={18} color={colors.textSecondary} />
          <Text style={styles.resetButtonText}>{resetLabel}</Text>
        </TouchableOpacity>
      )}

      {/* Placeholder when no actions available */}
      {!canCheck && !isCorrect && !showReset && (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>{placeholderText}</Text>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.md,
  },
  checkButtonContainer: {
    width: '100%',
  },
  checkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg + 2,
    borderRadius: borderRadius.full,
    gap: spacing.sm,
    ...shadows.vermilionGlow,
  },
  checkButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  resetButtonText: {
    fontSize: 15,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  placeholder: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 14,
    color: colors.textMuted,
  },
  successMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    backgroundColor: colors.jadeSubtle,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.sm,
  },
  successText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.jade,
  },
});
