/**
 * ProfileScreen - Premium Redesign
 *
 * User analytics with elegant, contemplative design.
 * Seal stamp avatar, ink-wash stats, brush-stroke accents.
 * Now powered by Smart Layer metrics!
 */

import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, RefreshControl, ActivityIndicator, Image, Linking } from 'react-native';
import { Settings, ChevronRight, Flame, BookOpen, Target, Brain, TrendingUp, AlertTriangle, Zap } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { InkCard } from '../components/InkCard';
import { SealStamp, SealBadge } from '../components/SealBadge';
import { BrushProgress, BrushDivider } from '../components/BrushStroke';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';
import { useProfileStats } from '../hooks/useProfileStats';
import { useXP } from '../hooks/useXP';
import { MonthlyWrapCard, PastSummariesCard, ProfileSettingsModal, loadProfileSettings, DeleteAccountModal, LegalModal } from '../components/profile';
import { useAuth } from '../context/AuthContext';
import { getFullVersionString } from '../utils/appVersion';
import { useOnboarding } from '../context/OnboardingContext';
import { useElementMeasure, createMeasureGetter } from '../hooks/useElementMeasure';
import { ScreenOnboarding, type OnboardingStep } from '../components/onboarding';
import { getMockProfileStats, MOCK_HEATMAP } from '../data/mockProfileData';

// Helper to check if avatar is an image URI
const isImageUri = (val: string) => val.startsWith('file://') || val.startsWith('content://') || val.startsWith('http');

const MENU_ITEMS = [
  { id: 'subscription', label: 'Subscription', icon: '💎' },
  { id: 'settings', label: 'App Settings', icon: '⚙️' },
  { id: 'help', label: 'Help & Support', icon: '❓' },
  { id: 'privacy', label: 'Privacy Policy', icon: '🔒' },
  { id: 'terms', label: 'Terms of Service', icon: '📜' },
  { id: 'logout', label: 'Log Out', icon: '👋' },
];

// Separate dangerous action - always at the very bottom
const DELETE_ACCOUNT_ITEM = { id: 'delete', label: 'Delete Account', icon: '🗑️', destructive: true };

// HSK word counts for progress calculation
const HSK_WORD_COUNTS: Record<number, number> = {
  1: 150, 2: 150, 3: 300, 4: 600, 5: 1300, 6: 2500,
};

// Convert activity data to heatmap format (last 18 weeks)
// Uses weightedScore for intensity (0 = white, 100+ = bright red)
function activityToHeatmap(activity: Array<{ date: string; weightedScore?: number; eventCount: number }>): number[][] {
  const today = new Date();
  const heatmap: number[][] = [];

  // Create a map of date -> weightedScore for quick lookup
  // Fall back to eventCount if weightedScore not available (backwards compat)
  const activityMap = new Map(activity.map(a => [a.date, a.weightedScore ?? a.eventCount]));

  // Generate 18 weeks of data (126 days)
  for (let week = 17; week >= 0; week--) {
    const weekData: number[] = [];
    for (let day = 0; day < 7; day++) {
      const date = new Date(today);
      date.setDate(date.getDate() - (week * 7 + (6 - day)));
      const dateStr = date.toISOString().split('T')[0];
      const score = activityMap.get(dateStr) ?? 0;

      // Convert weighted score to intensity (0-4)
      // 0 = no activity, 1 = light (1-10), 2 = medium (11-30), 3 = good (31-60), 4 = great (60+)
      let intensity: number;
      if (score === 0) intensity = 0;
      else if (score <= 10) intensity = 1;
      else if (score <= 30) intensity = 2;
      else if (score <= 60) intensity = 3;
      else intensity = 4;
      
      weekData.push(intensity);
    }
    heatmap.push(weekData);
  }

  return heatmap;
}

