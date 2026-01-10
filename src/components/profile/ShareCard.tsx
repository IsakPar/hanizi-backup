/**
 * ShareCard - Beautiful shareable stats card
 *
 * This component renders a visually appealing card that can be
 * captured as an image and shared to social media.
 * Uses react-native-view-shot for image capture.
 */

import React, { forwardRef } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Flame, Target, BookOpen, Clock, TrendingUp, Award, Zap, Brain } from 'lucide-react-native';
import { colors, typography, spacing, borderRadius } from '../../theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - spacing.xl * 2;

// Types for selectable stats
export interface ShareableStats {
  // Core stats
  streak?: number;
  wordsLearned?: number;
  wordsMastered?: number;
  totalTimeMinutes?: number;
  retention?: number;

  // Monthly stats
  monthlyWordsLearned?: number;
  monthlyWordsMastered?: number;
  monthlyTimeMinutes?: number;
  monthlyStreak?: number;

  // HSK
  hskLevel?: number;
  hskProgress?: number;

  // Advanced
  fastestRecall?: string; // Word character
  totalSessions?: number;
  accuracyRate?: number;
}

export interface ShareCardProps {
  userName: string;
  stats: ShareableStats;
  variant?: 'monthly' | 'progress' | 'achievement';
  month?: string; // For monthly variant (e.g., "December 2024")
}

