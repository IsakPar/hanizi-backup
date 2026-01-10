/**
 * MonthlyWrapCard - "Spotify Wrapped" style monthly summary
 *
 * Shows at top of profile once per month, dismissible.
 * Displays key stats and comparison with previous month.
 * Pressing opens the full MonthlyWrapModal.
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Pressable } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, { FadeIn, FadeOut, SlideInUp } from 'react-native-reanimated';
import { X, TrendingUp, TrendingDown, Sparkles, Clock, BookOpen, Target, Flame, ChevronRight } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MonthlyWrap, TrendData, PersonalRecords } from '../../services/metrics/engine';
import { MonthlyWrapModal } from './MonthlyWrapModal';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';

const DISMISS_KEY = 'monthly_wrap_dismissed';

interface MonthlyWrapCardProps {
  wrap: MonthlyWrap | null;
  isLoading: boolean;
  onLoadWrap: () => void;
  userName: string;
  // For modal insights
  trends?: {
    learningSpeed: TrendData;
    retention: TrendData;
    responseTime: TrendData;
    accuracy: TrendData;
  } | null;
  personalRecords?: PersonalRecords | null;
  onLoadInsights?: () => void;
}

// Format month string (YYYY-MM) to readable format
function formatMonth(monthKey: string): string {
  const [year, month] = monthKey.split('-');
  const date = new Date(parseInt(year), parseInt(month) - 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

// Format minutes to hours and minutes
function formatTime(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export function MonthlyWrapCard({
  wrap,
  isLoading,
  onLoadWrap,
  userName,
  trends,
  personalRecords,
  onLoadInsights,
}: MonthlyWrapCardProps) {
  const [isDismissed, setIsDismissed] = useState(true); // Start dismissed, check storage
  const [dismissedMonth, setDismissedMonth] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  // Check if this month's wrap was already dismissed
  useEffect(() => {
    const checkDismissed = async () => {
      try {
        const stored = await AsyncStorage.getItem(DISMISS_KEY);
        if (stored) {
          setDismissedMonth(stored);
        }
        setIsDismissed(false); // Allow showing after check
      } catch (err) {
        setIsDismissed(false);
      }
    };
    checkDismissed();
  }, []);

  // Load wrap data if not already loaded
  useEffect(() => {
    if (!wrap && !isLoading) {
      onLoadWrap();
    }
  }, [wrap, isLoading, onLoadWrap]);

  // Handle dismiss
  const handleDismiss = async () => {
    if (wrap) {
      try {
        await AsyncStorage.setItem(DISMISS_KEY, wrap.current.month);
        setDismissedMonth(wrap.current.month);
      } catch (err) {
        // Ignore storage errors
      }
    }
  };

  // Don't show if loading, no data, or already dismissed this month
  if (isLoading || !wrap) return null;
  if (isDismissed) return null;
  if (dismissedMonth === wrap.current.month) return null;

  const { current, comparison } = wrap;
  const hasComparison = comparison !== null;

  return (
    <>
      <Animated.View
        entering={SlideInUp.duration(400)}
        exiting={FadeOut.duration(200)}
        style={styles.container}
      >
        <Pressable onPress={() => setModalVisible(true)}>
          <LinearGradient
            colors={[colors.vermilion, '#A02020']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.gradient}
          >
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <Sparkles size={16} color="rgba(255,255,255,0.8)" />
                <Text style={styles.headerLabel}>MONTHLY WRAPPED</Text>
              </View>
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation?.();
                  handleDismiss();
                }}
                style={styles.dismissBtn}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <X size={18} color="rgba(255,255,255,0.7)" />
              </TouchableOpacity>
            </View>

            {/* Month Title */}
            <Text style={styles.monthTitle}>{formatMonth(current.month)}</Text>

            {/* Main Stats */}
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <BookOpen size={18} color="rgba(255,255,255,0.9)" />
                <Text style={styles.statValue}>{current.wordsLearned}</Text>
                <Text style={styles.statLabel}>words learned</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Target size={18} color="rgba(255,255,255,0.9)" />
                <Text style={styles.statValue}>{current.wordsMastered}</Text>
                <Text style={styles.statLabel}>mastered</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Clock size={18} color="rgba(255,255,255,0.9)" />
                <Text style={styles.statValue}>{formatTime(current.totalTimeMinutes)}</Text>
                <Text style={styles.statLabel}>studied</Text>
              </View>
            </View>

            {/* Comparison Highlights */}
            {hasComparison && comparison.highlights.length > 0 && (
              <View style={styles.highlightsContainer}>
                {comparison.highlights.slice(0, 2).map((highlight, index) => (
                  <View key={index} style={styles.highlightItem}>
                    {comparison.improved ? (
                      <TrendingUp size={14} color={colors.gold} />
                    ) : (
                      <TrendingDown size={14} color="rgba(255,255,255,0.6)" />
                    )}
                    <Text style={styles.highlightText}>{highlight}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Tap for more + streak */}
            <View style={styles.bottomRow}>
              {current.longestStreak > 0 && (
                <View style={styles.streakContainer}>
                  <Flame size={14} color={colors.gold} />
                  <Text style={styles.streakText}>
                    Best streak: {current.longestStreak} days
                  </Text>
                </View>
              )}
              <View style={styles.tapHint}>
                <Text style={styles.tapHintText}>Tap for details</Text>
                <ChevronRight size={14} color="rgba(255,255,255,0.5)" />
              </View>
            </View>
          </LinearGradient>
        </Pressable>
      </Animated.View>

      {/* Full Modal */}
      <MonthlyWrapModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        wrap={wrap}
        userName={userName}
        trends={trends}
        personalRecords={personalRecords}
        onLoadInsights={onLoadInsights}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: spacing.xl,
    marginTop: spacing.xl,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    ...shadows.lg,
  },
  gradient: {
    padding: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  headerLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 1.5,
  },
  dismissBtn: {
    padding: spacing.xs,
  },
  monthTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.15)',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.7)',
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  highlightsContainer: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  highlightItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  highlightText: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '500',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  streakContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: 'rgba(0,0,0,0.2)',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.full,
  },
  streakText: {
    fontSize: 12,
    color: colors.gold,
    fontWeight: '600',
  },
  tapHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  tapHintText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '500',
  },
});
