/**
 * Onboarding Controls
 *
 * Bottom bar with:
 * - Back button (25% width, left)
 * - Continue button (75% width, right)
 * - Skip button (top right, separate)
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, ArrowLeft, X } from 'lucide-react-native';
import Animated, { FadeInUp, FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, borderRadius } from '../../theme';

interface OnboardingControlsProps {
  onBack: () => void;
  onContinue: () => void;
  onSkip: () => void;
  canGoBack: boolean;
  isLastStep: boolean;
  continueLabel?: string;
}

export function OnboardingControls({
  onBack,
  onContinue,
  onSkip,
  canGoBack,
  isLastStep,
  continueLabel,
}: OnboardingControlsProps) {
  const insets = useSafeAreaInsets();

  return (
    <>
      {/* Skip Button - Top Right */}
      <Animated.View
        entering={FadeIn.delay(200)}
        style={[styles.skipContainer, { top: insets.top + spacing.md }]}
      >
        <TouchableOpacity onPress={onSkip} style={styles.skipButton}>
          <Text style={styles.skipText}>Skip</Text>
          <X size={16} color={colors.textSecondary} />
        </TouchableOpacity>
      </Animated.View>

      {/* Bottom Controls */}
      <Animated.View
        entering={FadeInUp.delay(300)}
        style={[styles.bottomContainer, { paddingBottom: insets.bottom + spacing.md }]}
      >
        <View style={styles.buttonRow}>
          {/* Back Button - 25% */}
          <TouchableOpacity
            onPress={onBack}
            disabled={!canGoBack}
            style={[styles.backButton, !canGoBack && styles.backButtonDisabled]}
          >
            <ArrowLeft size={20} color={canGoBack ? colors.textPrimary : colors.textTertiary} />
          </TouchableOpacity>

          {/* Continue Button - 75% */}
          <TouchableOpacity onPress={onContinue} style={styles.continueButton}>
            <LinearGradient
              colors={[colors.vermilion, colors.vermilionDark]}
              style={styles.continueGradient}
            >
              <Text style={styles.continueText}>
                {continueLabel || (isLastStep ? "Got it!" : "Continue")}
              </Text>
              {!isLastStep && <ArrowRight size={18} color="#FFF" />}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  skipContainer: {
    position: 'absolute',
    right: spacing.lg,
    zIndex: 1002,
  },
  skipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.full,
  },
  skipText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    zIndex: 1002,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  backButton: {
    flex: 1,
    maxWidth: '25%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  backButtonDisabled: {
    opacity: 0.4,
  },
  continueButton: {
    flex: 3,
  },
  continueGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.lg,
    gap: spacing.sm,
  },
  continueText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
