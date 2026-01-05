/**
 * TipBlock
 *
 * Tips and hints with icon and styled content.
 */

import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Lightbulb } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlockFooter } from '../BlockFooter';
import { TipBlockContent } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows, typography } from '../../../theme';

interface TipBlockProps {
  data: TipBlockContent;
  onNext: () => void;
  onBack?: () => void;
}

export function TipBlock({ data, onNext, onBack }: TipBlockProps) {
  // Simple markdown parsing (bold text and bullet points)
  const parseContent = (text: string) => {
    const lines = text.split('\n');
    return lines.map((line, lineIndex) => {
      // Check for bullet points
      if (line.trim().startsWith('•') || line.trim().startsWith('-')) {
        const content = line.trim().replace(/^[•-]\s*/, '');
        return (
          <View key={lineIndex} style={styles.bulletPoint}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.bulletText}>{parseBold(content)}</Text>
          </View>
        );
      }
      return (
        <Text key={lineIndex} style={styles.lineText}>
          {parseBold(line)}
          {lineIndex < lines.length - 1 ? '\n' : ''}
        </Text>
      );
    });
  };

  const parseBold = (text: string) => {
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
        {/* Tip card */}
        <LinearGradient
          colors={[colors.goldSubtle, '#FEF9E7']}
          style={styles.card}
        >
          {/* Icon */}
          <View style={styles.iconContainer}>
            <View style={styles.iconBadge}>
              <Text style={styles.iconEmoji}>{data.icon || '💡'}</Text>
            </View>
          </View>

          {/* Title */}
          <Text style={styles.title}>{data.title || 'Tip'}</Text>

          {/* Content */}
          <View style={styles.content}>
            {parseContent(data.content)}
          </View>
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
    justifyContent: 'center',
    flex: 1,
  },
  card: {
    borderRadius: borderRadius.xxl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.gold + '30',
    ...shadows.md,
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  iconBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  iconEmoji: {
    fontSize: 32,
  },
  title: {
    ...typography.h3,
    textAlign: 'center',
    color: colors.gold,
    marginBottom: spacing.lg,
  },
  content: {
    gap: spacing.xs,
  },
  lineText: {
    fontSize: 16,
    lineHeight: 26,
    color: colors.textPrimary,
  },
  bold: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  bulletPoint: {
    flexDirection: 'row',
    paddingLeft: spacing.sm,
    marginVertical: spacing.xs,
  },
  bullet: {
    fontSize: 16,
    color: colors.gold,
    marginRight: spacing.sm,
    fontWeight: '700',
  },
  bulletText: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.textPrimary,
    flex: 1,
  },
});
