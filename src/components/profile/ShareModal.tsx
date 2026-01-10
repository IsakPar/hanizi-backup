/**
 * ShareModal - Select stats to share and export
 *
 * Presents checkboxes for selecting which stats to include,
 * live preview of the share card, and share action buttons.
 */

import React, { useState, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Pressable,
  Alert,
  Platform,
} from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown } from 'react-native-reanimated';
import {
  X,
  Check,
  Share2,
  Download,
  Flame,
  BookOpen,
  Target,
  Clock,
  Brain,
  Award,
  Zap,
  TrendingUp,
} from 'lucide-react-native';
import { ShareCard } from './ShareCard';
import type { ShareableStats } from './ShareCard';

// Re-export for convenience
export type { ShareableStats } from './ShareCard';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';

interface ShareModalProps {
  visible: boolean;
  onClose: () => void;
  userName: string;
  availableStats: ShareableStats;
  variant?: 'monthly' | 'progress';
  month?: string;
}

// Checkbox option type
interface StatOption {
  key: keyof ShareableStats;
  label: string;
  icon: React.ReactNode;
  available: boolean;
}

export function ShareModal({
  visible,
  onClose,
  userName,
  availableStats,
  variant = 'progress',
  month,
}: ShareModalProps) {
  const viewShotRef = useRef<View>(null);
  const [selectedStats, setSelectedStats] = useState<Set<keyof ShareableStats>>(
    new Set(['streak', 'wordsLearned', 'wordsMastered', 'retention'])
  );
  const [isSharing, setIsSharing] = useState(false);

  // Build available stat options
  const statOptions: StatOption[] = useMemo(() => {
    const options: StatOption[] = [];

    if (availableStats.streak !== undefined && availableStats.streak > 0) {
      options.push({
        key: 'streak',
        label: `${availableStats.streak} Day Streak`,
        icon: <Flame size={18} color={colors.gold} />,
        available: true,
      });
    }

    if (variant === 'monthly') {
      if (availableStats.monthlyWordsLearned !== undefined) {
        options.push({
          key: 'monthlyWordsLearned',
          label: `${availableStats.monthlyWordsLearned} Words Learned`,
          icon: <BookOpen size={18} color={colors.jade} />,
          available: true,
        });
      }
      if (availableStats.monthlyWordsMastered !== undefined) {
        options.push({
          key: 'monthlyWordsMastered',
          label: `${availableStats.monthlyWordsMastered} Words Mastered`,
          icon: <Target size={18} color={colors.jade} />,
          available: true,
        });
      }
      if (availableStats.monthlyTimeMinutes !== undefined) {
        options.push({
          key: 'monthlyTimeMinutes',
          label: formatTimeLabel(availableStats.monthlyTimeMinutes),
          icon: <Clock size={18} color={colors.jade} />,
          available: true,
        });
      }
      if (availableStats.monthlyStreak !== undefined && availableStats.monthlyStreak > 0) {
        options.push({
          key: 'monthlyStreak',
          label: `${availableStats.monthlyStreak} Day Best Streak`,
          icon: <TrendingUp size={18} color={colors.gold} />,
          available: true,
        });
      }
    } else {
      if (availableStats.wordsLearned !== undefined) {
        options.push({
          key: 'wordsLearned',
          label: `${availableStats.wordsLearned} Total Words`,
          icon: <BookOpen size={18} color={colors.jade} />,
          available: true,
        });
      }
      if (availableStats.wordsMastered !== undefined) {
        options.push({
          key: 'wordsMastered',
          label: `${availableStats.wordsMastered} Words Mastered`,
          icon: <Target size={18} color={colors.jade} />,
          available: true,
        });
      }
      if (availableStats.totalTimeMinutes !== undefined) {
        options.push({
          key: 'totalTimeMinutes',
          label: formatTimeLabel(availableStats.totalTimeMinutes),
          icon: <Clock size={18} color={colors.jade} />,
          available: true,
        });
      }
    }

    if (availableStats.retention !== undefined) {
      options.push({
        key: 'retention',
        label: `${availableStats.retention}% Retention Rate`,
        icon: <Brain size={18} color={colors.vermilion} />,
        available: true,
      });
    }

    if (availableStats.hskLevel !== undefined) {
      const progress = availableStats.hskProgress ? ` (${availableStats.hskProgress}%)` : '';
      options.push({
        key: 'hskLevel',
        label: `HSK ${availableStats.hskLevel}${progress}`,
        icon: <Award size={18} color={colors.gold} />,
        available: true,
      });
    }

    if (availableStats.accuracyRate !== undefined) {
      options.push({
        key: 'accuracyRate',
        label: `${availableStats.accuracyRate}% Accuracy`,
        icon: <Zap size={18} color={colors.vermilion} />,
        available: true,
      });
    }

    return options;
  }, [availableStats, variant]);

  // Toggle stat selection
  const toggleStat = useCallback((key: keyof ShareableStats) => {
    setSelectedStats((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }, []);

  // Build selected stats object for ShareCard
  const selectedStatsObj = useMemo((): ShareableStats => {
    const result: ShareableStats = {};
    selectedStats.forEach((key) => {
      if (availableStats[key] !== undefined) {
        (result as any)[key] = availableStats[key];
      }
    });
    return result;
  }, [selectedStats, availableStats]);

  // Capture and share (placeholder - requires expo-sharing and react-native-view-shot)
  const captureAndShare = useCallback(async () => {
    setIsSharing(true);
    try {
      // TODO: Install expo-sharing and react-native-view-shot for full functionality
      Alert.alert(
        'Share Feature',
        'This will share your stats card. Install expo-sharing for full functionality.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsSharing(false);
    }
  }, []);

  // Save to camera roll (placeholder - requires expo-media-library)
  const saveToGallery = useCallback(async () => {
    setIsSharing(true);
    try {
      // TODO: Install expo-media-library for full functionality
      Alert.alert(
        'Save Feature',
        'This will save your stats card to photos. Install expo-media-library for full functionality.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsSharing(false);
    }
  }, []);

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Animated.View entering={FadeIn.duration(200)} style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <Animated.View entering={SlideInDown.duration(300)} style={styles.modal}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Share Your Progress</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={22} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.content}
            contentContainerStyle={styles.contentInner}
            showsVerticalScrollIndicator={false}
          >
            {/* Preview */}
            <View style={styles.previewContainer}>
              <Text style={styles.sectionLabel}>PREVIEW</Text>
              <View ref={viewShotRef}>
                <ShareCard
                  userName={userName}
                  stats={selectedStatsObj}
                  variant={variant}
                  month={month}
                />
              </View>
            </View>

            {/* Stat Checkboxes */}
            <View style={styles.checkboxSection}>
              <Text style={styles.sectionLabel}>SELECT STATS TO SHARE</Text>
              {statOptions.map((option) => (
                <TouchableOpacity
                  key={option.key}
                  style={styles.checkboxRow}
                  onPress={() => toggleStat(option.key)}
                  activeOpacity={0.7}
                >
                  <View style={styles.checkboxLeft}>
                    {option.icon}
                    <Text style={styles.checkboxLabel}>{option.label}</Text>
                  </View>
                  <View
                    style={[
                      styles.checkbox,
                      selectedStats.has(option.key) && styles.checkboxChecked,
                    ]}
                  >
                    {selectedStats.has(option.key) && <Check size={14} color="#FFFFFF" />}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          {/* Share Actions */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnSecondary]}
              onPress={saveToGallery}
              disabled={isSharing}
            >
              <Download size={20} color={colors.textPrimary} />
              <Text style={styles.actionBtnTextSecondary}>Save</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnPrimary]}
              onPress={captureAndShare}
              disabled={isSharing}
            >
              <Share2 size={20} color="#FFFFFF" />
              <Text style={styles.actionBtnTextPrimary}>Share</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

// Helper to format time for checkbox label
function formatTimeLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} Minutes Studied`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (mins === 0) return `${hours} Hours Studied`;
  return `${hours}h ${mins}m Studied`;
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: colors.background,
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 34 : spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  closeBtn: {
    padding: spacing.xs,
  },
  content: {
    flexGrow: 0,
  },
  contentInner: {
    padding: spacing.xl,
    gap: spacing.xl,
  },
  previewContainer: {
    alignItems: 'center',
    gap: spacing.md,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textTertiary,
    letterSpacing: 1.5,
    alignSelf: 'flex-start',
  },
  checkboxSection: {
    gap: spacing.sm,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  checkboxLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  checkboxLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.jade,
    borderColor: colors.jade,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
  },
  actionBtnPrimary: {
    backgroundColor: colors.vermilion,
  },
  actionBtnSecondary: {
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionBtnTextPrimary: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  actionBtnTextSecondary: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
});
