/**
 * ProfileScreen - Premium Redesign
 *
 * User analytics with elegant, contemplative design.
 * Seal stamp avatar, ink-wash stats, brush-stroke accents.
 */

import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Settings, ChevronRight, Flame, BookOpen, Target, Brain, TrendingUp } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { InkCard } from '../components/InkCard';
import { SealStamp, SealBadge } from '../components/SealBadge';
import { BrushProgress, BrushDivider } from '../components/BrushStroke';
import { StatCard, HeroStat } from '../components/StatCard';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

const WEAK_WORDS = [
  { hanzi: '', strength: 23 },
  { hanzi: '', strength: 31 },
  { hanzi: '', strength: 35 },
  { hanzi: '', strength: 42 },
  { hanzi: '', strength: 45 },
];

const MENU_ITEMS = [
  { label: 'Subscription', icon: ''},
  { label: 'App Settings', icon: '' },
  { label: 'Help & Support', icon: '' },
  { label: 'Log Out', icon: '', destructive: true },
];

// Activity heatmap data (18 weeks)
const generateHeatmapData = () => {
  const data: number[][] = [];
  for (let week = 0; week < 18; week++) {
    const weekData: number[] = [];
    for (let day = 0; day < 7; day++) {
      weekData.push(Math.floor(Math.random() * 4));
    }
    data.push(weekData);
  }
  return data;
};

const HEATMAP_DATA = generateHeatmapData();

