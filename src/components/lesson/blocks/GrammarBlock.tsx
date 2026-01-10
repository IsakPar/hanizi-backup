/**
 * GrammarBlock
 *
 * Grammar rule explanation with examples.
 */

import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import Animated, { FadeInDown, Easing } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BookOpen, ArrowRight, Volume2 } from 'lucide-react-native';
import { GrammarBlockContent, BlockResult } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows, typography } from '../../../theme';
import { LessonSettingsState } from '../LessonSettings';

interface GrammarBlockProps {
  data: GrammarBlockContent;
  onNext: (result?: BlockResult) => void;
  onBack?: () => void;
  settings?: LessonSettingsState;
}

export function GrammarBlock({ data, onNext, onBack, settings }: GrammarBlockProps) {
  const showPinyin = settings?.showPinyin ?? true;
  const handleContinue = () => {
    onNext();
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.iconBadge}>
            <BookOpen size={24} color="#FFFFFF" />
          </View>
          <Text style={styles.title}>{data.title}</Text>
        </View>

        {/* Description */}
        <View style={styles.descriptionCard}>
          <Text style={styles.descriptionText}>{data.description}</Text>
        </View>

        {/* Examples */}
        {data.examples && data.examples.length > 0 && (
          <View style={styles.examplesSection}>
            <Text style={styles.sectionLabel}>Examples</Text>
            {data.examples.map((example, index) => (
              <Animated.View
                key={index}
                entering={FadeInDown.delay(index * 100).duration(300).easing(Easing.out(Easing.cubic))}
                style={styles.exampleCard}
              >
                <View style={styles.exampleNumber}>
                  <Text style={styles.exampleNumberText}>{index + 1}</Text>
                </View>
                <View style={styles.exampleContent}>
                  <Text style={styles.exampleSentence}>{example.sentence}</Text>
                  {showPinyin && example.pinyin && (
                    <Text style={styles.examplePinyin}>{example.pinyin}</Text>
                  )}
                  <Text style={styles.exampleTranslation}>{example.translation}</Text>
                </View>
              </Animated.View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        {onBack && (
          <TouchableOpacity style={styles.backButton} onPress={onBack}>
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.continueButton, onBack && { flex: 2 }]}
          onPress={handleContinue}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={[colors.jade, colors.jadeDark]}
            style={styles.continueGradient}
          >
            <Text style={styles.continueText}>Continue</Text>
            <ArrowRight size={20} color="#FFFFFF" />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.xl,
    paddingBottom: 120,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    marginTop: spacing.lg,
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.jade,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    ...shadows.jadeGlow,
  },
  title: {
    ...typography.h2,
    textAlign: 'center',
  },
  descriptionCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.md,
  },
  descriptionText: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.textSecondary,
  },
  examplesSection: {
    gap: spacing.md,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  exampleCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
    ...shadows.sm,
  },
  exampleNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.jadeSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exampleNumberText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.jade,
  },
  exampleContent: {
    flex: 1,
  },
  exampleSentence: {
    fontSize: 20,
    fontWeight: '500',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  examplePinyin: {
    fontSize: 14,
    color: colors.vermilion,
    marginBottom: 4,
  },
  exampleTranslation: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.xl,
    paddingBottom: spacing.xxl,
    flexDirection: 'row',
    gap: spacing.md,
  },
  backButton: {
    flex: 1,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceTertiary,
  },
  backButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  continueButton: {
    flex: 1,
  },
  continueGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.full,
    gap: spacing.sm,
    ...shadows.md,
  },
  continueText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
});
