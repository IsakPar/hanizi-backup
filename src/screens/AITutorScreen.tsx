/**
 * AITutorScreen - Premium Redesign
 *
 * AI-powered personalized lessons with elegant scholar aesthetic.
 * Clean, contemplative design befitting a wise tutor.
 */

import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Sparkles, RefreshCw, ArrowRight, Clock, BookMarked } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { InkCard } from '../components/InkCard';
import { SealBadge, SealStamp } from '../components/SealBadge';
import { BrushDivider } from '../components/BrushStroke';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

const WEAK_WORDS = [
  { hanzi: '', pinyin: 'shu' },
  { hanzi: '', pinyin: 'du' },
  { hanzi: '', pinyin: 'xue' },
  { hanzi: '', pinyin: 'xi' },
  { hanzi: '', pinyin: 'zhong' },
];

const HISTORY_LESSONS = [
  { id: '1', title: 'At the Library', focusWords: ['', '', ''], completed: true, date: 'Yesterday' },
  { id: '2', title: 'Morning Routine', focusWords: ['', '', ''], completed: true, date: '2 days ago' },
  { id: '3', title: 'Weekend Plans', focusWords: ['', '', ''], completed: false, date: '3 days ago' },
];

export default function AITutorScreen() {
  const [isGenerating, setIsGenerating] = useState(false);

  return (
    <ScreenWrapper>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>AI Tutor</Text>
            <Text style={styles.subtitle}>Personalized lessons</Text>
          </View>
          <SealStamp size={48} variant="vermilion">
            <Text style={styles.tutorIcon}></Text>
          </SealStamp>
        </View>

        {/* Hero Suggestion Card */}
        <View style={styles.heroCard}>
          <LinearGradient
            colors={['#FFFFFF', '#FFFBFB']}
            style={styles.heroGradient}
          >
            {/* Decorative corner */}
            <View style={styles.heroCorner} />

            <View style={styles.heroHeader}>
              <View style={styles.heroIconContainer}>
                <Sparkles size={20} color={colors.vermilion} />
              </View>
              <View style={styles.heroHeaderText}>
                <Text style={styles.heroTitle}>Suggested Focus</Text>
                <Text style={styles.heroSubtitle}>Based on your weak spots</Text>
              </View>
              <TouchableOpacity style={styles.refreshBtn}>
                <RefreshCw size={18} color={colors.textTertiary} />
              </TouchableOpacity>
            </View>

            {/* Weak Words Display */}
            <View style={styles.weakWordsContainer}>
              {WEAK_WORDS.map((word, index) => (
                <View key={index} style={styles.weakWordChip}>
                  <Text style={styles.weakWordHanzi}>{word.hanzi}</Text>
                  <Text style={styles.weakWordPinyin}>{word.pinyin}</Text>
                </View>
              ))}
            </View>

            {/* Generate Button */}
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.generateBtn}
              onPress={() => setIsGenerating(true)}
            >
              <LinearGradient
                colors={[colors.vermilion, colors.vermilionLight]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.generateGradient}
              >
                <Text style={styles.generateText}>Generate Lesson</Text>
                <ArrowRight size={20} color="#FFFFFF" />
              </LinearGradient>
            </TouchableOpacity>

            <Text style={styles.lessonContext}>
              You're on Lesson 12 - this lesson will use grammar you know
            </Text>
          </LinearGradient>
        </View>

        <BrushDivider variant="light" style={styles.divider} />

        {/* History Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Previous Lessons</Text>
          <SealBadge label="3 Total" variant="subtle" size="sm" />
        </View>

        <View style={styles.historyContainer}>
          {HISTORY_LESSONS.map((lesson) => (
            <InkCard
              key={lesson.id}
              onPress={() => {}}
              padding="lg"
              variant={lesson.completed ? 'default' : 'vermilion'}
            >
              <View style={styles.historyHeader}>
                <View style={styles.historyIcon}>
                  <BookMarked size={18} color={lesson.completed ? colors.jade : colors.vermilion} />
                </View>
                <View style={styles.historyInfo}>
                  <Text style={styles.historyTitle}>{lesson.title}</Text>
                  <View style={styles.historyMeta}>
                    <Clock size={12} color={colors.textTertiary} />
                    <Text style={styles.historyDate}>{lesson.date}</Text>
                  </View>
                </View>
                {lesson.completed ? (
                  <SealBadge label="Done" variant="jade" size="sm" />
                ) : (
                  <SealBadge label="Resume" variant="vermilion" size="sm" />
                )}
              </View>
              <View style={styles.focusWordsRow}>
                <Text style={styles.focusLabel}>Focus:</Text>
                {lesson.focusWords.map((word, i) => (
                  <Text key={i} style={styles.focusWord}>{word}</Text>
                ))}
              </View>
            </InkCard>
          ))}
        </View>

        {/* Tip Card */}
        <View style={styles.tipCard}>
          <Text style={styles.tipIcon}></Text>
          <Text style={styles.tipText}>
            AI lessons adapt to your skill level and focus on words you find difficult.
            The more you practice, the smarter it gets.
          </Text>
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: spacing.xl,
    paddingBottom: 120,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  title: {
    ...typography.h1,
  },
  subtitle: {
    ...typography.secondary,
    marginTop: spacing.xs,
  },
  tutorIcon: {
    fontSize: 24,
  },
  heroCard: {
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    ...shadows.lg,
  },
  heroGradient: {
    padding: spacing.xl,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.vermilion + '20',
  },
  heroCorner: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 80,
    height: 80,
    backgroundColor: colors.vermilion + '05',
    borderBottomLeftRadius: 80,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  heroIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.vermilion + '10',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  heroHeaderText: {
    flex: 1,
  },
  heroTitle: {
    ...typography.h4,
  },
  heroSubtitle: {
    ...typography.caption,
    marginTop: 2,
  },
  refreshBtn: {
    padding: spacing.sm,
  },
  weakWordsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  weakWordChip: {
    backgroundColor: colors.surface,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  weakWordHanzi: {
    fontSize: 24,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  weakWordPinyin: {
    ...typography.captionSmall,
    color: colors.textTertiary,
    textTransform: 'lowercase',
  },
  generateBtn: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.vermilionGlow,
  },
  generateGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.sm,
  },
  generateText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  lessonContext: {
    ...typography.caption,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
  divider: {
    marginVertical: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
  },
  historyContainer: {
    gap: spacing.md,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  historyIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.surfaceTertiary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  historyInfo: {
    flex: 1,
  },
  historyTitle: {
    ...typography.bodyMedium,
  },
  historyMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 2,
  },
  historyDate: {
    ...typography.caption,
  },
  focusWordsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    gap: spacing.sm,
  },
  focusLabel: {
    ...typography.caption,
  },
  focusWord: {
    fontSize: 18,
    color: colors.textPrimary,
  },
  tipCard: {
    flexDirection: 'row',
    backgroundColor: colors.goldSubtle,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginTop: spacing.xl,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.gold + '20',
  },
  tipIcon: {
    fontSize: 20,
  },
  tipText: {
    ...typography.secondary,
    flex: 1,
    lineHeight: 22,
  },
});
