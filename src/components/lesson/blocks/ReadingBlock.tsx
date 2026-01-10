/**
 * ReadingBlock
 *
 * Reading passage with optional per-sentence audio.
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { BookOpen, Volume2, Eye, EyeOff } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlockFooter } from '../BlockFooter';
import { useAudio } from '../../../services/audio';
import { ReadingBlockContent } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows, typography } from '../../../theme';
import { LessonSettingsState } from '../LessonSettings';

interface ReadingBlockProps {
  data: ReadingBlockContent;
  onNext: () => void;
  settings?: LessonSettingsState;
}

export function ReadingBlock({ data, onNext, settings }: ReadingBlockProps) {
  const [showPinyin, setShowPinyin] = useState(settings?.showPinyin ?? true);
  const [showTranslation, setShowTranslation] = useState(false);
  const [activeParagraph, setActiveParagraph] = useState<number | null>(null);
  const { playFromPath } = useAudio();

  const handlePlayParagraph = (index: number) => {
    setActiveParagraph(index);
    const segment = data.segmentedContent?.[index];
    if (segment?.audioUrl) {
      playFromPath(segment.audioUrl);
    }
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
          <Text style={styles.title}>{data.title || 'Reading'}</Text>

          {/* Toggle buttons */}
          <View style={styles.toggleRow}>
            <TouchableOpacity
              style={[styles.toggleButton, showPinyin && styles.toggleButtonActive]}
              onPress={() => setShowPinyin(!showPinyin)}
            >
              <Text style={[styles.toggleText, showPinyin && styles.toggleTextActive]}>
                Pinyin
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleButton, showTranslation && styles.toggleButtonActive]}
              onPress={() => setShowTranslation(!showTranslation)}
            >
              <Text style={[styles.toggleText, showTranslation && styles.toggleTextActive]}>
                Translation
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Content */}
        <LinearGradient
          colors={['#FFFFFF', '#FAFAF9']}
          style={styles.contentCard}
        >
          {data.segmentedContent ? (
            // Segmented content with per-paragraph interaction
            data.segmentedContent.map((segment, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.paragraph,
                  activeParagraph === index && styles.paragraphActive,
                ]}
                onPress={() => handlePlayParagraph(index)}
                activeOpacity={0.7}
              >
                <View style={styles.paragraphContent}>
                  <Text style={styles.hanziText}>{segment.hanzi}</Text>
                  {showPinyin && segment.pinyin && (
                    <Text style={styles.pinyinText}>{segment.pinyin}</Text>
                  )}
                  {showTranslation && segment.translation && (
                    <Text style={styles.translationText}>{segment.translation}</Text>
                  )}
                </View>
                {segment.audioUrl && (
                  <View style={styles.paragraphAudio}>
                    <Volume2
                      size={18}
                      color={activeParagraph === index ? colors.vermilion : colors.textTertiary}
                    />
                  </View>
                )}
              </TouchableOpacity>
            ))
          ) : (
            // Plain text content
            <Text style={styles.plainContent}>{data.content}</Text>
          )}
        </LinearGradient>
      </ScrollView>

      <BlockFooter onNext={onNext} showBack={false} />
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
    backgroundColor: colors.jade,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    ...shadows.jadeGlow,
  },
  title: {
    ...typography.h2,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  toggleButton: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceTertiary,
  },
  toggleButtonActive: {
    backgroundColor: colors.vermilionSubtle,
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textTertiary,
  },
  toggleTextActive: {
    color: colors.vermilion,
  },
  contentCard: {
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.md,
  },
  paragraph: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.sm,
  },
  paragraphActive: {
    backgroundColor: colors.vermilionSubtle,
  },
  paragraphContent: {
    flex: 1,
  },
  hanziText: {
    fontSize: 20,
    lineHeight: 32,
    color: colors.textPrimary,
    fontWeight: '400',
  },
  pinyinText: {
    fontSize: 14,
    color: colors.vermilion,
    marginTop: 4,
    lineHeight: 20,
  },
  translationText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  paragraphAudio: {
    marginLeft: spacing.sm,
    marginTop: spacing.xs,
  },
  plainContent: {
    fontSize: 18,
    lineHeight: 30,
    color: colors.textPrimary,
  },
});