export default function ProfileScreen() {
  const realStats = useProfileStats();
  const { totalXP } = useXP();
  const { user, deleteAccount, signOut } = useAuth();
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Profile settings state (name and avatar only - HSK level comes from stats)
  const [userName, setUserName] = useState('Learner');
  const [userAvatar, setUserAvatar] = useState('🧑‍🎓');
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [legalModalVisible, setLegalModalVisible] = useState(false);
  const [legalModalType, setLegalModalType] = useState<'privacy' | 'terms'>('privacy');
  
  // Onboarding
  const { isScreenOnboarded, markProfileMockShown, state: onboardingState } = useOnboarding();
  const showOnboarding = !isScreenOnboarded('profile');
  
  // Element measurement for onboarding
  const { setRef, measureSync } = useElementMeasure();
  const scrollViewRef = useRef<ScrollView>(null);
  
  // Use mock data during onboarding for impressive demo
  const mockStats = useMemo(() => getMockProfileStats(), []);
  const stats = showOnboarding ? { ...realStats, ...mockStats } as typeof realStats : realStats;

  // Load profile settings on mount
  useEffect(() => {
    const loadSettings = async () => {
      const settings = await loadProfileSettings();
      setUserName(settings.name);
      setUserAvatar(settings.avatar);
    };
    loadSettings();
  }, []);

  // Load monthly wrap on mount
  useEffect(() => {
    realStats.loadMonthlyWrap();
  }, []);
  
  // Onboarding steps
  const onboardingSteps: OnboardingStep[] = useMemo(() => [
    {
      id: 'header',
      title: 'Your Profile',
      description: 'This is your learning dashboard. Track your journey and see how far you\'ve come!',
      icon: '👤',
      getTarget: createMeasureGetter(measureSync, 'header'),
    },
    {
      id: 'hero-stats',
      title: 'Stats at a Glance',
      description: 'See your streak, total words learned, and retention rate. These update as you practice!',
      icon: '📊',
      getTarget: createMeasureGetter(measureSync, 'heroStats'),
    },
    {
      id: 'hsk-progress',
      title: 'Level Progress',
      description: 'Track your journey through HSK levels. As you master words, your progress fills up!',
      icon: '📈',
      getTarget: createMeasureGetter(measureSync, 'hskProgress'),
      onShow: () => {
        scrollViewRef.current?.scrollTo({ y: 200, animated: true });
      },
    },
    {
      id: 'activity',
      title: 'Your Activity',
      description: 'Every practice session adds a mark here. Build consistency and watch your activity grow!',
      icon: '🔥',
      getTarget: createMeasureGetter(measureSync, 'activity'),
      onShow: () => {
        scrollViewRef.current?.scrollTo({ y: 600, animated: true });
      },
    },
    {
      id: 'monthly-wrap',
      title: 'Monthly Insights',
      description: 'At the end of each month, get a personalized summary of your achievements and progress!',
      icon: '🎁',
      getTarget: createMeasureGetter(measureSync, 'monthlyWrap'),
      onShow: () => {
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      },
    },
  ], [measureSync]);

  // Handle profile settings save (HSK level is passed through but not stored locally)
  const handleProfileSave = useCallback((name: string, avatar: string, _hskLevel: number) => {
    setUserName(name);
    setUserAvatar(avatar);
  }, []);

  // Handle menu item press
  const handleMenuPress = useCallback((itemId: string) => {
    switch (itemId) {
      case 'logout':
        signOut();
        break;
      case 'delete':
        setDeleteModalVisible(true);
        break;
      case 'privacy':
        setLegalModalType('privacy');
        setLegalModalVisible(true);
        break;
      case 'terms':
        setLegalModalType('terms');
        setLegalModalVisible(true);
        break;
      case 'help':
        // TODO: Could open in-app help or external support
        Linking.openURL('mailto:support@polymasterlabs.com');
        break;
      case 'subscription':
        // TODO: Navigate to PaywallScreen or manage subscription
        console.log('[Profile] Open subscription management');
        break;
      case 'settings':
        setSettingsModalVisible(true);
        break;
      default:
        console.log('[Profile] Menu item pressed:', itemId);
    }
  }, [signOut]);

  // Handle delete account confirmation
  const handleDeleteAccount = useCallback(async () => {
    await deleteAccount();
    // After deletion, the AuthContext will clear state and app will show auth screen
  }, [deleteAccount]);

  // Pull-to-refresh handler
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await stats.refresh();
    setIsRefreshing(false);
  };

  // Convert activity to heatmap
  const heatmapData = useMemo(() => activityToHeatmap(stats.activity), [stats.activity]);

  // Calculate HSK progress percentage
  const hskProgress = useMemo(() => {
    const wordsForLevel = HSK_WORD_COUNTS[stats.currentLevel] ?? 150;
    // Use mastery data to calculate progress
    const learnedAtLevel = stats.totalWords - stats.mastery.assumedMastered;
    return Math.min(100, Math.round((learnedAtLevel / wordsForLevel) * 100));
  }, [stats.totalWords, stats.currentLevel, stats.mastery.assumedMastered]);

  // Get weak words for display (from gap words or confusion pairs)
  const weakWords = useMemo(() => {
    // Prioritize gap words, then confusion pairs
    const words: Array<{ hanzi: string; strength: number }> = [];

    // Add gap words (these are critical)
    stats.mastery.gapWords.slice(0, 3).forEach(id => {
      words.push({ hanzi: id, strength: 15 });
    });

    // Add confusion pairs
    stats.confusionPairs.slice(0, 5 - words.length).forEach(pair => {
      if (!words.find(w => w.hanzi === pair.targetId)) {
        words.push({ hanzi: pair.targetId, strength: 25 + Math.random() * 20 });
      }
    });

    return words.slice(0, 5);
  }, [stats.mastery.gapWords, stats.confusionPairs]);

  // Loading state
  if (stats.isLoading) {
    return (
      <ScreenWrapper>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.vermilion} />
          <Text style={styles.loadingText}>Loading your progress...</Text>
        </View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper>
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.vermilion}
          />
        }
      >
        {/* Header with Avatar */}
        <Animated.View ref={setRef('header')} entering={FadeIn.duration(300)} style={styles.header}>
          <View style={styles.avatarSection}>
            {isImageUri(userAvatar) ? (
              <View style={styles.avatarImageContainer}>
                <Image source={{ uri: userAvatar }} style={styles.avatarImage} />
              </View>
            ) : (
              <SealStamp size={80} variant="vermilion">
                <Text style={styles.avatarEmoji}>{userAvatar}</Text>
              </SealStamp>
            )}
            <TouchableOpacity
              style={styles.settingsBtn}
              onPress={() => setSettingsModalVisible(true)}
            >
              <Settings size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <Text style={styles.name}>{userName}</Text>
          <SealBadge label={`HSK ${stats.currentLevel} Learner`} variant="subtle" size="md" />
        </Animated.View>

        {/* Monthly Wrapped Card */}
        <View ref={setRef('monthlyWrap')}>
          <MonthlyWrapCard
            wrap={stats.monthlyWrap}
            isLoading={stats.isLoadingWrap}
            onLoadWrap={stats.loadMonthlyWrap}
            userName={userName}
            trends={stats.trends}
            personalRecords={stats.personalRecords}
            onLoadInsights={stats.loadInsights}
          />
        </View>

        {/* Past Summaries Card */}
        <PastSummariesCard
          activeMonths={stats.activeMonths}
          loadActiveMonths={stats.loadActiveMonths}
          getPastMonthStats={stats.getPastMonthStats}
          userName={userName}
        />

        {/* Hero Stats Row */}
        <Animated.View ref={setRef('heroStats')} entering={FadeInDown.delay(100).duration(300)} style={styles.heroStatsRow}>
          <View style={styles.heroStatItem}>
            <View style={[styles.heroStatIcon, { backgroundColor: colors.vermilion + '10' }]}>
              <Flame size={20} color={colors.vermilion} />
            </View>
            <Text style={[styles.heroStatValue, { color: colors.vermilion }]}>{stats.streak.current}</Text>
            <Text style={styles.heroStatLabel}>Streak</Text>
          </View>
          <View style={styles.heroStatDivider} />
          <View style={styles.heroStatItem}>
            <View style={[styles.heroStatIcon, { backgroundColor: colors.jade + '10' }]}>
              <BookOpen size={20} color={colors.jade} />
            </View>
            <Text style={[styles.heroStatValue, { color: colors.jade }]}>{stats.totalWords}</Text>
            <Text style={styles.heroStatLabel}>Words</Text>
          </View>
          <View style={styles.heroStatDivider} />
          <View style={styles.heroStatItem}>
            <View style={[styles.heroStatIcon, { backgroundColor: colors.gold + '10' }]}>
              <Zap size={20} color={colors.gold} />
            </View>
            <Text style={[styles.heroStatValue, { color: colors.gold }]}>{totalXP.toLocaleString()}</Text>
            <Text style={styles.heroStatLabel}>XP</Text>
          </View>
          <View style={styles.heroStatDivider} />
          <View style={styles.heroStatItem}>
            <View style={[styles.heroStatIcon, { backgroundColor: colors.textSecondary + '10' }]}>
              <Target size={20} color={colors.textSecondary} />
            </View>
            <Text style={[styles.heroStatValue, { color: colors.textSecondary }]}>{stats.retention}%</Text>
            <Text style={styles.heroStatLabel}>Retention</Text>
          </View>
        </Animated.View>

        {/* HSK Progress */}
        <Animated.View ref={setRef('hskProgress')} entering={FadeInDown.delay(200).duration(300)}>
          <InkCard padding="xl" style={styles.section}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressTitle}>HSK {stats.currentLevel} Progress</Text>
              <Text style={styles.progressPercent}>{hskProgress}%</Text>
            </View>
            <BrushProgress progress={hskProgress} height={8} variant="vermilion" />
            <Text style={styles.progressSubtext}>
              {stats.totalWords} words learned • {stats.mastery.assumedMastered} mastered from previous levels
            </Text>
          </InkCard>
        </Animated.View>

        {/* Memory Health */}
        <Animated.View entering={FadeInDown.delay(300).duration(300)} style={styles.section}>
          <Text style={styles.sectionTitle}>Memory Health</Text>
          <InkCard padding="lg">
            <View style={styles.memoryRow}>
              <View style={styles.memoryItem}>
                <Brain size={18} color={colors.jade} />
                <Text style={styles.memoryValue}>{stats.retention}%</Text>
                <Text style={styles.memoryLabel}>Retention</Text>
              </View>
              <View style={styles.memoryDivider} />
              <View style={styles.memoryItem}>
                <TrendingUp size={18} color={colors.gold} />
                <Text style={styles.memoryValue}>{stats.dueCount}</Text>
                <Text style={styles.memoryLabel}>Due Today</Text>
              </View>
              <View style={styles.memoryDivider} />
              <View style={styles.memoryItem}>
                <Target size={18} color={colors.vermilion} />
                <Text style={styles.memoryValue}>{stats.buckets.critical}</Text>
                <Text style={styles.memoryLabel}>Critical</Text>
              </View>
            </View>
          </InkCard>
        </Animated.View>

        {/* Gap Words Alert */}
        {stats.mastery.totalGaps > 0 && (
          <Animated.View entering={FadeInDown.delay(350).duration(300)} style={styles.section}>
            <InkCard padding="md" variant="vermilion">
              <View style={styles.gapAlert}>
                <AlertTriangle size={18} color={colors.vermilion} />
                <Text style={styles.gapAlertText}>
                  {stats.mastery.totalGaps} gap word{stats.mastery.totalGaps > 1 ? 's' : ''} detected
                </Text>
                <TouchableOpacity>
                  <Text style={styles.gapAlertAction}>Review</Text>
                </TouchableOpacity>
              </View>
            </InkCard>
          </Animated.View>
        )}

        {/* Weak Words / Needs Review */}
        {weakWords.length > 0 && (
          <Animated.View entering={FadeInDown.delay(400).duration(300)} style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Needs Review</Text>
              <TouchableOpacity>
                <SealBadge label="Practice" variant="vermilion" size="sm" />
              </TouchableOpacity>
            </View>
            <InkCard padding="lg" variant="vermilion">
              <View style={styles.weakWordsGrid}>
                {weakWords.map((word, index) => (
                  <View key={index} style={styles.weakWordItem}>
                    <Text style={styles.weakWordHanzi}>{word.hanzi}</Text>
                    <View style={styles.strengthBar}>
                      <View style={[styles.strengthFill, { width: `${Math.round(word.strength)}%` }]} />
                    </View>
                  </View>
                ))}
              </View>
            </InkCard>
          </Animated.View>
        )}

        {/* Confusion Pairs */}
        {stats.confusionPairs.length > 0 && (
          <Animated.View entering={FadeInDown.delay(450).duration(300)} style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Often Confused</Text>
              <TouchableOpacity>
                <SealBadge label="Practice" variant="gold" size="sm" />
              </TouchableOpacity>
            </View>
            <InkCard padding="lg">
              <View style={styles.confusionList}>
                {stats.confusionPairs.slice(0, 3).map((pair, index) => (
                  <View key={index} style={styles.confusionItem}>
                    <Text style={styles.confusionPair}>
                      {pair.targetId} ↔ {pair.confusedWithId}
                    </Text>
                    <Text style={styles.confusionCount}>{pair.count}x</Text>
                  </View>
                ))}
              </View>
            </InkCard>
          </Animated.View>
        )}

        {/* Activity Heatmap */}
        <Animated.View ref={setRef('activity')} entering={FadeInDown.delay(500).duration(300)} style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Activity</Text>
            {stats.streak.current > 0 && (
              <View style={styles.streakBadge}>
                <Flame size={14} color={colors.vermilion} />
                <Text style={styles.streakText}>{stats.streak.current} day streak</Text>
              </View>
            )}
          </View>
          <InkCard padding="lg">
            <View style={styles.heatmapContainer}>
              {heatmapData.map((week: number[], weekIndex: number) => (
                <View key={weekIndex} style={styles.heatmapWeek}>
                  {week.map((intensity: number, dayIndex: number) => (
                    <View
                      key={dayIndex}
                      style={[
                        styles.heatmapCell,
                        {
                          backgroundColor: 
                            intensity === 0 ? colors.surfaceTertiary :
                            intensity === 1 ? colors.vermilion + '25' :
                            intensity === 2 ? colors.vermilion + '50' :
                            intensity === 3 ? colors.vermilion + '80' :
                            colors.vermilion, // intensity 4 = full bright
                        },
                      ]}
                    />
                  ))}
                </View>
              ))}
            </View>
            <View style={styles.heatmapLegend}>
              <Text style={styles.legendText}>Less</Text>
              {[0, 1, 2, 3].map((i) => (
                <View
                  key={i}
                  style={[
                    styles.legendCell,
                    {
                      backgroundColor: i === 0
                        ? colors.surfaceTertiary
                        : i === 1
                          ? colors.vermilion + '30'
                          : i === 2
                            ? colors.vermilion + '60'
                            : colors.vermilion,
                    },
                  ]}
                />
              ))}
              <Text style={styles.legendText}>More</Text>
            </View>
          </InkCard>
        </Animated.View>

        <BrushDivider variant="light" style={styles.divider} />

        {/* Menu */}
        <View style={styles.menuContainer}>
          {MENU_ITEMS.map((item, index) => (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.menuItem,
                index === MENU_ITEMS.length - 1 && { borderBottomWidth: 0 },
              ]}
              activeOpacity={0.7}
              onPress={() => handleMenuPress(item.id)}
            >
              <Text style={styles.menuIcon}>{item.icon}</Text>
              <Text style={styles.menuLabel}>{item.label}</Text>
              <ChevronRight size={18} color={colors.textTertiary} />
            </TouchableOpacity>
          ))}
        </View>

        {/* Delete Account - Separate, at the very bottom */}
        <TouchableOpacity
          style={styles.deleteAccountButton}
          activeOpacity={0.7}
          onPress={() => handleMenuPress(DELETE_ACCOUNT_ITEM.id)}
        >
          <Text style={styles.deleteAccountText}>{DELETE_ACCOUNT_ITEM.label}</Text>
        </TouchableOpacity>

        {/* App Version */}
        <Text style={styles.versionText}>
          HanziMaster v{getFullVersionString()}
        </Text>
      </ScrollView>

      {/* Profile Settings Modal */}
      <ProfileSettingsModal
        visible={settingsModalVisible}
        onClose={() => setSettingsModalVisible(false)}
        currentName={userName}
        currentAvatar={userAvatar}
        currentHskLevel={stats.currentLevel}
        onSave={handleProfileSave}
      />

      {/* Delete Account Modal */}
      <DeleteAccountModal
        visible={deleteModalVisible}
        onClose={() => setDeleteModalVisible(false)}
        onConfirm={handleDeleteAccount}
        isGuest={user?.isAnonymous ?? true}
        userEmail={user?.email}
      />

      {/* Legal Modal (Privacy Policy / Terms of Service) */}
      <LegalModal
        visible={legalModalVisible}
        type={legalModalType}
        onClose={() => setLegalModalVisible(false)}
      />
      
      {/* Contextual Onboarding */}
      {showOnboarding && (
        <ScreenOnboarding
          screenName="profile"
          steps={onboardingSteps}
          scrollViewRef={scrollViewRef}
        />
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 120,
  },
  header: {
    alignItems: 'center',
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  avatarSection: {
    position: 'relative',
    marginBottom: spacing.md,
  },
  avatarEmoji: {
    fontSize: 36,
  },
  avatarImageContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: colors.vermilion,
    ...shadows.md,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  settingsBtn: {
    position: 'absolute',
    top: -4,
    right: -16,
    backgroundColor: colors.surface,
    padding: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  name: {
    ...typography.h2,
    marginBottom: spacing.sm,
  },
  heroStatsRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    marginHorizontal: spacing.xl,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.md,
  },
  heroStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  heroStatIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  heroStatValue: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  heroStatLabel: {
    ...typography.caption,
  },
  heroStatDivider: {
    width: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm,
  },
  section: {
    marginTop: spacing.xl,
    paddingHorizontal: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
    marginBottom: spacing.md,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  progressTitle: {
    ...typography.bodyMedium,
  },
  progressPercent: {
    ...typography.h3,
    color: colors.vermilion,
  },
  progressSubtext: {
    ...typography.caption,
    marginTop: spacing.md,
  },
  memoryRow: {
    flexDirection: 'row',
  },
  memoryItem: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.sm,
  },
  memoryValue: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  memoryLabel: {
    ...typography.caption,
  },
  memoryDivider: {
    width: 1,
    backgroundColor: colors.border,
    marginHorizontal: spacing.md,
  },
  weakWordsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  weakWordItem: {
    alignItems: 'center',
    width: 56,
  },
  weakWordHanzi: {
    fontSize: 28,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  strengthBar: {
    width: 40,
    height: 3,
    backgroundColor: colors.surfaceTertiary,
    borderRadius: 2,
    overflow: 'hidden',
  },
  strengthFill: {
    height: '100%',
    backgroundColor: colors.vermilion,
    borderRadius: 2,
  },
  heatmapContainer: {
    flexDirection: 'row',
    gap: 3,
    justifyContent: 'center',
  },
  heatmapWeek: {
    gap: 3,
  },
  heatmapCell: {
    width: 12,
    height: 12,
    borderRadius: 2,
  },
  heatmapLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  legendCell: {
    width: 12,
    height: 12,
    borderRadius: 2,
  },
  legendText: {
    ...typography.captionSmall,
    color: colors.textTertiary,
    marginHorizontal: spacing.xs,
  },
  divider: {
    marginHorizontal: spacing.xl,
  },
  menuContainer: {
    marginHorizontal: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadows.sm,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  menuIcon: {
    fontSize: 20,
    marginRight: spacing.md,
  },
  menuLabel: {
    ...typography.body,
    flex: 1,
  },
  // Loading state
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  loadingText: {
    ...typography.secondary,
    color: colors.textSecondary,
  },
  // Gap alert
  gapAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  gapAlertText: {
    ...typography.bodyMedium,
    color: colors.vermilion,
    flex: 1,
  },
  gapAlertAction: {
    ...typography.bodyMedium,
    color: colors.vermilion,
    textDecorationLine: 'underline',
  },
  // Confusion pairs
  confusionList: {
    gap: spacing.md,
  },
  confusionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  confusionPair: {
    fontSize: 20,
    color: colors.textPrimary,
  },
  confusionCount: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  // Streak badge
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.vermilion + '10',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.full,
  },
  streakText: {
    ...typography.captionSmall,
    color: colors.vermilion,
    fontWeight: '600',
  },
  // Delete account button - separate from menu, at very bottom
  deleteAccountButton: {
    marginHorizontal: spacing.xl,
    marginTop: spacing.xl,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  deleteAccountText: {
    ...typography.secondary,
    color: colors.textTertiary,
    textDecorationLine: 'underline',
  },
  versionText: {
    ...typography.caption,
    color: colors.textTertiary,
    textAlign: 'center',
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
});
