/**
 * Placement Results Screen
 * Shows test results and next steps
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { CheckCircle, XCircle, ArrowRight, RotateCcw } from 'lucide-react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  ZoomIn,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  useSharedValue,
} from 'react-native-reanimated';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import type { PlacementResult } from './PlacementTestScreen';

const { width } = Dimensions.get('window');

interface PlacementResultsScreenProps {
  result: PlacementResult;
  onContinue: (startLevel: number, bootstrapLevels: number[]) => void;
  onRetry: () => void;
  onTryLowerLevel: () => void;
}

// Celebration particle component
function CelebrationParticle({ delay, x, color }: { delay: number; x: number; color: string }) {
  return (
    <Animated.View
      entering={FadeIn.delay(delay).duration(200)}
      style={[
        styles.particle,
        {
          left: x,
          backgroundColor: color,
          transform: [{ rotate: `${Math.random() * 360}deg` }],
        },
      ]}
    >
      <Animated.View
        style={{
          width: 8,
          height: 8,
          backgroundColor: color,
          borderRadius: 4,
        }}
      />
    </Animated.View>
  );
}

export function PlacementResultsScreen({
  result,
  onContinue,
  onRetry,
  onTryLowerLevel,
}: PlacementResultsScreenProps) {
  const { level, score, passed, totalQuestions, correctAnswers } = result;

  const handleContinue = () => {
    if (passed) {
      // Bootstrap all levels below the passed level
      const bootstrapLevels = Array.from({ length: level - 1 }, (_, i) => i + 1);
      onContinue(level, bootstrapLevels);
    }
  };

  // Generate celebration particles for pass state
  const particles = passed
    ? Array.from({ length: 20 }, (_, i) => ({
        id: i,
        delay: 100 + Math.random() * 400,
        x: Math.random() * (width - 20),
        color: [colors.vermilion, colors.jade, colors.gold][Math.floor(Math.random() * 3)],
      }))
    : [];

  return (
    <LinearGradient colors={[colors.background, colors.backgroundDeep]} style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* Decorative Elements */}
        <View style={styles.decorContainer}>
          <Animated.View
            entering={FadeIn.delay(300).duration(1000)}
            style={[styles.decorCircle, styles.decorCircle1]}
          />
          <Animated.View
            entering={FadeIn.delay(500).duration(1000)}
            style={[styles.decorCircle, styles.decorCircle2]}
          />
        </View>

        {/* Celebration particles for pass */}
        {passed && (
          <View style={styles.particlesContainer}>
            {particles.map((particle) => (
              <CelebrationParticle
                key={particle.id}
                delay={particle.delay}
                x={particle.x}
                color={particle.color}
              />
            ))}
          </View>
        )}

        <View style={styles.content}>
          {/* Result icon with celebration animation */}
          <Animated.View
            entering={passed ? ZoomIn.delay(200).springify().damping(8) : FadeIn.delay(200)}
            style={[styles.iconContainer, passed ? styles.iconPass : styles.iconFail]}
          >
            {passed ? (
              <CheckCircle size={64} color={colors.jade} />
            ) : (
              <XCircle size={64} color={colors.vermilion} />
            )}
          </Animated.View>

          {/* Title */}
          <Animated.Text
            entering={FadeInDown.delay(300).duration(600)}
            style={styles.title}
          >
            {passed ? '🎉 Great job!' : 'Almost there!'}
          </Animated.Text>

          {/* Score */}
          <Animated.View
            entering={FadeInDown.delay(400).duration(600)}
            style={styles.scoreCard}
          >
            <Text style={styles.scoreLabel}>HSK {level} Test</Text>
            <Text style={[styles.scoreValue, passed ? styles.scorePass : styles.scoreFail]}>
              {score}%
            </Text>
            <Text style={styles.scoreDetail}>
              {correctAnswers} / {totalQuestions} correct
            </Text>
            <Text style={styles.passingNote}>
              {passed ? '✓ Passed (80% required)' : '✗ Need 80% to pass'}
            </Text>
          </Animated.View>

          {/* Result message */}
          <Animated.View entering={FadeInDown.delay(500).duration(600)}>
            {passed ? (
              <View style={styles.messageBox}>
                <Text style={styles.messageTitle}>You'll start at HSK {level}</Text>
                <Text style={styles.messageText}>
                  {level > 1
                    ? `HSK 1${level > 2 ? `-${level - 1}` : ''}: ${(level - 1) * 150}+ words marked as known`
                    : 'Starting fresh with the basics'}
                </Text>
                <Text style={styles.messageNote}>
                  (We'll verify these over time)
                </Text>
              </View>
            ) : (
              <View style={styles.messageBox}>
                <Text style={styles.messageText}>
                  Don't worry! You can try a lower level or start at HSK {level}.
                </Text>
              </View>
            )}
          </Animated.View>
        </View>

        {/* Actions */}
        <Animated.View entering={FadeInUp.delay(600).duration(600)} style={styles.actions}>
          {passed ? (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleContinue}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={[colors.vermilion, colors.vermilionDark]}
                style={styles.primaryGradient}
              >
                <Text style={styles.primaryButtonText}>Start Learning</Text>
                <ArrowRight size={20} color="#FFF" />
              </LinearGradient>
            </TouchableOpacity>
          ) : (
            <>
              {level > 1 && (
                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={onTryLowerLevel}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={[colors.vermilion, colors.vermilionDark]}
                    style={styles.primaryGradient}
                  >
                    <Text style={styles.primaryButtonText}>Try HSK {level - 1}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={onRetry}
                activeOpacity={0.8}
              >
                <RotateCcw size={18} color={colors.textSecondary} />
                <Text style={styles.secondaryButtonText}>Retry HSK {level}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.tertiaryButton}
                onPress={() => onContinue(level, [])}
                activeOpacity={0.8}
              >
                <Text style={styles.tertiaryButtonText}>
                  Start at HSK {level} anyway
                </Text>
              </TouchableOpacity>
            </>
          )}
        </Animated.View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  decorContainer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  decorCircle: {
    position: 'absolute',
    borderRadius: 999,
    opacity: 0.08,
  },
  decorCircle1: {
    width: width * 0.7,
    height: width * 0.7,
    backgroundColor: colors.jade,
    top: -width * 0.2,
    right: -width * 0.3,
  },
  decorCircle2: {
    width: width * 0.5,
    height: width * 0.5,
    backgroundColor: colors.gold,
    bottom: width * 0.2,
    left: -width * 0.2,
  },
  particlesContainer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  particle: {
    position: 'absolute',
    top: 80,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  iconPass: {
    backgroundColor: colors.jadeSubtle,
  },
  iconFail: {
    backgroundColor: colors.vermilionSubtle,
  },
  title: {
    ...typography.h1,
    marginBottom: spacing.xl,
  },
  scoreCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    width: '100%',
    marginBottom: spacing.xl,
    ...shadows.md,
  },
  scoreLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  scoreValue: {
    fontSize: 56,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  scorePass: {
    color: colors.jade,
  },
  scoreFail: {
    color: colors.vermilion,
  },
  scoreDetail: {
    ...typography.secondary,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  passingNote: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  messageBox: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    width: '100%',
  },
  messageTitle: {
    ...typography.h3,
    marginBottom: spacing.sm,
  },
  messageText: {
    ...typography.secondary,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  messageNote: {
    ...typography.caption,
    color: colors.textTertiary,
    marginTop: spacing.sm,
  },
  actions: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
    gap: spacing.md,
  },
  primaryButton: {
    width: '100%',
  },
  primaryGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.full,
    gap: spacing.sm,
  },
  primaryButtonText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: colors.surface,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryButtonText: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
  tertiaryButton: {
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  tertiaryButtonText: {
    ...typography.secondary,
    color: colors.textTertiary,
  },
});
