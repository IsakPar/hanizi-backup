/**
 * VocabularyBlock
 *
 * Displays vocabulary item(s) with hanzi, pinyin, meaning, and audio.
 * Premium card design with Chinese aesthetic.
 */

import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Volume2, Sparkles } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlockFooter } from '../BlockFooter';
import { VocabularyBlockContent, VocabularyItem } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows, typography } from '../../../theme';

interface VocabularyBlockProps {
  data: VocabularyBlockContent;
  onNext: () => void;
}

function VocabCard({ item, index }: { item: VocabularyItem; index: number }) {
  const scale = useSharedValue(0.9);
  const opacity = useSharedValue(0);

  useEffect(() => {
    const delay = index * 150;
    scale.value = withDelay(delay, withSpring(1, { damping: 12 }));
    opacity.value = withDelay(delay, withSpring(1));
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const handlePlayAudio = () => {
    // Audio playback would go here
    console.log('[VocabularyBlock] Play audio:', item.hanzi);
  };

  const highlightColor = {
    weak: colors.gold,
    new: colors.vermilion,
    mastered: colors.jade,
  }[item.highlight || 'new'];

  return (
    <Animated.View style={[styles.cardContainer, animatedStyle]}>
      <LinearGradient
        colors={['#FFFFFF', '#FAFAF9']}
        style={styles.card}
      >
        {/* Highlight badge */}
        {item.highlight && (
          <View style={[styles.highlightBadge, { backgroundColor: highlightColor + '15' }]}>
            <Sparkles size={12} color={highlightColor} />
            <Text style={[styles.highlightText, { color: highlightColor }]}>
              {item.highlight === 'new' ? 'New' : item.highlight === 'weak' ? 'Review' : 'Mastered'}
            </Text>
          </View>
        )}

        {/* Hanzi */}
        <Text style={styles.hanzi}>{item.hanzi}</Text>

        {/* Pinyin */}
        <Text style={styles.pinyin}>{item.pinyin}</Text>

        {/* Divider */}
        <View style={styles.divider} />

        {/* Meaning */}
        <Text style={styles.meaning}>{item.meaning}</Text>

        {/* Audio button */}
        <TouchableOpacity
          style={styles.audioButton}
          onPress={handlePlayAudio}
          activeOpacity={0.7}
        >
          <Volume2 size={22} color={colors.vermilion} />
        </TouchableOpacity>
      </LinearGradient>
    </Animated.View>
  );
}

export function VocabularyBlock({ data, onNext }: VocabularyBlockProps) {
  const isSingleItem = data.items.length === 1;

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isSingleItem && styles.scrollContentCentered,
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header for multiple items */}
        {!isSingleItem && (
          <View style={styles.header}>
            <Text style={styles.headerTitle}>New Vocabulary</Text>
            <Text style={styles.headerSubtitle}>{data.items.length} words</Text>
          </View>
        )}

        {/* Vocab cards */}
        <View style={isSingleItem ? styles.singleCardWrapper : styles.cardsGrid}>
          {data.items.map((item, index) => (
            <VocabCard key={index} item={item} index={index} />
          ))}
        </View>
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
  scrollContentCentered: {
    flex: 1,
    justifyContent: 'center',
  },
  header: {
    marginBottom: spacing.xl,
  },
  headerTitle: {
    ...typography.h2,
    marginBottom: spacing.xs,
  },
  headerSubtitle: {
    ...typography.caption,
  },
  singleCardWrapper: {
    alignItems: 'center',
  },
  cardsGrid: {
    gap: spacing.lg,
  },
  cardContainer: {
    maxWidth: 340,
    width: '100%',
  },
  card: {
    borderRadius: borderRadius.xxl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.lg,
  },
  highlightBadge: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.full,
  },
  highlightText: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  hanzi: {
    fontSize: 72,
    fontWeight: '300',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    letterSpacing: 4,
  },
  pinyin: {
    fontSize: 22,
    color: colors.vermilion,
    fontWeight: '500',
    marginBottom: spacing.lg,
  },
  divider: {
    width: 60,
    height: 2,
    backgroundColor: colors.border,
    marginBottom: spacing.lg,
    borderRadius: 1,
  },
  meaning: {
    fontSize: 18,
    color: colors.textSecondary,
    textAlign: 'center',
    fontWeight: '500',
  },
  audioButton: {
    position: 'absolute',
    bottom: spacing.lg,
    right: spacing.lg,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.vermilionSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
