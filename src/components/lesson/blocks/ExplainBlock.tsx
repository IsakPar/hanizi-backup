/**
 * ExplainBlock
 *
 * Educational explanation with markdown-like content.
 */

import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { BookOpen } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlockFooter } from '../BlockFooter';
import { ExplainBlockContent } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows, typography } from '../../../theme';

interface ExplainBlockProps {
  data: ExplainBlockContent;
  onNext: () => void;
  onBack?: () => void;
}

export function ExplainBlock({ data, onNext, onBack }: ExplainBlockProps) {
  // Simple markdown parsing (bold text)
  const parseContent = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <Text key={index} style={styles.bold}>
            {part.slice(2, -2)}
          </Text>
        );
      }
      return part;
    });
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
            <BookOpen size={24} color={colors.vermilion} />
          </View>
          <Text style={styles.title}>{data.title}</Text>
        </View>

        {/* Content card */}
        <LinearGradient
          colors={['#FFFFFF', '#FAFAF9']}
          style={styles.card}
        >
          <Text style={styles.description}>
            {parseContent(data.description)}
          </Text>

          {/* Examples */}
          {data.examples && data.examples.length > 0 && (
            <View style={styles.examplesSection}>
              <View style={styles.divider} />
              <Text style={styles.examplesLabel}>Examples</Text>
              {data.examples.map((example, index) => (
                <View key={index} style={styles.exampleItem}>
                  <Text style={styles.exampleHanzi}>{example.hanzi}</Text>
                  {example.pinyin && (
                    <Text style={styles.examplePinyin}>{example.pinyin}</Text>
                  )}
                  {example.translation && (
                    <Text style={styles.exampleTranslation}>{example.translation}</Text>
                  )}
                </View>
              ))}
            </View>
          )}
        </LinearGradient>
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
    backgroundColor: colors.vermilionSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h2,
    textAlign: 'center',
  },
  card: {
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.md,
  },
  description: {
    fontSize: 16,
    lineHeight: 26,
    color: colors.textPrimary,
  },
  bold: {
    fontWeight: '700',
    color: colors.vermilion,
  },
  examplesSection: {
    marginTop: spacing.lg,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginBottom: spacing.lg,
  },
  examplesLabel: {
    ...typography.captionSmall,
    marginBottom: spacing.md,
  },
  exampleItem: {
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.sm,
  },
  exampleHanzi: {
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
});
