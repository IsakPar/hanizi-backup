/**
 * SummaryBlock
 *
 * End-of-lesson celebration and summary.
 */

import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Trophy, Star, Zap } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { BlockFooter } from '../BlockFooter';
import { SummaryBlockContent } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows, typography } from '../../../theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface SummaryBlockProps {
  data: SummaryBlockContent;
  onNext: () => void;
}

export function SummaryBlock({ data, onNext }: SummaryBlockProps) {
  const trophyScale = useSharedValue(0);
  const xpScale = useSharedValue(0);
  const confettiOpacity = useSharedValue(0);

  useEffect(() => {
    // Trigger celebration haptic
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    // Animate elements
    trophyScale.value = withDelay(200, withSpring(1, { damping: 10 }));
    xpScale.value = withDelay(500, withSpring(1, { damping: 12 }));
    confettiOpacity.value = withDelay(100, withTiming(1, { duration: 400 }));
  }, []);

  const trophyStyle = useAnimatedStyle(() => ({
    transform: [{ scale: trophyScale.value }],
  }));

  const xpStyle = useAnimatedStyle(() => ({
    transform: [{ scale: xpScale.value }],
    opacity: xpScale.value,
  }));

  const confettiStyle = useAnimatedStyle(() => ({
    opacity: confettiOpacity.value,
  }));

  return (
    <View style={styles.container}>
      {/* Background */}
      <LinearGradient
        colors={[colors.jade, colors.jadeLight, '#34D399']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {/* Decorative circles */}
      <View style={[styles.circle, styles.circle1]} />
      <View style={[styles.circle, styles.circle2]} />

      {/* Confetti elements */}
      <Animated.View style={[styles.confettiContainer, confettiStyle]}>
        <View style={[styles.confetti, styles.confetti1]} />
        <View style={[styles.confetti, styles.confetti2]} />
        <View style={[styles.confetti, styles.confetti3]} />
        <View style={[styles.confetti, styles.confetti4]} />
      </Animated.View>

      {/* Content */}
      <View style={styles.content}>
        {/* Trophy */}
        <Animated.View style={[styles.trophyContainer, trophyStyle]}>
          <View style={styles.trophyBadge}>
            <Trophy size={48} color={colors.gold} />
          </View>
        </Animated.View>

        {/* Title */}
        <Text style={styles.title}>Lesson Complete!</Text>
        <Text style={styles.subtitle}>Great work on this lesson</Text>

        {/* XP Card */}
        <Animated.View style={[styles.xpCard, xpStyle]}>
          <View style={styles.xpContent}>
            <Zap size={24} color={colors.gold} />
            <Text style={styles.xpValue}>+{data.xpEarned}</Text>
            <Text style={styles.xpLabel}>XP Earned</Text>
          </View>
        </Animated.View>

        {/* Repaired words */}
        {data.repairedWords.length > 0 && (
          <View style={styles.repairedSection}>
            <Text style={styles.repairedLabel}>Words Practiced</Text>
            <View style={styles.repairedWords}>
              {data.repairedWords.slice(0, 4).map((word, index) => (
                <View key={index} style={styles.repairedWord}>
                  <Text style={styles.repairedHanzi}>{word.hanzi}</Text>
                  <Text style={styles.repairedPinyin}>{word.pinyin}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>

      <BlockFooter
        onNext={onNext}
        nextLabel="Finish"
        variant="success"
        showBack={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginTop: -60,
    paddingTop: 60,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    marginBottom: 100,
  },
  trophyContainer: {
    marginBottom: spacing.xl,
  },
  trophyBadge: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
    ...shadows.lg,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: spacing.sm,
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  subtitle: {
    fontSize: 17,
    color: 'rgba(255,255,255,0.85)',
    marginBottom: spacing.xxl,
  },
  xpCard: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    width: '80%',
    ...shadows.lg,
  },
  xpContent: {
    alignItems: 'center',
  },
  xpValue: {
    fontSize: 42,
    fontWeight: '800',
    color: colors.gold,
    marginTop: spacing.sm,
  },
  xpLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  repairedSection: {
    marginTop: spacing.xl,
    alignItems: 'center',
  },
  repairedLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.7)',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.md,
  },
  repairedWords: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  repairedWord: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
  },
  repairedHanzi: {
    fontSize: 18,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  repairedPinyin: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  // Decorative
  circle: {
    position: 'absolute',
    borderRadius: 9999,
  },
  circle1: {
    top: -80,
    right: -80,
    width: 250,
    height: 250,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  circle2: {
    bottom: 100,
    left: -60,
    width: 180,
    height: 180,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  confettiContainer: {
    ...StyleSheet.absoluteFillObject,
    pointerEvents: 'none',
  },
  confetti: {
    position: 'absolute',
    borderRadius: 4,
  },
  confetti1: {
    width: 12,
    height: 12,
    backgroundColor: colors.gold,
    top: '15%',
    left: '20%',
    transform: [{ rotate: '45deg' }],
  },
  confetti2: {
    width: 8,
    height: 8,
    backgroundColor: '#FFFFFF',
    top: '20%',
    right: '25%',
    transform: [{ rotate: '30deg' }],
  },
  confetti3: {
    width: 10,
    height: 10,
    backgroundColor: colors.vermilion,
    top: '25%',
    left: '70%',
    transform: [{ rotate: '-15deg' }],
  },
  confetti4: {
    width: 8,
    height: 8,
    backgroundColor: '#FFFFFF',
    top: '18%',
    right: '15%',
    borderRadius: 4,
  },
});
