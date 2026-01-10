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
  variant?: 'primary' | 'success' | 'warning' | 'light';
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
    light: ['#FFFFFF', '#F5F5F4'] as const,
  };

  const isLightVariant = variant === 'light';

  return (
    <View style={[
      styles.container,
      { paddingBottom: Math.max(insets.bottom, spacing.lg) },
      isLightVariant && styles.containerTransparent,
    ]}>
      {/* Back button */}
      {showBack && onBack && (
        <TouchableOpacity
          style={[styles.backButton, isLightVariant && styles.backButtonLight]}
          onPress={onBack}
          activeOpacity={0.7}
        >
          <ChevronLeft size={24} color={isLightVariant ? 'rgba(255,255,255,0.8)' : colors.textSecondary} />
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
          style={[styles.nextButtonGradient, isLightVariant && styles.nextButtonGradientLight]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <Text style={[styles.nextButtonText, isLightVariant && styles.nextButtonTextDark]}>
            {nextLabel}
          </Text>
          <ArrowRight size={20} color={isLightVariant ? colors.textPrimary : '#FFFFFF'} />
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
  containerTransparent: {
    backgroundColor: 'transparent',
    borderTopWidth: 0,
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
  backButtonLight: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderColor: 'rgba(255,255,255,0.2)',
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
  nextButtonGradientLight: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  nextButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
  nextButtonTextDark: {
    color: colors.textPrimary,
  },
});
