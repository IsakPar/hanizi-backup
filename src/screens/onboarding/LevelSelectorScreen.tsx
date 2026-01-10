/**
 * Level Selector Screen
 * "What level do you think you are?"
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, ArrowLeft, ArrowRight } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp, SlideInRight } from 'react-native-reanimated';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';

const { width } = Dimensions.get('window');

interface LevelSelectorScreenProps {
  onSelectLevel: (level: number) => void;
  onBack: () => void;
}

const HSK_LEVELS = [
  { level: 1, words: 150, description: 'Basic greetings & numbers' },
  { level: 2, words: 300, description: 'Simple conversations' },
  { level: 3, words: 600, description: 'Daily life topics' },
  { level: 4, words: 1200, description: 'Complex discussions' },
  { level: 5, words: 2500, description: 'News & literature' },
  { level: 6, words: 5000, description: 'Near-native fluency' },
];

export function LevelSelectorScreen({ onSelectLevel, onBack }: LevelSelectorScreenProps) {
  const [selectedLevel, setSelectedLevel] = useState<number | null>(null);

  const handleContinue = () => {
    if (selectedLevel) {
      onSelectLevel(selectedLevel);
    }
  };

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

        {/* Header with back button */}
        <View style={styles.headerNav}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <ArrowLeft size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
          {/* Header */}
          <Animated.View entering={FadeInDown.delay(100).duration(600)} style={styles.header}>
            <Text style={styles.emoji}>📊</Text>
            <Text style={styles.title}>What level do you{'\n'}think you are?</Text>
            <Text style={styles.subtitle}>
              Select the highest level you're comfortable with
            </Text>
          </Animated.View>

          {/* Level options */}
          <View style={styles.levels}>
            {HSK_LEVELS.map(({ level, words, description }, index) => {
              const isSelected = selectedLevel === level;
              return (
                <Animated.View
                  key={level}
                  entering={SlideInRight.delay(150 + index * 50).duration(400)}
                >
                  <TouchableOpacity
                    style={[styles.levelCard, isSelected && styles.levelCardSelected]}
                    onPress={() => setSelectedLevel(level)}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.levelBadge, isSelected && styles.levelBadgeSelected]}>
                      <Text style={[styles.levelNumber, isSelected && styles.levelNumberSelected]}>
                        HSK {level}
                      </Text>
                    </View>
                    <View style={styles.levelInfo}>
                      <Text style={styles.levelWords}>{words}+ words</Text>
                      <Text style={styles.levelDesc}>{description}</Text>
                    </View>
                    {isSelected && (
                      <View style={styles.checkmark}>
                        <Check size={20} color={colors.surface} />
                      </View>
                    )}
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </View>

          {/* Info */}
          <Animated.Text entering={FadeInDown.delay(500).duration(600)} style={styles.info}>
            You'll take a quick test to confirm your level.{'\n'}
            ~20-30 minutes • 80% to pass
          </Animated.Text>
        </ScrollView>

        {/* Continue button */}
        <Animated.View entering={FadeInUp.delay(600).duration(600)} style={styles.footer}>
          <TouchableOpacity
            style={styles.continueButton}
            onPress={handleContinue}
            disabled={!selectedLevel}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={selectedLevel ? [colors.vermilion, colors.vermilionDark] : [colors.textMuted, colors.textMuted]}
              style={styles.continueGradient}
            >
              <Text style={styles.continueText}>
                {selectedLevel ? `Take HSK ${selectedLevel} Test` : 'Select a level'}
              </Text>
              {selectedLevel && <ArrowRight size={20} color="#FFF" />}
            </LinearGradient>
          </TouchableOpacity>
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
    width: width * 0.6,
    height: width * 0.6,
    backgroundColor: colors.gold,
    top: -width * 0.15,
    right: -width * 0.2,
  },
  decorCircle2: {
    width: width * 0.5,
    height: width * 0.5,
    backgroundColor: colors.vermilion,
    bottom: width * 0.3,
    left: -width * 0.25,
  },
  headerNav: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  emoji: {
    fontSize: 48,
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h1,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.secondary,
    textAlign: 'center',
    color: colors.textSecondary,
  },
  levels: {
    gap: spacing.md,
  },
  levelCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 2,
    borderColor: colors.border,
    ...shadows.sm,
  },
  levelCardSelected: {
    borderColor: colors.vermilion,
    backgroundColor: colors.vermilionSubtle,
  },
  levelBadge: {
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    marginRight: spacing.lg,
  },
  levelBadgeSelected: {
    backgroundColor: colors.vermilion,
  },
  levelNumber: {
    ...typography.h4,
    color: colors.textSecondary,
  },
  levelNumberSelected: {
    color: colors.surface,
  },
  levelInfo: {
    flex: 1,
  },
  levelWords: {
    ...typography.bodyMedium,
    marginBottom: 2,
  },
  levelDesc: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  checkmark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.vermilion,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    ...typography.caption,
    textAlign: 'center',
    color: colors.textTertiary,
    marginTop: spacing.xl,
    lineHeight: 20,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
  continueButton: {
    width: '100%',
  },
  continueGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.full,
    gap: spacing.sm,
  },
  continueText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '600',
  },
});
