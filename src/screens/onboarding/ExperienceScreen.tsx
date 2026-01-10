/**
 * Experience Screen
 * "Have you studied Chinese before?"
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Sparkles, GraduationCap, ArrowLeft } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';

const { width } = Dimensions.get('window');
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';

interface ExperienceScreenProps {
  onNewLearner: () => void;
  onExperienced: () => void;
  onBack: () => void;
}

export function ExperienceScreen({ onNewLearner, onExperienced, onBack }: ExperienceScreenProps) {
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

        {/* Back button */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <ArrowLeft size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {/* Header */}
          <Animated.View entering={FadeInDown.delay(100).duration(600)} style={styles.headerContent}>
            <Text style={styles.emoji}>🎯</Text>
            <Text style={styles.title}>Have you studied{'\n'}Chinese before?</Text>
            <Text style={styles.subtitle}>
              We'll personalize your learning path
            </Text>
          </Animated.View>

          {/* Options */}
          <View style={styles.options}>
            {/* New learner */}
            <Animated.View entering={FadeInUp.delay(200).duration(600)}>
              <TouchableOpacity style={styles.option} onPress={onNewLearner} activeOpacity={0.8}>
                <LinearGradient
                  colors={[colors.jadeSubtle, colors.surface]}
                  style={styles.optionGradient}
                >
                  <View style={styles.optionIcon}>
                    <Sparkles size={28} color={colors.jade} />
                  </View>
                  <View style={styles.optionText}>
                    <Text style={styles.optionTitle}>I'm completely new</Text>
                    <Text style={styles.optionSubtitle}>Start from the beginning</Text>
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>

            {/* Experienced */}
            <Animated.View entering={FadeInUp.delay(300).duration(600)}>
              <TouchableOpacity style={styles.option} onPress={onExperienced} activeOpacity={0.8}>
                <LinearGradient
                  colors={[colors.vermilionSubtle, colors.surface]}
                  style={styles.optionGradient}
                >
                  <View style={[styles.optionIcon, { backgroundColor: colors.vermilionSubtle }]}>
                    <GraduationCap size={28} color={colors.vermilion} />
                  </View>
                  <View style={styles.optionText}>
                    <Text style={styles.optionTitle}>I've studied before</Text>
                    <Text style={styles.optionSubtitle}>Take a placement test</Text>
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          </View>

          {/* Note */}
          <Animated.Text entering={FadeInDown.delay(400).duration(600)} style={styles.note}>
            Don't worry, you can always adjust later
          </Animated.Text>
        </View>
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
    right: -width * 0.2,
  },
  decorCircle2: {
    width: width * 0.5,
    height: width * 0.5,
    backgroundColor: colors.vermilion,
    bottom: width * 0.1,
    left: -width * 0.2,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    justifyContent: 'center',
  },
  headerContent: {
    alignItems: 'center',
    marginBottom: spacing.xxxl,
  },
  emoji: {
    fontSize: 64,
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.h1,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  subtitle: {
    ...typography.secondary,
    textAlign: 'center',
    color: colors.textSecondary,
  },
  options: {
    gap: spacing.lg,
  },
  option: {
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    ...shadows.md,
  },
  optionGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.lg,
  },
  optionIcon: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.jadeSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: {
    flex: 1,
  },
  optionTitle: {
    ...typography.h3,
    marginBottom: 4,
  },
  optionSubtitle: {
    ...typography.secondary,
    color: colors.textSecondary,
  },
  note: {
    ...typography.caption,
    textAlign: 'center',
    color: colors.textTertiary,
    marginTop: spacing.xxxl,
  },
});
