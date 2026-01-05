/**
 * BlockFooter
 *
 * Bottom navigation for lesson blocks with Continue button.
 * Premium Chinese-inspired styling.
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, ChevronLeft } from 'lucide-react-native';
import { colors, spacing, borderRadius, shadows } from '../../theme';

interface BlockFooterProps {
  onNext: () => void;
  onBack?: () => void;
  nextLabel?: string;
  showBack?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'success' | 'warning';
}

export function BlockFooter({
  onNext,
  onBack,
  nextLabel = 'Continue',
  showBack = true,
  disabled = false,
  variant = 'primary',
}: BlockFooterProps) {
  const insets = useSafeAreaInsets();

  const gradientColors = {
    primary: [colors.vermilion, colors.vermilionLight] as const,
    success: [colors.jade, colors.jadeLight] as const,
    warning: [colors.gold, colors.goldLight] as const,
  };

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
      {/* Back button */}
      {showBack && onBack && (
        <TouchableOpacity
          style={styles.backButton}
          onPress={onBack}
          activeOpacity={0.7}
        >
          <ChevronLeft size={24} color={colors.textSecondary} />
        </TouchableOpacity>
      )}

      {/* Continue button */}
      <TouchableOpacity
        onPress={onNext}
        activeOpacity={0.9}
        disabled={disabled}
        style={[styles.nextButton, disabled && styles.nextButtonDisabled]}
      >
        <LinearGradient
          colors={disabled ? [colors.textMuted, colors.textMuted] : gradientColors[variant]}
          style={styles.nextButtonGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <Text style={styles.nextButtonText}>{nextLabel}</Text>
          <ArrowRight size={20} color="#FFFFFF" />
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    backgroundColor: 'rgba(250, 249, 247, 0.95)',
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  backButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  nextButton: {
    flex: 1,
  },
  nextButtonDisabled: {
    opacity: 0.6,
  },
  nextButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.full,
    gap: spacing.sm,
    ...shadows.vermilionGlow,
  },
  nextButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
});
