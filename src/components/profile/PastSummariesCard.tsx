/**
 * PastSummariesCard - Access past monthly summaries
 *
 * Shows available past months and allows viewing historical wrapped summaries.
 * Appears below the MonthlyWrapCard when there are past months with data.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Pressable, ScrollView, Platform } from 'react-native';
import Animated, { FadeIn, FadeInDown, SlideInDown } from 'react-native-reanimated';
import { Calendar, ChevronRight, X, BookOpen, Target, Clock, Flame, Award, TrendingUp } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { MonthlyStats } from '../../services/metrics/engine';
import { InkCard } from '../InkCard';

interface PastSummariesCardProps {
  activeMonths: string[];
  loadActiveMonths: () => Promise<void>;
  getPastMonthStats: (monthKey: string) => Promise<MonthlyStats>;
  userName: string;
}

// Format month string (YYYY-MM) to readable format
function formatMonth(monthKey: string): string {
  const [year, month] = monthKey.split('-');
  const date = new Date(parseInt(year), parseInt(month) - 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

// Format month short (for list)
function formatMonthShort(monthKey: string): string {
  const [year, month] = monthKey.split('-');
  const date = new Date(parseInt(year), parseInt(month) - 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

// Format time
function formatTime(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

// Get current month key
function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function PastSummariesCard({
  activeMonths,
  loadActiveMonths,
  getPastMonthStats,
  userName,
}: PastSummariesCardProps) {
  const [listModalVisible, setListModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [selectedStats, setSelectedStats] = useState<MonthlyStats | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(false);

  // Load active months on mount
  useEffect(() => {
    loadActiveMonths();
  }, [loadActiveMonths]);

  // Filter to only show past months (not current month)
  const currentMonth = getCurrentMonthKey();
  const pastMonths = activeMonths.filter(m => m !== currentMonth);

  // Handle viewing a specific month
  const handleViewMonth = useCallback(async (monthKey: string) => {
    setSelectedMonth(monthKey);
    setIsLoadingStats(true);
    setListModalVisible(false);
    setDetailModalVisible(true);

    try {
      const stats = await getPastMonthStats(monthKey);
      setSelectedStats(stats);
    } finally {
      setIsLoadingStats(false);
    }
  }, [getPastMonthStats]);

  // Don't show if no past months
  if (pastMonths.length === 0) {
    return null;
  }

  return (
    <>
      {/* Card to open list */}
      <Animated.View
        entering={FadeInDown.delay(150).duration(300)}
        style={styles.container}
      >
        <TouchableOpacity
          style={styles.card}
          onPress={() => setListModalVisible(true)}
          activeOpacity={0.8}
        >
          <View style={styles.cardLeft}>
            <View style={styles.iconContainer}>
              <Calendar size={20} color={colors.jade} />
            </View>
            <View>
              <Text style={styles.cardTitle}>Past Summaries</Text>
              <Text style={styles.cardSubtitle}>
                {pastMonths.length} month{pastMonths.length > 1 ? 's' : ''} available
              </Text>
            </View>
          </View>
          <ChevronRight size={20} color={colors.textTertiary} />
        </TouchableOpacity>
      </Animated.View>

      {/* Month List Modal */}
      <Modal
        visible={listModalVisible}
        transparent
        animationType="none"
        onRequestClose={() => setListModalVisible(false)}
        statusBarTranslucent
      >
        <Animated.View entering={FadeIn.duration(200)} style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setListModalVisible(false)} />

          <Animated.View entering={SlideInDown.duration(300)} style={styles.listModal}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Past Summaries</Text>
              <TouchableOpacity onPress={() => setListModalVisible(false)} style={styles.closeBtn}>
                <X size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Month List */}
            <ScrollView
              style={styles.monthList}
              contentContainerStyle={styles.monthListContent}
              showsVerticalScrollIndicator={false}
            >
              {pastMonths.map((month, index) => (
                <TouchableOpacity
                  key={month}
                  style={styles.monthItem}
                  onPress={() => handleViewMonth(month)}
                  activeOpacity={0.7}
                >
                  <View style={styles.monthItemLeft}>
                    <Calendar size={18} color={colors.textSecondary} />
                    <Text style={styles.monthItemText}>{formatMonth(month)}</Text>
                  </View>
                  <ChevronRight size={18} color={colors.textTertiary} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Animated.View>
        </Animated.View>
      </Modal>

      {/* Month Detail Modal */}
      <Modal
        visible={detailModalVisible}
        transparent
        animationType="none"
        onRequestClose={() => setDetailModalVisible(false)}
        statusBarTranslucent
      >
        <Animated.View entering={FadeIn.duration(200)} style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setDetailModalVisible(false)} />

          <Animated.View entering={SlideInDown.duration(300)} style={styles.detailModal}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {selectedMonth ? formatMonth(selectedMonth) : 'Summary'}
              </Text>
              <TouchableOpacity onPress={() => setDetailModalVisible(false)} style={styles.closeBtn}>
                <X size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {isLoadingStats ? (
              <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>Loading summary...</Text>
              </View>
            ) : selectedStats ? (
              <ScrollView
                style={styles.detailContent}
                contentContainerStyle={styles.detailContentInner}
                showsVerticalScrollIndicator={false}
              >
                {/* Hero Section */}
                <LinearGradient
                  colors={[colors.jade, '#1a6b5c']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.heroGradient}
                >
                  <Text style={styles.heroTitle}>{userName}'s {formatMonthShort(selectedStats.month)}</Text>
                  <View style={styles.heroStats}>
                    <View style={styles.heroStatItem}>
                      <BookOpen size={20} color="rgba(255,255,255,0.9)" />
                      <Text style={styles.heroStatValue}>{selectedStats.wordsLearned}</Text>
                      <Text style={styles.heroStatLabel}>learned</Text>
                    </View>
                    <View style={styles.heroStatDivider} />
                    <View style={styles.heroStatItem}>
                      <Target size={20} color="rgba(255,255,255,0.9)" />
                      <Text style={styles.heroStatValue}>{selectedStats.wordsMastered}</Text>
                      <Text style={styles.heroStatLabel}>mastered</Text>
                    </View>
                    <View style={styles.heroStatDivider} />
                    <View style={styles.heroStatItem}>
                      <Clock size={20} color="rgba(255,255,255,0.9)" />
                      <Text style={styles.heroStatValue}>{formatTime(selectedStats.totalTimeMinutes)}</Text>
                      <Text style={styles.heroStatLabel}>studied</Text>
                    </View>
                  </View>
                </LinearGradient>

                {/* Activity Stats */}
                <InkCard padding="lg" style={styles.section}>
                  <Text style={styles.sectionTitle}>Activity</Text>
                  <View style={styles.statRow}>
                    <View style={styles.statItem}>
                      <View style={[styles.statIcon, { backgroundColor: colors.vermilion + '15' }]}>
                        <Flame size={16} color={colors.vermilion} />
                      </View>
                      <Text style={styles.statValue}>{selectedStats.longestStreak}</Text>
                      <Text style={styles.statLabel}>Best Streak</Text>
                    </View>
                    <View style={styles.statItem}>
                      <View style={[styles.statIcon, { backgroundColor: colors.jade + '15' }]}>
                        <Calendar size={16} color={colors.jade} />
                      </View>
                      <Text style={styles.statValue}>{selectedStats.activeDays}</Text>
                      <Text style={styles.statLabel}>Active Days</Text>
                    </View>
                    <View style={styles.statItem}>
                      <View style={[styles.statIcon, { backgroundColor: colors.gold + '15' }]}>
                        <Award size={16} color={colors.gold} />
                      </View>
                      <Text style={styles.statValue}>{selectedStats.perfectWeeks}</Text>
                      <Text style={styles.statLabel}>Perfect Weeks</Text>
                    </View>
                  </View>
                </InkCard>

                {/* Performance Stats */}
                <InkCard padding="lg" style={styles.section}>
                  <Text style={styles.sectionTitle}>Performance</Text>
                  <View style={styles.statRow}>
                    <View style={styles.statItem}>
                      <View style={[styles.statIcon, { backgroundColor: colors.jade + '15' }]}>
                        <Target size={16} color={colors.jade} />
                      </View>
                      <Text style={styles.statValue}>{selectedStats.averageAccuracy}%</Text>
                      <Text style={styles.statLabel}>Accuracy</Text>
                    </View>
                    <View style={styles.statItem}>
                      <View style={[styles.statIcon, { backgroundColor: colors.gold + '15' }]}>
                        <TrendingUp size={16} color={colors.gold} />
                      </View>
                      <Text style={styles.statValue}>{selectedStats.wordsReviewed}</Text>
                      <Text style={styles.statLabel}>Reviewed</Text>
                    </View>
                    <View style={styles.statItem}>
                      <View style={[styles.statIcon, { backgroundColor: colors.vermilion + '15' }]}>
                        <BookOpen size={16} color={colors.vermilion} />
                      </View>
                      <Text style={styles.statValue}>{selectedStats.totalPracticeEvents}</Text>
                      <Text style={styles.statLabel}>Sessions</Text>
                    </View>
                  </View>
                </InkCard>

                {/* Vocabulary Snapshot */}
                <InkCard padding="lg" style={styles.section}>
                  <Text style={styles.sectionTitle}>Vocabulary Snapshot</Text>
                  <View style={styles.vocabRow}>
                    <View style={styles.vocabItem}>
                      <View style={[styles.vocabDot, { backgroundColor: colors.jade }]} />
                      <Text style={styles.vocabLabel}>Strong</Text>
                      <Text style={styles.vocabValue}>{selectedStats.vocabSnapshot.strong}</Text>
                    </View>
                    <View style={styles.vocabItem}>
                      <View style={[styles.vocabDot, { backgroundColor: colors.gold }]} />
                      <Text style={styles.vocabLabel}>Stable</Text>
                      <Text style={styles.vocabValue}>{selectedStats.vocabSnapshot.stable}</Text>
                    </View>
                    <View style={styles.vocabItem}>
                      <View style={[styles.vocabDot, { backgroundColor: colors.vermilion + '80' }]} />
                      <Text style={styles.vocabLabel}>Weak</Text>
                      <Text style={styles.vocabValue}>{selectedStats.vocabSnapshot.weak}</Text>
                    </View>
                    <View style={styles.vocabItem}>
                      <View style={[styles.vocabDot, { backgroundColor: colors.vermilion }]} />
                      <Text style={styles.vocabLabel}>Critical</Text>
                      <Text style={styles.vocabValue}>{selectedStats.vocabSnapshot.critical}</Text>
                    </View>
                  </View>
                </InkCard>

                {/* Fun Insights */}
                {(selectedStats.mostPracticedWord || selectedStats.mostImprovedWord || selectedStats.mostConfusedPair) && (
                  <InkCard padding="lg" style={styles.section}>
                    <Text style={styles.sectionTitle}>Highlights</Text>
                    <View style={styles.insightsList}>
                      {selectedStats.mostPracticedWord && (
                        <View style={styles.insightItem}>
                          <Text style={styles.insightLabel}>Most Practiced</Text>
                          <Text style={styles.insightValue}>{selectedStats.mostPracticedWord}</Text>
                        </View>
                      )}
                      {selectedStats.mostImprovedWord && (
                        <View style={styles.insightItem}>
                          <Text style={styles.insightLabel}>Most Improved</Text>
                          <Text style={styles.insightValue}>{selectedStats.mostImprovedWord}</Text>
                        </View>
                      )}
                      {selectedStats.mostConfusedPair && (
                        <View style={styles.insightItem}>
                          <Text style={styles.insightLabel}>Often Confused</Text>
                          <Text style={styles.insightValue}>
                            {selectedStats.mostConfusedPair[0]} / {selectedStats.mostConfusedPair[1]}
                          </Text>
                        </View>
                      )}
                    </View>
                  </InkCard>
                )}
              </ScrollView>
            ) : null}
          </Animated.View>
        </Animated.View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: spacing.xl,
    marginTop: spacing.md,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.jade + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    ...typography.bodyMedium,
  },
  cardSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  listModal: {
    backgroundColor: colors.background,
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    maxHeight: '70%',
    paddingBottom: Platform.OS === 'ios' ? 34 : spacing.lg,
  },
  detailModal: {
    backgroundColor: colors.background,
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 34 : spacing.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  closeBtn: {
    padding: spacing.xs,
  },
  monthList: {
    flexGrow: 0,
  },
  monthListContent: {
    padding: spacing.xl,
    gap: spacing.sm,
  },
  monthItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  monthItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  monthItemText: {
    ...typography.bodyMedium,
  },
  loadingContainer: {
    padding: spacing.xxl,
    alignItems: 'center',
  },
  loadingText: {
    ...typography.secondary,
    color: colors.textSecondary,
  },
  detailContent: {
    flexGrow: 0,
  },
  detailContentInner: {
    padding: spacing.xl,
    gap: spacing.lg,
  },
  heroGradient: {
    padding: spacing.xl,
    borderRadius: borderRadius.xl,
    alignItems: 'center',
  },
  heroTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: spacing.lg,
  },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  heroStatItem: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  heroStatDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  heroStatValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  heroStatLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
  },
  section: {
    marginTop: 0,
  },
  sectionTitle: {
    ...typography.h4,
    marginBottom: spacing.md,
  },
  statRow: {
    flexDirection: 'row',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  statLabel: {
    ...typography.captionSmall,
  },
  vocabRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  vocabItem: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  vocabDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  vocabLabel: {
    ...typography.captionSmall,
    color: colors.textSecondary,
  },
  vocabValue: {
    ...typography.bodyMedium,
  },
  insightsList: {
    gap: spacing.md,
  },
  insightItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  insightLabel: {
    ...typography.secondary,
    color: colors.textSecondary,
  },
  insightValue: {
    fontSize: 20,
    fontWeight: '500',
    color: colors.textPrimary,
  },
});
