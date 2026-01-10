/**
 * MonthlyWrapModal - Full "Spotify Wrapped" style monthly summary
 *
 * Displays comprehensive monthly stats in an engaging, scrollable modal.
 * Features multiple sections: Overview, Progress, Insights, Records.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Pressable,
  Dimensions,
  Platform,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  FadeInDown,
  SlideInDown,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import {
  X,
  Share2,
  Flame,
  BookOpen,
  Target,
  Clock,
  TrendingUp,
  TrendingDown,
  Brain,
  Award,
  Zap,
  Calendar,
  BarChart3,
  Sparkles,
  ChevronRight,
  Crown,
  Star,
} from 'lucide-react-native';
import { MonthlyWrap, TrendData, PersonalRecords } from '../../services/metrics/engine';
import { ShareModal } from './ShareModal';
import type { ShareableStats } from './ShareCard';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface MonthlyWrapModalProps {
  visible: boolean;
  onClose: () => void;
  wrap: MonthlyWrap | null;
  userName: string;
  // Additional insights (lazy loaded)
  trends?: {
    learningSpeed: TrendData;
    retention: TrendData;
    responseTime: TrendData;
    accuracy: TrendData;
  } | null;
  personalRecords?: PersonalRecords | null;
  onLoadInsights?: () => void;
}

// Format month key to readable format
function formatMonth(monthKey: string): string {
  const [year, month] = monthKey.split('-');
  const date = new Date(parseInt(year), parseInt(month) - 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

// Format time nicely
function formatTime(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

// Stat card component
interface StatCardProps {
  icon: React.ReactNode;
  value: string | number;
  label: string;
  sublabel?: string;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  color?: string;
}

function StatCard({ icon, value, label, sublabel, trend, trendValue, color }: StatCardProps) {
  return (
    <View style={[styles.statCard, color && { borderLeftColor: color, borderLeftWidth: 3 }]}>
      <View style={styles.statCardIcon}>{icon}</View>
      <View style={styles.statCardContent}>
        <Text style={styles.statCardValue}>{value}</Text>
        <Text style={styles.statCardLabel}>{label}</Text>
        {sublabel && <Text style={styles.statCardSublabel}>{sublabel}</Text>}
      </View>
      {trend && trendValue && (
        <View style={[styles.trendBadge, trend === 'up' && styles.trendBadgeUp, trend === 'down' && styles.trendBadgeDown]}>
          {trend === 'up' ? (
            <TrendingUp size={12} color={colors.jade} />
          ) : trend === 'down' ? (
            <TrendingDown size={12} color={colors.vermilion} />
          ) : null}
          <Text style={[styles.trendText, trend === 'up' && styles.trendTextUp, trend === 'down' && styles.trendTextDown]}>
            {trendValue}
          </Text>
        </View>
      )}
    </View>
  );
}

// Section header component
function SectionHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <View style={styles.sectionHeader}>
      {icon}
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

// Highlight card for comparison insights
function HighlightCard({ text, positive }: { text: string; positive: boolean }) {
  return (
    <View style={[styles.highlightCard, positive ? styles.highlightCardPositive : styles.highlightCardNeutral]}>
      {positive ? (
        <Star size={16} color={colors.gold} fill={colors.gold} />
      ) : (
        <ChevronRight size={16} color={colors.textTertiary} />
      )}
      <Text style={styles.highlightText}>{text}</Text>
    </View>
  );
}

export function MonthlyWrapModal({
  visible,
  onClose,
  wrap,
  userName,
  trends,
  personalRecords,
  onLoadInsights,
}: MonthlyWrapModalProps) {
  const [shareModalVisible, setShareModalVisible] = useState(false);

  // Load insights when modal opens
  useEffect(() => {
    if (visible && onLoadInsights && !trends) {
      onLoadInsights();
    }
  }, [visible, onLoadInsights, trends]);

  if (!visible || !wrap) return null;

  const { current, comparison } = wrap;
  const hasComparison = comparison !== null;

  // Build shareable stats
  const shareableStats: ShareableStats = {
    streak: current.longestStreak,
    monthlyWordsLearned: current.wordsLearned,
    monthlyWordsMastered: current.wordsMastered,
    monthlyTimeMinutes: current.totalTimeMinutes,
    monthlyStreak: current.longestStreak,
    retention: Math.round(current.averageAccuracy * 100),
  };

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="none"
        onRequestClose={onClose}
        statusBarTranslucent
      >
        <Animated.View entering={FadeIn.duration(200)} style={styles.overlay}>
          <Animated.View entering={SlideInDown.duration(350).springify()} style={styles.modal}>
            {/* Hero Header */}
            <LinearGradient
              colors={[colors.vermilion, '#8B1E1E']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroHeader}
            >
              {/* Decorative elements */}
              <View style={styles.decorCircle1} />
              <View style={styles.decorCircle2} />

              {/* Top bar */}
              <View style={styles.topBar}>
                <View style={styles.sparklesBadge}>
                  <Sparkles size={14} color={colors.gold} />
                  <Text style={styles.sparklesText}>MONTHLY WRAPPED</Text>
                </View>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                  <X size={22} color="rgba(255,255,255,0.8)" />
                </TouchableOpacity>
              </View>

              {/* Month & User */}
              <Animated.View entering={FadeInDown.delay(100).duration(400)}>
                <Text style={styles.heroMonth}>{formatMonth(current.month)}</Text>
                <Text style={styles.heroUser}>{userName}</Text>
              </Animated.View>

              {/* Hero Stats */}
              <Animated.View entering={FadeInDown.delay(200).duration(400)} style={styles.heroStats}>
                <View style={styles.heroStatItem}>
                  <BookOpen size={20} color="rgba(255,255,255,0.9)" />
                  <Text style={styles.heroStatValue}>{current.wordsLearned}</Text>
                  <Text style={styles.heroStatLabel}>learned</Text>
                </View>
                <View style={styles.heroStatDivider} />
                <View style={styles.heroStatItem}>
                  <Target size={20} color="rgba(255,255,255,0.9)" />
                  <Text style={styles.heroStatValue}>{current.wordsMastered}</Text>
                  <Text style={styles.heroStatLabel}>mastered</Text>
                </View>
                <View style={styles.heroStatDivider} />
                <View style={styles.heroStatItem}>
                  <Clock size={20} color="rgba(255,255,255,0.9)" />
                  <Text style={styles.heroStatValue}>{formatTime(current.totalTimeMinutes)}</Text>
                  <Text style={styles.heroStatLabel}>studied</Text>
                </View>
              </Animated.View>

              {/* Streak callout */}
              {current.longestStreak > 0 && (
                <Animated.View entering={FadeInDown.delay(300).duration(400)} style={styles.streakCallout}>
                  <Flame size={18} color={colors.gold} />
                  <Text style={styles.streakCalloutText}>
                    {current.longestStreak} day streak this month!
                  </Text>
                </Animated.View>
              )}
            </LinearGradient>

            {/* Scrollable Content */}
            <ScrollView
              style={styles.content}
              contentContainerStyle={styles.contentInner}
              showsVerticalScrollIndicator={false}
            >
              {/* Comparison Highlights */}
              {hasComparison && comparison.highlights.length > 0 && (
                <Animated.View entering={FadeInDown.delay(350).duration(400)} style={styles.section}>
                  <SectionHeader
                    icon={<TrendingUp size={18} color={colors.jade} />}
                    title="Compared to Last Month"
                  />
                  <View style={styles.highlightsList}>
                    {comparison.highlights.map((highlight, index) => (
                      <HighlightCard key={index} text={highlight} positive={comparison.improved} />
                    ))}
                  </View>
                </Animated.View>
              )}

              {/* Activity Stats */}
              <Animated.View entering={FadeInDown.delay(400).duration(400)} style={styles.section}>
                <SectionHeader
                  icon={<BarChart3 size={18} color={colors.vermilion} />}
                  title="Activity Overview"
                />
                <View style={styles.statsGrid}>
                  <StatCard
                    icon={<Calendar size={18} color={colors.jade} />}
                    value={current.activeDays}
                    label="Days Active"
                    sublabel={`out of ${getDaysInMonth(current.month)}`}
                    color={colors.jade}
                  />
                  <StatCard
                    icon={<Zap size={18} color={colors.gold} />}
                    value={current.totalPracticeEvents}
                    label="Practice Events"
                    sublabel="completed"
                    color={colors.gold}
                  />
                  <StatCard
                    icon={<Brain size={18} color={colors.vermilion} />}
                    value={`${Math.round(current.averageAccuracy)}%`}
                    label="Accuracy"
                    sublabel="average"
                    color={colors.vermilion}
                  />
                  {current.longestStreak > 0 && (
                    <StatCard
                      icon={<Flame size={18} color={colors.gold} />}
                      value={current.longestStreak}
                      label="Best Streak"
                      sublabel="days in a row"
                      color={colors.gold}
                    />
                  )}
                </View>
              </Animated.View>

              {/* Trends (if loaded) */}
              {trends && (
                <Animated.View entering={FadeInDown.delay(450).duration(400)} style={styles.section}>
                  <SectionHeader
                    icon={<TrendingUp size={18} color={colors.jade} />}
                    title="Your Trends"
                  />
                  <View style={styles.trendsGrid}>
                    <TrendCard
                      label="Learning Speed"
                      value={trends.learningSpeed.current}
                      change={trends.learningSpeed.percentChange}
                      unit="words/day"
                    />
                    <TrendCard
                      label="Retention"
                      value={Math.round(trends.retention.current)}
                      change={trends.retention.percentChange}
                      unit="%"
                    />
                    <TrendCard
                      label="Response Time"
                      value={Math.round(trends.responseTime.current)}
                      change={-trends.responseTime.percentChange} // Lower is better
                      unit="ms"
                      lowerIsBetter
                    />
                    <TrendCard
                      label="Accuracy"
                      value={Math.round(trends.accuracy.current)}
                      change={trends.accuracy.percentChange}
                      unit="%"
                    />
                  </View>
                </Animated.View>
              )}

              {/* Personal Records (if loaded) */}
              {personalRecords && (
                <Animated.View entering={FadeInDown.delay(500).duration(400)} style={styles.section}>
                  <SectionHeader
                    icon={<Crown size={18} color={colors.gold} />}
                    title="Personal Records"
                  />
                  <View style={styles.recordsList}>
                    {personalRecords.longestStreak.value > 0 && (
                      <RecordItem
                        icon={<Flame size={16} color={colors.gold} />}
                        label="Longest Streak"
                        value={`${personalRecords.longestStreak.value} days`}
                      />
                    )}
                    {personalRecords.mostWordsInDay.count > 0 && (
                      <RecordItem
                        icon={<BookOpen size={16} color={colors.jade} />}
                        label="Most Words in a Day"
                        value={`${personalRecords.mostWordsInDay.count} words`}
                      />
                    )}
                    {personalRecords.fastestRecall.targetId && (
                      <RecordItem
                        icon={<Zap size={16} color={colors.vermilion} />}
                        label="Fastest Recall"
                        value={`${personalRecords.fastestRecall.targetId} (${personalRecords.fastestRecall.ms}ms)`}
                      />
                    )}
                    {personalRecords.longestSession.minutes > 0 && (
                      <RecordItem
                        icon={<Clock size={16} color={colors.jade} />}
                        label="Longest Session"
                        value={formatTime(personalRecords.longestSession.minutes)}
                      />
                    )}
                  </View>
                </Animated.View>
              )}

              {/* Bottom spacing for scroll */}
              <View style={{ height: spacing.xxl }} />
            </ScrollView>

            {/* Share Button */}
            <View style={styles.footer}>
              <TouchableOpacity
                style={styles.shareBtn}
                onPress={() => setShareModalVisible(true)}
                activeOpacity={0.8}
              >
                <Share2 size={20} color="#FFFFFF" />
                <Text style={styles.shareBtnText}>Share Your Wrapped</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </Animated.View>
      </Modal>

      {/* Share Modal */}
      <ShareModal
        visible={shareModalVisible}
        onClose={() => setShareModalVisible(false)}
        userName={userName}
        availableStats={shareableStats}
        variant="monthly"
        month={formatMonth(current.month)}
      />
    </>
  );
}

