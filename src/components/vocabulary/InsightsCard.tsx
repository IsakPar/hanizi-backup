/**
 * InsightsCard - Expandable insights hero card
 *
 * Shows key stats collapsed, expands to reveal detailed insights.
 */

import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { ChevronDown, Flame, TrendingUp, AlertCircle, Lightbulb } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export interface InsightsData {
  wordsLearned: number;
  dueToday: number;
  retention: number;
  streak: number;
  weeklyProgress: number[]; // 7 days of progress
  weakArea?: string;
  recommendation?: string;
}

interface InsightsCardProps {
  data: InsightsData;
  onPressDetail?: (type: 'words' | 'due' | 'retention') => void;
}

export function InsightsCard({ data, onPressDetail }: InsightsCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const rotateAnim = useRef(new Animated.Value(0)).current;

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    Animated.timing(rotateAnim, {
      toValue: isExpanded ? 0 : 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
    setIsExpanded(!isExpanded);
  };

  const chevronRotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  // Mini bar chart for weekly progress
  const maxProgress = Math.max(...data.weeklyProgress, 1);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#FFFFFF', '#FAFAF9']}
        style={styles.gradient}
      >
        {/* Header */}
        <TouchableOpacity
          style={styles.header}
          onPress={toggleExpand}
          activeOpacity={0.8}
        >
          <View style={styles.headerLeft}>
            <View style={styles.sparkleIcon}>
              <TrendingUp size={16} color={colors.vermilion} />
            </View>
            <Text style={styles.headerTitle}>Your Insights</Text>
          </View>
          <Animated.View style={{ transform: [{ rotate: chevronRotate }] }}>
            <ChevronDown size={20} color={colors.textTertiary} />
          </Animated.View>
        </TouchableOpacity>

        {/* Stats Row - Always visible */}
        <View style={styles.statsRow}>
          <TouchableOpacity
            style={styles.statItem}
            onPress={() => onPressDetail?.('words')}
            activeOpacity={0.7}
          >
            <Text style={styles.statValue}>{data.wordsLearned}</Text>
            <Text style={styles.statLabel}>Learned</Text>
          </TouchableOpacity>

          <View style={styles.statDivider} />

          <TouchableOpacity
            style={styles.statItem}
            onPress={() => onPressDetail?.('due')}
            activeOpacity={0.7}
          >
            <Text style={[styles.statValue, data.dueToday > 0 && { color: colors.gold }]}>
              {data.dueToday}
            </Text>
            <Text style={styles.statLabel}>Due Today</Text>
          </TouchableOpacity>

          <View style={styles.statDivider} />

          <TouchableOpacity
            style={styles.statItem}
            onPress={() => onPressDetail?.('retention')}
            activeOpacity={0.7}
          >
            <Text style={[styles.statValue, { color: colors.jade }]}>{data.retention}%</Text>
            <Text style={styles.statLabel}>Retention</Text>
          </TouchableOpacity>
        </View>

        {/* Expanded Content */}
        {isExpanded && (
          <View style={styles.expandedContent}>
            {/* Weekly Progress */}
            <View style={styles.weeklySection}>
              <Text style={styles.sectionLabel}>This Week</Text>
              <View style={styles.chartContainer}>
                {data.weeklyProgress.map((value, index) => (
                  <View key={index} style={styles.barWrapper}>
                    <View
                      style={[
                        styles.bar,
                        {
                          height: Math.max((value / maxProgress) * 40, 4),
                          backgroundColor: index === 6 ? colors.vermilion : colors.vermilion + '40',
                        },
                      ]}
                    />
                    <Text style={styles.dayLabel}>
                      {['M', 'T', 'W', 'T', 'F', 'S', 'S'][index]}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Streak */}
            <View style={styles.infoRow}>
              <View style={[styles.infoIcon, { backgroundColor: colors.goldSubtle }]}>
                <Flame size={16} color={colors.gold} />
              </View>
              <Text style={styles.infoText}>
                <Text style={styles.infoHighlight}>{data.streak} day</Text> streak
              </Text>
            </View>

            {/* Weak Area */}
            {data.weakArea && (
              <View style={styles.infoRow}>
                <View style={[styles.infoIcon, { backgroundColor: colors.vermilionSubtle }]}>
                  <AlertCircle size={16} color={colors.vermilion} />
                </View>
                <Text style={styles.infoText}>
                  Focus on: <Text style={styles.infoHighlight}>{data.weakArea}</Text>
                </Text>
              </View>
            )}

            {/* Recommendation */}
            {data.recommendation && (
              <View style={styles.infoRow}>
                <View style={[styles.infoIcon, { backgroundColor: colors.jadeSubtle }]}>
                  <Lightbulb size={16} color={colors.jade} />
                </View>
                <Text style={styles.infoText}>{data.recommendation}</Text>
              </View>
            )}
          </View>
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
  expandedContent: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.md,
  },
  weeklySection: {
    marginBottom: spacing.sm,
  },
  sectionLabel: {
    ...typography.caption,
    color: colors.textTertiary,
    marginBottom: spacing.sm,
  },
  chartContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 60,
    paddingTop: spacing.sm,
  },
  barWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  bar: {
    width: 20,
    borderRadius: 4,
    marginBottom: spacing.xs,
  },
  dayLabel: {
    fontSize: 10,
    color: colors.textTertiary,
    fontWeight: '500',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  infoIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: {
    ...typography.body,
    color: colors.textSecondary,
    flex: 1,
  },
  infoHighlight: {
    fontWeight: '600',
    color: colors.textPrimary,
  },
});
