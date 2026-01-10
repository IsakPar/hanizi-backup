/**
 * PatternBlock
 *
 * Grammar pattern with template and examples.
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Volume2, Layers } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlockFooter } from '../BlockFooter';
import { useAudio } from '../../../services/audio';
import { PatternBlockContent } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows, typography } from '../../../theme';
import { LessonSettingsState } from '../LessonSettings';

interface PatternBlockProps {
  data: PatternBlockContent;
  onNext: () => void;
  onBack?: () => void;
  settings?: LessonSettingsState;
}

export function PatternBlock({ data, onNext, onBack, settings }: PatternBlockProps) {
  const showPinyin = settings?.showPinyin ?? true;
  const { content } = data;
  const [activeExample, setActiveExample] = useState(0);
  const { playFromPath } = useAudio();

  const handlePlayExampleAudio = (audioUrl: string) => {
    playFromPath(audioUrl);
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
            <Layers size={24} color="#FFFFFF" />
          </View>
          <Text style={styles.title}>{content.title}</Text>
        </View>

        {/* Pattern template */}
        <LinearGradient
          colors={[colors.vermilion, colors.vermilionLight]}
          style={styles.templateCard}
        >
          <Text style={styles.templateLabel}>Pattern</Text>
          <Text style={styles.templateText}>{content.template}</Text>
        </LinearGradient>

        {/* Examples */}
        <View style={styles.examplesSection}>
          <Text style={styles.examplesLabel}>Examples</Text>

          {/* Active example card */}
          {content.examples[activeExample] && (
            <LinearGradient
              colors={['#FFFFFF', '#FAFAF9']}
              style={styles.exampleCard}
            >
              <Text style={styles.exampleHanzi}>
                {content.examples[activeExample].hanzi}
              </Text>
              {showPinyin && content.examples[activeExample].pinyin && (
                <Text style={styles.examplePinyin}>
                  {content.examples[activeExample].pinyin}
                </Text>
              )}
              <View style={styles.exampleDivider} />
              <Text style={styles.exampleTranslation}>
                {content.examples[activeExample].translation}
              </Text>

              {content.examples[activeExample].audioUrl && (
                <TouchableOpacity
                  style={styles.audioButton}
                  onPress={() => handlePlayExampleAudio(content.examples[activeExample].audioUrl!)}
                >
                  <Volume2 size={20} color={colors.vermilion} />
                </TouchableOpacity>
              )}
            </LinearGradient>
          )}

          {/* Example tabs - below card */}
          {content.examples.length > 1 && (
            <View style={styles.exampleTabsContainer}>
              <View style={styles.exampleTabs}>
                {content.examples.map((_, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.exampleTab,
                      activeExample === index && styles.exampleTabActive,
                    ]}
                    onPress={() => setActiveExample(index)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.exampleTabText,
                        activeExample === index && styles.exampleTabTextActive,
                      ]}
                    >
                      {index + 1}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.exampleCounter}>
                Example {activeExample + 1} of {content.examples.length}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <BlockFooter onNext={onNext} onBack={onBack} showBack={!!onBack} />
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
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.vermilion,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    ...shadows.vermilionGlow,
  },
  title: {
    ...typography.h2,
    textAlign: 'center',
  },
  templateCard: {
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    marginBottom: spacing.xl,
    ...shadows.vermilionGlow,
  },
  templateLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.7)',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  templateText: {
    fontSize: 22,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  examplesSection: {
    marginTop: spacing.md,
  },
  examplesLabel: {
    ...typography.captionSmall,
    marginBottom: spacing.md,
  },
  exampleTabsContainer: {
    alignItems: 'center',
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  exampleTabs: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.sm,
    borderRadius: borderRadius.full,
  },
  exampleTab: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  exampleTabActive: {
    backgroundColor: colors.vermilion,
    borderColor: colors.vermilion,
  },
  exampleTabText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  exampleTabTextActive: {
    color: '#FFFFFF',
  },
  exampleCounter: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  exampleCard: {
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.md,
  },
  exampleHanzi: {
    fontSize: 32,
    fontWeight: '400',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    letterSpacing: 2,
  },
  examplePinyin: {
    fontSize: 17,
    color: colors.vermilion,
    marginBottom: spacing.lg,
  },
  exampleDivider: {
    width: 40,
    height: 2,
    backgroundColor: colors.border,
    marginBottom: spacing.lg,
    borderRadius: 1,
  },
  exampleTranslation: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  audioButton: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.vermilionSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