// Trend card component
function TrendCard({
  label,
  value,
  change,
  unit,
  lowerIsBetter = false,
}: {
  label: string;
  value: number;
  change: number;
  unit: string;
  lowerIsBetter?: boolean;
}) {
  const isPositive = lowerIsBetter ? change < 0 : change > 0;
  const changeAbs = Math.abs(change);

  return (
    <View style={styles.trendCard}>
      <Text style={styles.trendCardLabel}>{label}</Text>
      <View style={styles.trendCardRow}>
        <Text style={styles.trendCardValue}>
          {value}
          <Text style={styles.trendCardUnit}>{unit}</Text>
        </Text>
        {changeAbs > 0.5 && (
          <View style={[styles.trendCardBadge, isPositive ? styles.trendCardBadgeUp : styles.trendCardBadgeDown]}>
            {isPositive ? (
              <TrendingUp size={10} color={colors.jade} />
            ) : (
              <TrendingDown size={10} color={colors.vermilion} />
            )}
            <Text
              style={[styles.trendCardChange, isPositive ? styles.trendCardChangeUp : styles.trendCardChangeDown]}
            >
              {changeAbs.toFixed(0)}%
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

// Record item component
function RecordItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.recordItem}>
      <View style={styles.recordIcon}>{icon}</View>
      <View style={styles.recordContent}>
        <Text style={styles.recordLabel}>{label}</Text>
        <Text style={styles.recordValue}>{value}</Text>
      </View>
    </View>
  );
}

// Helper to get days in month
function getDaysInMonth(monthKey: string): number {
  const [year, month] = monthKey.split('-');
  return new Date(parseInt(year), parseInt(month), 0).getDate();
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  modal: {
    flex: 1,
    backgroundColor: colors.background,
    marginTop: Platform.OS === 'ios' ? 50 : 30,
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    overflow: 'hidden',
  },
  // Hero Header
  heroHeader: {
    padding: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    position: 'relative',
    overflow: 'hidden',
  },
  decorCircle1: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(255,255,255,0.05)',
    top: -100,
    right: -80,
  },
  decorCircle2: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.03)',
    bottom: -60,
    left: -40,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  sparklesBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: 'rgba(0,0,0,0.2)',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.full,
  },
  sparklesText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.gold,
    letterSpacing: 1.5,
  },
  closeBtn: {
    padding: spacing.xs,
  },
  heroMonth: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: spacing.xs,
  },
  heroUser: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: spacing.xl,
  },
  heroStats: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.15)',
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
  },
  heroStatItem: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  heroStatValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  heroStatLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
  },
  heroStatDivider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginHorizontal: spacing.sm,
  },
  streakCallout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
    backgroundColor: 'rgba(0,0,0,0.2)',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
  },
  streakCalloutText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.gold,
  },
  // Content
  content: {
    flex: 1,
  },
  contentInner: {
    padding: spacing.xl,
    gap: spacing.xl,
  },
  section: {
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  // Highlights
  highlightsList: {
    gap: spacing.sm,
  },
  highlightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.surface,
    ...shadows.sm,
  },
  highlightCardPositive: {
    borderLeftWidth: 3,
    borderLeftColor: colors.gold,
  },
  highlightCardNeutral: {
    borderLeftWidth: 3,
    borderLeftColor: colors.border,
  },
  highlightText: {
    fontSize: 14,
    color: colors.textPrimary,
    flex: 1,
  },
  // Stats Grid
  statsGrid: {
    gap: spacing.sm,
  },
  statCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  statCardIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  statCardContent: {
    flex: 1,
  },
  statCardValue: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  statCardLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  statCardSublabel: {
    fontSize: 11,
    color: colors.textTertiary,
  },
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceSecondary,
  },
  trendBadgeUp: {
    backgroundColor: colors.jadeSubtle,
  },
  trendBadgeDown: {
    backgroundColor: colors.vermilionSubtle,
  },
  trendText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  trendTextUp: {
    color: colors.jade,
  },
  trendTextDown: {
    color: colors.vermilion,
  },
  // Trends Grid
  trendsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  trendCard: {
    width: (SCREEN_WIDTH - spacing.xl * 2 - spacing.sm) / 2 - 1,
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  trendCardLabel: {
    fontSize: 12,
    color: colors.textTertiary,
    marginBottom: spacing.xs,
  },
  trendCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  trendCardValue: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  trendCardUnit: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textTertiary,
  },
  trendCardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: borderRadius.full,
  },
  trendCardBadgeUp: {
    backgroundColor: colors.jadeSubtle,
  },
  trendCardBadgeDown: {
    backgroundColor: colors.vermilionSubtle,
  },
  trendCardChange: {
    fontSize: 10,
    fontWeight: '600',
  },
  trendCardChangeUp: {
    color: colors.jade,
  },
  trendCardChangeDown: {
    color: colors.vermilion,
  },
  // Records List
  recordsList: {
    gap: spacing.sm,
  },
  recordItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  recordIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.goldSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  recordContent: {
    flex: 1,
  },
  recordLabel: {
    fontSize: 12,
    color: colors.textTertiary,
  },
  recordValue: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  // Footer
  footer: {
    padding: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: Platform.OS === 'ios' ? 34 : spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.vermilion,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    ...shadows.vermilionGlow,
  },
  shareBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
