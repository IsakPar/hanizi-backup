/**
 * StatsCard - Meaningful stats display for vocabulary screen
 *
 * Shows real learning insights from Smart Layer:
 * - Words Mastered (metric >= 70, not just "touched")
 * - Due Today (SRS-based)
 * - Retention (% of words stable or better)
 *
 * Shows empty state when not enough data for meaningful insights.
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { TrendingUp, ChevronRight, Sparkles } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import type { MeaningfulInsights } from '../../context/MetricsContext';

interface StatsCardProps {
  insights: MeaningfulInsights;
  dueCount: number;
  onPressProfile?: () => void;
}

export function StatsCard({ insights, dueCount, onPressProfile }: StatsCardProps) {
  // Show empty state if not enough data
  if (!insights.hasEnoughData) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#FFFFFF', '#FAFAF9']}
          style={styles.gradient}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.sparkleIcon}>
                <Sparkles size={16} color={colors.vermilion} />
              </View>
              <Text style={styles.headerTitle}>Your Progress</Text>
            </View>
          </View>

          {/* Empty State */}
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>Keep practicing!</Text>
            <Text style={styles.emptyDescription}>
              The more you practice, the better your insights will be.
            </Text>
            {insights.wordsInProgress > 0 && (
              <Text style={styles.emptyProgress}>
                {insights.wordsInProgress} word{insights.wordsInProgress !== 1 ? 's' : ''} in progress
              </Text>
            )}
          </View>

          {/* Profile Link */}
          {onPressProfile && (
            <TouchableOpacity
              style={styles.profileLink}
              onPress={onPressProfile}
              activeOpacity={0.7}
            >
              <Text style={styles.profileLinkText}>See more in Profile</Text>
              <ChevronRight size={16} color={colors.vermilion} />
            </TouchableOpacity>
          )}
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#FFFFFF', '#FAFAF9']}
        style={styles.gradient}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.sparkleIcon}>
              <TrendingUp size={16} color={colors.vermilion} />
            </View>
            <Text style={styles.headerTitle}>Your Progress</Text>
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{insights.wordsMastered}</Text>
            <Text style={styles.statLabel}>Mastered</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <Text style={[styles.statValue, dueCount > 0 && { color: colors.gold }]}>
              {dueCount}
            </Text>
            <Text style={styles.statLabel}>Due Today</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.jade }]}>
              {insights.retentionRate}%
            </Text>
            <Text style={styles.statLabel}>Retention</Text>
          </View>
        </View>

        {/* Profile Link */}
        {onPressProfile && (
          <TouchableOpacity
            style={styles.profileLink}
            onPress={onPressProfile}
            activeOpacity={0.7}
          >
            <Text style={styles.profileLinkText}>See more insights in Profile</Text>
            <ChevronRight size={16} color={colors.vermilion} />
          </TouchableOpacity>
        )}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: borderRadius.xxl,
    ...shadows.lg,
  },
  gradient: {
    borderRadius: borderRadius.xxl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sparkleIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.vermilionSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.bodyMedium,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: colors.border,
  },
  profileLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.xs,
  },
  profileLinkText: {
    ...typography.caption,
    color: colors.vermilion,
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  emptyTitle: {
    ...typography.bodyMedium,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  emptyDescription: {
    ...typography.body,
    color: colors.textTertiary,
    textAlign: 'center',
  },
  emptyProgress: {
    ...typography.caption,
    color: colors.vermilion,
    fontWeight: '500',
    marginTop: spacing.md,
  },
});