// Format time nicely
function formatTime(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

// Stat item component
interface StatItemProps {
  icon: React.ReactNode;
  value: string | number;
  label: string;
  highlight?: boolean;
}

function StatItem({ icon, value, label, highlight }: StatItemProps) {
  return (
    <View style={[styles.statItem, highlight && styles.statItemHighlight]}>
      <View style={styles.statIcon}>{icon}</View>
      <Text style={[styles.statValue, highlight && styles.statValueHighlight]}>{value}</Text>
      <Text style={[styles.statLabel, highlight && styles.statLabelHighlight]}>{label}</Text>
    </View>
  );
}

export const ShareCard = forwardRef<View, ShareCardProps>(
  ({ userName, stats, variant = 'progress', month }, ref) => {
    const isMonthly = variant === 'monthly';

    // Build stat items based on what's available
    const statItems: { icon: React.ReactNode; value: string | number; label: string; highlight?: boolean }[] = [];

    // Streak is always prominent if available
    if (stats.streak !== undefined && stats.streak > 0) {
      statItems.push({
        icon: <Flame size={20} color={colors.gold} />,
        value: stats.streak,
        label: 'Day Streak',
        highlight: true,
      });
    }

    // Words learned
    if (isMonthly && stats.monthlyWordsLearned !== undefined) {
      statItems.push({
        icon: <BookOpen size={18} color="rgba(255,255,255,0.9)" />,
        value: stats.monthlyWordsLearned,
        label: 'Words Learned',
      });
    } else if (stats.wordsLearned !== undefined) {
      statItems.push({
        icon: <BookOpen size={18} color="rgba(255,255,255,0.9)" />,
        value: stats.wordsLearned,
        label: 'Total Words',
      });
    }

    // Words mastered
    if (isMonthly && stats.monthlyWordsMastered !== undefined) {
      statItems.push({
        icon: <Target size={18} color="rgba(255,255,255,0.9)" />,
        value: stats.monthlyWordsMastered,
        label: 'Mastered',
      });
    } else if (stats.wordsMastered !== undefined) {
      statItems.push({
        icon: <Target size={18} color="rgba(255,255,255,0.9)" />,
        value: stats.wordsMastered,
        label: 'Mastered',
      });
    }

    // Time studied
    if (isMonthly && stats.monthlyTimeMinutes !== undefined) {
      statItems.push({
        icon: <Clock size={18} color="rgba(255,255,255,0.9)" />,
        value: formatTime(stats.monthlyTimeMinutes),
        label: 'Studied',
      });
    } else if (stats.totalTimeMinutes !== undefined) {
      statItems.push({
        icon: <Clock size={18} color="rgba(255,255,255,0.9)" />,
        value: formatTime(stats.totalTimeMinutes),
        label: 'Total Time',
      });
    }

    // Retention rate
    if (stats.retention !== undefined) {
      statItems.push({
        icon: <Brain size={18} color="rgba(255,255,255,0.9)" />,
        value: `${stats.retention}%`,
        label: 'Retention',
      });
    }

    // HSK Level
    if (stats.hskLevel !== undefined) {
      statItems.push({
        icon: <Award size={18} color="rgba(255,255,255,0.9)" />,
        value: `HSK ${stats.hskLevel}`,
        label: stats.hskProgress ? `${stats.hskProgress}% complete` : 'Current Level',
      });
    }

    // Accuracy
    if (stats.accuracyRate !== undefined) {
      statItems.push({
        icon: <Zap size={18} color="rgba(255,255,255,0.9)" />,
        value: `${stats.accuracyRate}%`,
        label: 'Accuracy',
      });
    }

    // Best streak for monthly
    if (isMonthly && stats.monthlyStreak !== undefined && stats.monthlyStreak > 0) {
      statItems.push({
        icon: <TrendingUp size={18} color={colors.gold} />,
        value: stats.monthlyStreak,
        label: 'Best Streak',
      });
    }

    return (
      <View ref={ref} style={styles.container} collapsable={false}>
        <LinearGradient
          colors={isMonthly ? [colors.vermilion, '#8B1E1E'] : [colors.jade, '#0F5140']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          {/* Decorative elements */}
          <View style={styles.decorCircle1} />
          <View style={styles.decorCircle2} />

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.appName}>汉字大师</Text>
            {isMonthly && month && (
              <Text style={styles.monthLabel}>{month}</Text>
            )}
          </View>

          {/* Title */}
          <View style={styles.titleContainer}>
            {isMonthly ? (
              <>
                <Text style={styles.titleSmall}>Monthly Wrapped</Text>
                <Text style={styles.userName}>{userName}</Text>
              </>
            ) : (
              <>
                <Text style={styles.titleSmall}>Learning Journey</Text>
                <Text style={styles.userName}>{userName}</Text>
              </>
            )}
          </View>

          {/* Stats Grid */}
          <View style={styles.statsGrid}>
            {statItems.slice(0, 6).map((item, index) => (
              <StatItem
                key={index}
                icon={item.icon}
                value={item.value}
                label={item.label}
                highlight={item.highlight}
              />
            ))}
          </View>

          {/* Footer branding */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Hanzi Master</Text>
            <View style={styles.footerDot} />
            <Text style={styles.footerText}>Learn Chinese</Text>
          </View>
        </LinearGradient>
      </View>
    );
  }
);

ShareCard.displayName = 'ShareCard';

const styles = StyleSheet.create({
  container: {
    width: CARD_WIDTH,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
  },
  gradient: {
    padding: spacing.xl,
    paddingBottom: spacing.lg,
    position: 'relative',
    overflow: 'hidden',
  },
  // Decorative circles
  decorCircle1: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.05)',
    top: -80,
    right: -60,
  },
  decorCircle2: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.03)',
    bottom: -40,
    left: -30,
  },
  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  appName: {
    fontSize: 18,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.9)',
  },
  monthLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.7)',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  // Title
  titleContainer: {
    marginBottom: spacing.xl,
  },
  titleSmall: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.6)',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: spacing.xs,
  },
  userName: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -spacing.sm,
    marginBottom: spacing.lg,
  },
  statItem: {
    width: '33.33%',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  statItemHighlight: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: borderRadius.lg,
    marginHorizontal: spacing.sm,
    width: 'auto',
    flex: 1,
    paddingHorizontal: spacing.md,
  },
  statIcon: {
    marginBottom: spacing.xs,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  statValueHighlight: {
    fontSize: 26,
    color: colors.gold,
  },
  statLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
  },
  statLabelHighlight: {
    color: 'rgba(255,255,255,0.9)',
  },
  // Footer
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  footerText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '500',
  },
  footerDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.3)',
    marginHorizontal: spacing.sm,
  },
});
