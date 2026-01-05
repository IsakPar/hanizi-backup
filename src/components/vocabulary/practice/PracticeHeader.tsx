/**
 * PracticeHeader - Progress bar and controls
 *
 * Premium design with brush stroke progress bar.
 */

import React from 'react';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';
import { X, Settings } from 'lucide-react-native';
import { BrushProgress } from '../../BrushStroke';
import { SealBadge } from '../../SealBadge';
import { colors, spacing, borderRadius, shadows } from '../../../theme';

interface PracticeHeaderProps {
  progress: number;
  onClose: () => void;
  onSettings?: () => void;
  isFallback?: boolean;
}

export function PracticeHeader({
  progress,
  onClose,
  onSettings,
  isFallback = false,
}: PracticeHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        {/* Close button */}
        <TouchableOpacity
          onPress={onClose}
          style={styles.iconButton}
          activeOpacity={0.7}
        >
          <X size={22} color={colors.textSecondary} />
        </TouchableOpacity>

        {/* Progress bar */}
        <View style={styles.progressContainer}>
          <BrushProgress progress={progress} height={6} variant="vermilion" />
        </View>

        {/* Settings button */}
        <TouchableOpacity
          onPress={onSettings}
          style={styles.iconButton}
          activeOpacity={0.7}
        >
          <Settings size={20} color={colors.textTertiary} />
        </TouchableOpacity>
      </View>

      {/* Fallback indicator */}
      {isFallback && (
        <View style={styles.fallbackBadge}>
          <SealBadge label="Demo Mode" variant="subtle" size="sm" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  progressContainer: {
    flex: 1,
  },
  fallbackBadge: {
    alignItems: 'center',
    marginTop: spacing.sm,
  },
});
