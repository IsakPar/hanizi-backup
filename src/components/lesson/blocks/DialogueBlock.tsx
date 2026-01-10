/**
 * DialogueBlock
 *
 * Multi-speaker conversation display.
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { MessageCircle, Volume2, ChevronRight } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, Easing } from 'react-native-reanimated';
import { BlockFooter } from '../BlockFooter';
import { useAudio } from '../../../services/audio';
import { DialogueBlockContent } from '../../../types/lesson';
import { colors, spacing, borderRadius, shadows, typography } from '../../../theme';
import { LessonSettingsState } from '../LessonSettings';

interface DialogueBlockProps {
  data: DialogueBlockContent;
  onNext: () => void;
  settings?: LessonSettingsState;
}

export function DialogueBlock({ data, onNext, settings }: DialogueBlockProps) {
  const showPinyin = settings?.showPinyin ?? true;
  const [showTranslations, setShowTranslations] = useState(true);
  const { playFromPath } = useAudio();

  const getSpeakerColor = (speaker: string) => {
    if (speaker === 'A' || speaker.toLowerCase().includes('a')) {
      return colors.vermilion;
    }
    return colors.jade;
  };

  const handlePlayExchangeAudio = (audioUrl: string) => {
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
            <MessageCircle size={24} color="#FFFFFF" />
          </View>
          <Text style={styles.title}>{data.title}</Text>
          <TouchableOpacity
            style={styles.toggleButton}
            onPress={() => setShowTranslations(!showTranslations)}
          >
            <Text style={styles.toggleText}>
              {showTranslations ? 'Hide' : 'Show'} translations
            </Text>
          </TouchableOpacity>
        </View>

        {/* Exchanges */}
        <View style={styles.exchangesContainer}>
          {data.exchanges.map((exchange, index) => {
            const speakerColor = getSpeakerColor(exchange.speaker);
            const isLeftSide = exchange.speaker === 'A' || index % 2 === 0;

            return (
              <Animated.View
                key={index}
                entering={FadeInDown.delay(index * 100).duration(300).easing(Easing.out(Easing.cubic))}
                style={[
                  styles.exchangeRow,
                  isLeftSide ? styles.exchangeLeft : styles.exchangeRight,
                ]}
              >
                {/* Speaker badge */}
                <View
                  style={[
                    styles.speakerBadge,
                    { backgroundColor: speakerColor },
                    isLeftSide ? styles.speakerLeft : styles.speakerRight,
                  ]}
                >
                  <Text style={styles.speakerText}>{exchange.speaker}</Text>
                </View>

                {/* Message bubble */}
                <View
                  style={[
                    styles.bubble,
                    isLeftSide ? styles.bubbleLeft : styles.bubbleRight,
                    { borderColor: speakerColor + '30' },
                  ]}
                >
                  <Text style={styles.hanziText}>{exchange.hanzi}</Text>
                  {showPinyin && exchange.pinyin && (
                    <Text style={[styles.pinyinText, { color: speakerColor }]}>
                      {exchange.pinyin}
                    </Text>
                  )}
                  {showTranslations && exchange.translation && (
                    <Text style={styles.translationText}>{exchange.translation}</Text>
                  )}

                  {exchange.audioUrl && (
                    <TouchableOpacity
                      style={styles.audioButton}
                      onPress={() => handlePlayExchangeAudio(exchange.audioUrl!)}
                    >
                      <Volume2 size={16} color={speakerColor} />
                    </TouchableOpacity>
                  )}
                </View>
              </Animated.View>
            );
          })}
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
    marginBottom: spacing.sm,
  },
  toggleButton: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  toggleText: {
    fontSize: 14,
    color: colors.textTertiary,
  },
  exchangesContainer: {
    gap: spacing.md,
  },
  exchangeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  exchangeLeft: {
    justifyContent: 'flex-start',
  },
  exchangeRight: {
    justifyContent: 'flex-end',
  },
  speakerBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  speakerLeft: {
    marginRight: spacing.sm,
  },
  speakerRight: {
    marginLeft: spacing.sm,
  },
  speakerText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bubble: {
    maxWidth: '75%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.md,
    borderWidth: 1,
    ...shadows.sm,
  },
  bubbleLeft: {
    borderTopLeftRadius: 4,
  },
  bubbleRight: {
    borderTopRightRadius: 4,
  },
  hanziText: {
    fontSize: 18,
    fontWeight: '500',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  pinyinText: {
    fontSize: 14,
    marginBottom: spacing.xs,
  },
  translationText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  audioButton: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    padding: 4,
  },
});
