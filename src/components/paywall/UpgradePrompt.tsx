/**
 * Upgrade Prompt
 *
 * Inline component shown when user is approaching or at their limit
 * Less intrusive than the full modal
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Sparkles, Clock } from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing, borderRadius } from '../../theme';

interface UpgradePromptProps {
  type: 'aiTutor' | 'stories';
  onUpgrade: () => void;
  variant?: 'compact' | 'expanded';
}

export function UpgradePrompt({ type, onUpgrade, variant = 'compact' }: UpgradePromptProps) {
  const { usageStatus } = useAuth();

  const usageData = type === 'aiTutor' ? usageStatus?.aiTutor : usageStatus?.stories;
  const featureName = type === 'aiTutor' ? 'AI lessons' : 'stories';

  if (!usageData || usageData.remaining > 2) {
    return null; // Only show when running low
  }

  const isAtLimit = usageData.remaining === 0;

  if (variant === 'compact') {
    return (
      <View style={[styles.compactContainer, isAtLimit && styles.compactContainerAtLimit]}>
        {isAtLimit ? (
          <Clock size={16} color={colors.vermilion} />
        ) : (
          <Text style={styles.countBadge}>{usageData.remaining}</Text>
        )}
        <Text style={styles.compactText}>
          {isAtLimit
            ? `${featureName} reset next month`
            : `${usageData.remaining} free ${featureName} left`}
        </Text>
        <TouchableOpacity onPress={onUpgrade}>
          <Text style={styles.upgradeLink}>Upgrade</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.expandedContainer}>
      <View style={styles.expandedHeader}>
        <Sparkles size={20} color={colors.gold} />
        <Text style={styles.expandedTitle}>
          {isAtLimit ? 'Monthly limit reached' : 'Running low on free uses'}
        </Text>
      </View>

      <Text style={styles.expandedDescription}>
        {isAtLimit
          ? `You've used all ${usageData.limit} free ${featureName} this month.`
          : `You have ${usageData.remaining} of ${usageData.limit} free ${featureName} left this month.`}
      </Text>

      <TouchableOpacity onPress={onUpgrade} style={styles.expandedButton}>
        <Sparkles size={16} color={colors.vermilion} />
        <Text style={styles.expandedButtonText}>Get Unlimited Access</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  compactContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.full,
    gap: spacing.xs,
  },
  compactContainerAtLimit: {
    backgroundColor: colors.vermilionSubtle,
  },
  countBadge: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.gold,
  },
  compactText: {
    fontSize: 13,
    color: colors.textSecondary,
    flex: 1,
  },
  upgradeLink: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.vermilion,
  },
  expandedContainer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  expandedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  expandedTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  expandedDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing.md,
    lineHeight: 20,
  },
  expandedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.vermilionSubtle,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    gap: spacing.xs,
  },
  expandedButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.vermilion,
  },
});
