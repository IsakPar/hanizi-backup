/**
 * StoriesScreen - Premium Redesign
 *
 * Immersive story browsing with elegant card design.
 * Cultural aesthetic with vertical Chinese elements.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Dimensions,
} from 'react-native';
import { Search, X, Sparkles, ChevronRight, Headphones, Download } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { SealBadge } from '../components/SealBadge';
import { HSKSelector } from '../components/shared/HSKSelector';
import { BrushDivider } from '../components/BrushStroke';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

const SCREEN_WIDTH = Dimensions.get('window').width;
const STORY_CARD_WIDTH = 140;
const STORY_CARD_HEIGHT = 180;

const STORY_COLORS = [
  { bg: ['#C23A3A', '#E85D5D'], accent: colors.vermilion },
  { bg: ['#1D7A5F', '#2A9D7A'], accent: colors.jade },
  { bg: ['#B8860B', '#D4A84B'], accent: colors.gold },
  { bg: ['#1C1917', '#44403C'], accent: colors.ink },
  { bg: ['#7C3AED', '#A78BFA'], accent: '#7C3AED' },
];

const FEATURED_STORIES = [
  { id: '1', title: 'The Lost Lantern', subtitle: '', level: 'HSK 1', duration: '5 min', colorIndex: 0, featured: true },
  { id: '2', title: 'Market Day', subtitle: '', level: 'HSK 1', duration: '4 min', colorIndex: 1 },
  { id: '3', title: 'Tea House Tales', subtitle: '', level: 'HSK 2', duration: '8 min', colorIndex: 2 },
  { id: '4', title: 'Mountain Journey', subtitle: '', level: 'HSK 2', duration: '6 min', colorIndex: 3 },
];

const SERIES = [
  { id: 's1', title: 'Daily Life in Beijing', episodes: 8, color: colors.vermilion },
  { id: 's2', title: 'Chinese Festivals', episodes: 12, color: colors.jade },
  { id: 's3', title: 'Business Chinese', episodes: 6, color: colors.gold },
];

const DOWNLOADS = [
  { id: 'd1', title: 'First Day at School', level: 'HSK 1', colorIndex: 4 },
  { id: 'd2', title: 'Making Friends', level: 'HSK 1', colorIndex: 0 },
];

interface StoryCardProps {
  title: string;
  subtitle?: string;
  level: string;
  duration?: string;
  colorIndex: number;
  featured?: boolean;
  downloaded?: boolean;
  onPress: () => void;
}

function StoryCard({
  title,
  level,
  duration,
  colorIndex,
  featured,
  downloaded,
  onPress,
}: StoryCardProps) {
  const colorSet = STORY_COLORS[colorIndex % STORY_COLORS.length];

  return (
    <TouchableOpacity activeOpacity={0.8} onPress={onPress} style={styles.storyCard}>
      <LinearGradient
        colors={colorSet.bg as [string, string]}
        style={styles.storyGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        {featured && (
          <View style={styles.featuredBadge}>
            <Text style={styles.featuredText}>Featured</Text>
          </View>
        )}
        {downloaded && (
          <View style={styles.downloadedIcon}>
            <Download size={14} color="#FFFFFF" />
          </View>
        )}
        <View style={styles.storyContent}>
          <Text style={styles.storyTitle} numberOfLines={2}>{title}</Text>
          <View style={styles.storyMeta}>
            <Text style={styles.storyLevel}>{level}</Text>
            {duration && <Text style={styles.storyDuration}>{duration}</Text>}
          </View>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

export default function StoriesScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentLevel, setCurrentLevel] = useState(1);

  return (
    <ScreenWrapper>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Stories</Text>
            <Text style={styles.subtitle}>Immerse yourself</Text>
          </View>
          <HSKSelector
            currentLevel={currentLevel}
            onLevelChange={setCurrentLevel}
          />
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Search size={20} color={colors.textTertiary} />
          <TextInput
            placeholder="Search stories..."
            placeholderTextColor={colors.textTertiary}
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Recommendations Button */}
        <TouchableOpacity style={styles.recsButton} activeOpacity={0.7}>
          <Sparkles size={18} color={colors.vermilion} />
          <Text style={styles.recsText}>Get Personalized Recommendations</Text>
          <ChevronRight size={18} color={colors.vermilion} />
        </TouchableOpacity>

        {/* My Downloads */}
        {DOWNLOADS.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <Headphones size={18} color={colors.textSecondary} />
                <Text style={styles.sectionTitle}>My Downloads</Text>
              </View>
              <TouchableOpacity>
                <Text style={styles.seeAll}>Manage</Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalScroll}
            >
              {DOWNLOADS.map((story) => (
                <StoryCard
                  key={story.id}
                  title={story.title}
                  level={story.level}
                  colorIndex={story.colorIndex}
                  downloaded
                  onPress={() => {}}
                />
              ))}
            </ScrollView>
          </View>
        )}

        {/* Featured Stories */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Featured</Text>
            <TouchableOpacity>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalScroll}
          >
            {FEATURED_STORIES.map((story) => (
              <StoryCard
                key={story.id}
                title={story.title}
                level={story.level}
                duration={story.duration}
                colorIndex={story.colorIndex}
                featured={story.featured}
                onPress={() => {}}
              />
            ))}
          </ScrollView>
        </View>

        {/* Series */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Series</Text>
            <TouchableOpacity>
              <Text style={styles.seeAll}>Browse</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.seriesContainer}>
            {SERIES.map((series) => (
              <TouchableOpacity key={series.id} style={styles.seriesCard} activeOpacity={0.7}>
                <View style={[styles.seriesIcon, { backgroundColor: series.color + '15' }]}>
                  <Headphones size={20} color={series.color} />
                </View>
                <View style={styles.seriesInfo}>
                  <Text style={styles.seriesTitle}>{series.title}</Text>
                  <Text style={styles.seriesEpisodes}>{series.episodes} episodes</Text>
                </View>
                <ChevronRight size={20} color={colors.textTertiary} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 120,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.h1,
  },
  subtitle: {
    ...typography.secondary,
    marginTop: spacing.xs,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    marginHorizontal: spacing.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
    ...shadows.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.textPrimary,
  },
  recsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    marginHorizontal: spacing.xl,
    marginTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.vermilion + '30',
    gap: spacing.sm,
    ...shadows.sm,
  },
  recsText: {
    flex: 1,
    ...typography.bodyMedium,
    color: colors.vermilion,
  },
  section: {
    marginTop: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.h3,
  },
  seeAll: {
    ...typography.caption,
    color: colors.vermilion,
    fontWeight: '600',
  },
  horizontalScroll: {
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  storyCard: {
    width: STORY_CARD_WIDTH,
    height: STORY_CARD_HEIGHT,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    ...shadows.md,
  },
  storyGradient: {
    flex: 1,
    padding: spacing.md,
    justifyContent: 'flex-end',
  },
  featuredBadge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  featuredText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  downloadedIcon: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.3)',
    padding: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  storyContent: {
    gap: spacing.xs,
  },
  storyTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
  },
  storyMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  storyLevel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
    fontWeight: '500',
  },
  storyDuration: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 11,
  },
  seriesContainer: {
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  seriesCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  seriesIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  seriesInfo: {
    flex: 1,
  },
  seriesTitle: {
    ...typography.bodyMedium,
  },
  seriesEpisodes: {
    ...typography.caption,
    marginTop: 2,
  },
});