export default function ProfileScreen() {
  return (
    <ScreenWrapper>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header with Avatar */}
        <View style={styles.header}>
          <View style={styles.avatarSection}>
            <SealStamp size={80} variant="vermilion">
              <Text style={styles.avatarEmoji}></Text>
            </SealStamp>
            <TouchableOpacity style={styles.settingsBtn}>
              <Settings size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <Text style={styles.name}>Your Progress</Text>
          <SealBadge label="HSK 1 Learner" variant="subtle" size="md" />
        </View>

        {/* Hero Stats Row */}
        <View style={styles.heroStatsRow}>
          <View style={styles.heroStatItem}>
            <View style={[styles.heroStatIcon, { backgroundColor: colors.vermilion + '10' }]}>
              <Flame size={20} color={colors.vermilion} />
            </View>
            <Text style={[styles.heroStatValue, { color: colors.vermilion }]}>7</Text>
            <Text style={styles.heroStatLabel}>Day Streak</Text>
          </View>
          <View style={styles.heroStatDivider} />
          <View style={styles.heroStatItem}>
            <View style={[styles.heroStatIcon, { backgroundColor: colors.jade + '10' }]}>
              <BookOpen size={20} color={colors.jade} />
            </View>
            <Text style={[styles.heroStatValue, { color: colors.jade }]}>127</Text>
            <Text style={styles.heroStatLabel}>Words</Text>
          </View>
          <View style={styles.heroStatDivider} />
          <View style={styles.heroStatItem}>
            <View style={[styles.heroStatIcon, { backgroundColor: colors.gold + '10' }]}>
              <Target size={20} color={colors.gold} />
            </View>
            <Text style={[styles.heroStatValue, { color: colors.gold }]}>89%</Text>
            <Text style={styles.heroStatLabel}>Retention</Text>
          </View>
        </View>

        {/* HSK Progress */}
        <InkCard padding="xl" style={styles.section}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>HSK 1 Progress</Text>
            <Text style={styles.progressPercent}>42%</Text>
          </View>
          <BrushProgress progress={42} height={8} variant="vermilion" />
          <Text style={styles.progressSubtext}>Lesson 12 of 28 in progress</Text>
        </InkCard>

        {/* Memory Health */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Memory Health</Text>
          <InkCard padding="lg">
            <View style={styles.memoryRow}>
              <View style={styles.memoryItem}>
                <Brain size={18} color={colors.jade} />
                <Text style={styles.memoryValue}>89%</Text>
                <Text style={styles.memoryLabel}>Retention</Text>
              </View>
              <View style={styles.memoryDivider} />
              <View style={styles.memoryItem}>
                <TrendingUp size={18} color={colors.gold} />
                <Text style={styles.memoryValue}>23</Text>
                <Text style={styles.memoryLabel}>Due Today</Text>
              </View>
              <View style={styles.memoryDivider} />
              <View style={styles.memoryItem}>
                <Target size={18} color={colors.vermilion} />
                <Text style={styles.memoryValue}>5</Text>
                <Text style={styles.memoryLabel}>Critical</Text>
              </View>
            </View>
          </InkCard>
        </View>

        {/* Weak Words */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Needs Review</Text>
            <TouchableOpacity>
              <SealBadge label="Practice" variant="vermilion" size="sm" />
            </TouchableOpacity>
          </View>
          <InkCard padding="lg" variant="vermilion">
            <View style={styles.weakWordsGrid}>
              {WEAK_WORDS.map((word, index) => (
                <View key={index} style={styles.weakWordItem}>
                  <Text style={styles.weakWordHanzi}>{word.hanzi}</Text>
                  <View style={styles.strengthBar}>
                    <View style={[styles.strengthFill, { width: `${word.strength}%` }]} />
                  </View>
                </View>
              ))}
            </View>
          </InkCard>
        </View>

        {/* Activity Heatmap */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Activity</Text>
          <InkCard padding="lg">
            <View style={styles.heatmapContainer}>
              {HEATMAP_DATA.map((week, weekIndex) => (
                <View key={weekIndex} style={styles.heatmapWeek}>
                  {week.map((intensity, dayIndex) => (
                    <View
                      key={dayIndex}
                      style={[
                        styles.heatmapCell,
                        {
                          backgroundColor: intensity === 0
                            ? colors.surfaceTertiary
                            : intensity === 1
                              ? colors.vermilion + '30'
                              : intensity === 2
                                ? colors.vermilion + '60'
                                : colors.vermilion,
                        },
                      ]}
                    />
                  ))}
                </View>
              ))}
            </View>
            <View style={styles.heatmapLegend}>
              <Text style={styles.legendText}>Less</Text>
              {[0, 1, 2, 3].map((i) => (
                <View
                  key={i}
                  style={[
                    styles.legendCell,
                    {
                      backgroundColor: i === 0
                        ? colors.surfaceTertiary
                        : i === 1
                          ? colors.vermilion + '30'
                          : i === 2
                            ? colors.vermilion + '60'
                            : colors.vermilion,
                    },
                  ]}
                />
              ))}
              <Text style={styles.legendText}>More</Text>
            </View>
          </InkCard>
        </View>

        <BrushDivider variant="light" style={styles.divider} />

        {/* Menu */}
        <View style={styles.menuContainer}>
          {MENU_ITEMS.map((item, index) => (
            <TouchableOpacity
              key={item.label}
              style={[
                styles.menuItem,
                index === MENU_ITEMS.length - 1 && { borderBottomWidth: 0 },
              ]}
              activeOpacity={0.7}
            >
              <Text style={styles.menuIcon}>{item.icon}</Text>
              <Text style={[
                styles.menuLabel,
                item.destructive && { color: colors.vermilion },
              ]}>
                {item.label}
              </Text>
              <ChevronRight size={18} color={colors.textTertiary} />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 120,
  },
  header: {
    alignItems: 'center',
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  avatarSection: {
    position: 'relative',
    marginBottom: spacing.md,
  },
  avatarEmoji: {
    fontSize: 36,
  },
  settingsBtn: {
    position: 'absolute',
    top: -4,
    right: -16,
    backgroundColor: colors.surface,
    padding: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  name: {
    ...typography.h2,
    marginBottom: spacing.sm,
  },
  heroStatsRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    marginHorizontal: spacing.xl,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.md,
  },
  heroStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  heroStatIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  heroStatValue: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  heroStatLabel: {
    ...typography.caption,
  },
  heroStatDivider: {
    width: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },
  section: {
    marginTop: spacing.xl,
    paddingHorizontal: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
    marginBottom: spacing.md,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  progressTitle: {
    ...typography.bodyMedium,
  },
  progressPercent: {
    ...typography.h3,
    color: colors.vermilion,
  },
  progressSubtext: {
    ...typography.caption,
    marginTop: spacing.md,
  },
  memoryRow: {
    flexDirection: 'row',
  },
  memoryItem: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.sm,
  },
  memoryValue: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  memoryLabel: {
    ...typography.caption,
  },
  memoryDivider: {
    width: 1,
    backgroundColor: colors.border,
    marginHorizontal: spacing.md,
  },
  weakWordsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  weakWordItem: {
    alignItems: 'center',
    width: 56,
  },
  weakWordHanzi: {
    fontSize: 28,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  strengthBar: {
    width: 40,
    height: 3,
    backgroundColor: colors.surfaceTertiary,
    borderRadius: 2,
    overflow: 'hidden',
  },
  strengthFill: {
    height: '100%',
    backgroundColor: colors.vermilion,
    borderRadius: 2,
  },
  heatmapContainer: {
    flexDirection: 'row',
    gap: 3,
    justifyContent: 'center',
  },
  heatmapWeek: {
    gap: 3,
  },
  heatmapCell: {
    width: 12,
    height: 12,
    borderRadius: 2,
  },
  heatmapLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  legendCell: {
    width: 12,
    height: 12,
    borderRadius: 2,
  },
  legendText: {
    ...typography.captionSmall,
    color: colors.textTertiary,
    marginHorizontal: spacing.xs,
  },
  divider: {
    marginHorizontal: spacing.xl,
  },
  menuContainer: {
    marginHorizontal: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadows.sm,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  menuIcon: {
    fontSize: 20,
    marginRight: spacing.md,
  },
  menuLabel: {
    ...typography.body,
    flex: 1,
  },
});
