/**
 * StatCard - Statistics display card
 *
 * Clean, Apple-inspired stat cards with subtle Chinese accents.
 * Used in Profile and other analytics screens.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

interface StatItemProps {
  value: string | number;
  label: string;
  color?: string;
}

function StatItem({ value, label, color = colors.textPrimary }: StatItemProps) {
  return (
    <View style={styles.statItem}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

interface StatCardProps {
  stats: StatItemProps[];
  title?: string;
}

export function StatCard({ stats, title }: StatCardProps) {
  return (
    <View style={styles.container}>
      {title && <Text style={styles.title}>{title}</Text>}
      <LinearGradient
        colors={['#FFFFFF', '#FAFAF9']}
        style={styles.card}
      >
        <View style={styles.statsRow}>
          {stats.map((stat, index) => (
            <React.Fragment key={stat.label}>
              <StatItem {...stat} />
              {index < stats.length - 1 && <View style={styles.divider} />}
            </React.Fragment>
          ))}
        </View>
      </LinearGradient>
    </View>
  );
}

/**
 * HeroStat - Large single statistic display
 */
interface HeroStatProps {
  value: string | number;
  label: string;
  sublabel?: string;
  icon?: React.ReactNode;
  color?: string;
}

export function HeroStat({ value, label, sublabel, icon, color = colors.vermilion }: HeroStatProps) {
  return (
    <View style={heroStyles.container}>
      <LinearGradient
        colors={['#FFFFFF', '#FAFAF9']}
        style={heroStyles.card}
      >
        <View style={heroStyles.header}>
          {icon && (
            <View style={[heroStyles.iconContainer, { backgroundColor: color + '10' }]}>
              {icon}
            </View>
          )}
          <View style={heroStyles.labelContainer}>
            <Text style={heroStyles.label}>{label}</Text>
            {sublabel && <Text style={heroStyles.sublabel}>{sublabel}</Text>}
          </View>
        </View>
        <Text style={[heroStyles.value, { color }]}>{value}</Text>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.captionSmall,
    color: colors.textTertiary,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  card: {
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    ...shadows.md,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
    marginBottom: spacing.xs,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  divider: {
    width: 1,
    height: 40,
    backgroundColor: colors.border,
  },
});

const heroStyles = StyleSheet.create({
  container: {
    ...shadows.md,
    borderRadius: borderRadius.xl,
  },
  card: {
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  labelContainer: {
    flex: 1,
  },
  label: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  sublabel: {
    ...typography.caption,
    color: colors.textTertiary,
    marginTop: 2,
  },
  value: {
    fontSize: 48,
    fontWeight: '700',
    letterSpacing: -1,
  },
});
