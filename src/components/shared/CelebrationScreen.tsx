/**
 * CelebrationScreen - Session completion
 *
 * Premium design with seal stamps and elegant stats.
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RotateCcw, ArrowRight, Clock, Target, Zap } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SealBadge } from '../SealBadge';
import { getPerformanceIcon } from './PerformanceIcons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';

interface CelebrationScreenProps {
  wordsCompleted: number;
  correctCount: number;
  accuracy: number;
  durationSeconds: number;
  onContinue: () => void;
  onRetry: () => void;
}

export function CelebrationScreen({
  wordsCompleted,
  correctCount,
  accuracy,
  durationSeconds,
  onContinue,
  onRetry,
}: CelebrationScreenProps) {
  // Format duration
  const minutes = Math.floor(durationSeconds / 60);
  const seconds = durationSeconds % 60;
  const durationText = minutes > 0
    ? `${minutes}m ${seconds}s`
    : `${seconds}s`;

  // Get performance icon based on accuracy
  const { Icon: PerformanceIcon, color: iconColor, message } = getPerformanceIcon(accuracy);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Hero section */}
        <View style={styles.heroSection}>
          <View style={[styles.iconWrapper, { backgroundColor: iconColor + '15' }]}>
            <PerformanceIcon size={72} color={iconColor} />
          </View>

          <Text style={styles.title}>{message}</Text>
          <Text style={styles.subtitle}>Practice session complete</Text>
        </View>

        {/* Stats grid */}
        <View style={styles.statsCard}>
          <LinearGradient
            colors={['#FFFFFF', '#FAFAF9']}
            style={styles.statsGradient}
          >
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <View style={[styles.statIcon, { backgroundColor: colors.vermilion + '10' }]}>
                  <Target size={20} color={colors.vermilion} />
                </View>
                <Text style={styles.statValue}>{accuracy}%</Text>
                <Text style={styles.statLabel}>Accuracy</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statItem}>
                <View style={[styles.statIcon, { backgroundColor: colors.jade + '10' }]}>
                  <Zap size={20} color={colors.jade} />
                </View>
                <Text style={styles.statValue}>{correctCount}/{wordsCompleted}</Text>
                <Text style={styles.statLabel}>Correct</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statItem}>
                <View style={[styles.statIcon, { backgroundColor: colors.gold + '10' }]}>
                  <Clock size={20} color={colors.gold} />
                </View>
                <Text style={styles.statValue}>{durationText}</Text>
                <Text style={styles.statLabel}>Time</Text>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* XP earned (mock) */}
        <View style={styles.xpContainer}>
          <SealBadge
            label={`+${Math.round(wordsCompleted * accuracy / 10)} XP`}
            variant="gold"
            size="lg"
          />
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={onRetry}
          activeOpacity={0.7}
        >
          <RotateCcw size={20} color={colors.textSecondary} />
          <Text style={styles.retryText}>Practice Again</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.continueButton}
          onPress={onContinue}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={[colors.vermilion, colors.vermilionLight]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.continueGradient}
          >
            <Text style={styles.continueText}>Continue</Text>
            <ArrowRight size={20} color="#FFFFFF" />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  iconWrapper: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.h1,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.secondary,
  },
  statsCard: {
    width: '100%',
    borderRadius: borderRadius.xxl,
    ...shadows.lg,
  },
  statsGradient: {
    borderRadius: borderRadius.xxl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  statLabel: {
    ...typography.caption,
  },
  statDivider: {
    width: 1,
    height: 60,
    backgroundColor: colors.border,
  },
  xpContainer: {
    marginTop: spacing.xl,
  },
  actions: {
    padding: spacing.xl,
    gap: spacing.md,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  retryText: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
  continueButton: {
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    ...shadows.vermilionGlow,
  },
  continueGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  continueText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
