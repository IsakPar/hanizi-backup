/**
 * StoriesScreen - Premium Redesign
 *
 * Immersive story browsing with elegant card design.
 * Cultural aesthetic with vertical Chinese elements.
 */

import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Dimensions,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Search, X, Sparkles, ChevronRight, Headphones, Download } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { SealBadge } from '../components/SealBadge';
import { HSKSelector } from '../components/shared/HSKSelector';
import { BrushDivider } from '../components/BrushStroke';
import { useOnboarding } from '../context/OnboardingContext';
import { useElementMeasure, createMeasureGetter } from '../hooks/useElementMeasure';
import { ScreenOnboarding, type OnboardingStep } from '../components/onboarding';
import { useUsageGate } from '../hooks/useUsageGate';
import { UsageLimitModal } from '../components/paywall';
import {
  getShowcase,
  getCachedCatalog,
  setCachedCatalog,
  getAllStoredStories,
  type ShowcaseSection,
  type StoryCatalogItem,
  type StoredStory,
} from '../services/stories';
import {
  useStoryRecommendations,
  formatComprehension,
  getComprehensionMessage,
  getTierColor,
  type RecommendedStory,
} from '../hooks/useStoryRecommendations';
import StoryPlayerScreen from './StoryPlayerScreen';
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

interface StoryCardProps {
  title: string;
  subtitle?: string;
  level: string;
  duration?: string;
  colorIndex: number;
  featured?: boolean;
  downloaded?: boolean;
  comprehension?: number;
  unknownCount?: number;
  onPress: () => void;
}

function StoryCard({
  title,
  level,
  duration,
  colorIndex,
  featured,
  downloaded,
  comprehension,
  unknownCount,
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
        {comprehension !== undefined && (
          <View style={[styles.comprehensionBadge, { backgroundColor: getTierColor(comprehension) }]}>
            <Text style={styles.comprehensionText}>{formatComprehension(comprehension)}</Text>
          </View>
        )}
        <View style={styles.storyContent}>
          <Text style={styles.storyTitle} numberOfLines={2}>{title}</Text>
          <View style={styles.storyMeta}>
            <Text style={styles.storyLevel}>{level}</Text>
            {duration && <Text style={styles.storyDuration}>{duration}</Text>}
          </View>
          {unknownCount !== undefined && unknownCount > 0 && (
            <Text style={styles.unknownWordsText}>
              {unknownCount} new word{unknownCount > 1 ? 's' : ''}
            </Text>
          )}
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

export default function StoriesScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentLevel, setCurrentLevel] = useState(1);
  const [showRecommendations, setShowRecommendations] = useState(false);
  
  // API state
  const [sections, setSections] = useState<ShowcaseSection[]>([]);
  const [downloads, setDownloads] = useState<StoredStory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Personalized recommendations
  const {
    recommendations,
    isLoading: recsLoading,
    error: recsError,
    refresh: refreshRecs,
    knownWordCount,
  } = useStoryRecommendations(currentLevel, 'story');
  
  // Story player modal
  const [selectedStory, setSelectedStory] = useState<{ id: string; title: string } | null>(null);
  
  // Onboarding
  const { isScreenOnboarded } = useOnboarding();
  const showOnboarding = !isScreenOnboarded('stories');
  
  // Usage gate for freemium limits
  const { 
    checkAndUse, 
    remaining, 
    limit, 
    isPremium,
    showLimitModal, 
    setShowLimitModal 
  } = useUsageGate('stories');
  
  // Element measurement for onboarding
  const { setRef, measureSync } = useElementMeasure();
  const scrollViewRef = useRef<ScrollView>(null);
  
  // Fetch showcase on mount and when level changes
  useEffect(() => {
    loadShowcase();
    loadDownloads();
  }, [currentLevel]);
  
  const loadShowcase = useCallback(async () => {
    try {
      // Check cache first
      const cached = await getCachedCatalog(currentLevel);
      if (cached) {
        setSections(cached);
        setIsLoading(false);
      }
      
      // Fetch fresh data
      const response = await getShowcase(currentLevel);
      setSections(response.sections);
      await setCachedCatalog(response.sections, currentLevel);
    } catch (err) {
      if (__DEV__) console.error('[Stories] Failed to load showcase:', err);
    } finally {
      setIsLoading(false);
    }
  }, [currentLevel]);
  
  const loadDownloads = useCallback(async () => {
    try {
      const stored = await getAllStoredStories();
      setDownloads(stored);
    } catch (err) {
      if (__DEV__) console.error('[Stories] Failed to load downloads:', err);
    }
  }, []);
  
  // Handle story press - check usage before playing
  const handleStoryPress = useCallback(async (storyId: string, storyTitle?: string) => {
    // Check if user has remaining usage
    const allowed = await checkAndUse();
    if (!allowed) {
      // Modal will be shown automatically by the hook
      return;
    }
    
    // Open story player
    setSelectedStory({ id: storyId, title: storyTitle || 'Story' });
  }, [checkAndUse]);
  
  // Handle story player exit
  const handleStoryExit = useCallback(() => {
    setSelectedStory(null);
    // Refresh downloads in case a new story was downloaded
    loadDownloads();
  }, [loadDownloads]);
  
  // Handle upgrade button press
  const handleUpgrade = useCallback(() => {
    setShowLimitModal(false);
    // TODO: Navigate to upgrade screen
    console.log('[Stories] Navigate to upgrade screen');
  }, [setShowLimitModal]);
  
  // Helper to find section by type
  const findSection = (type: string) => sections.find(s => s.type === type);
  const featuredSection = findSection('new_releases') || findSection('popular');
  const seriesSection = findSection('series');
  
  // Onboarding steps
  const onboardingSteps: OnboardingStep[] = useMemo(() => [
    {
      id: 'featured-story',
      title: 'Immersive Stories',
      description: 'Listen to engaging stories while you learn. Each story uses vocabulary at your level to reinforce what you\'ve studied.',
      icon: '📖',
      getTarget: createMeasureGetter(measureSync, 'featuredStory'),
    },
    {
      id: 'hsk-selector',
      title: 'Find Your Level',
      description: 'Filter stories by HSK level. Start with stories that match your current skills, then challenge yourself!',
      icon: '🎯',
      getTarget: createMeasureGetter(measureSync, 'hskSelector'),
    },
    {
      id: 'recommendations',
      title: 'AI Recommendations',
      description: 'Get personalized story suggestions based on your vocabulary gaps. The AI finds stories that reinforce words you\'re learning.',
      icon: '✨',
      getTarget: createMeasureGetter(measureSync, 'recommendations'),
    },
    {
      id: 'series',
      title: 'Story Collections',
      description: 'Follow characters across multiple episodes. Series help you build context and see vocabulary used naturally over time.',
      icon: '📚',
      getTarget: createMeasureGetter(measureSync, 'series'),
      onShow: () => {
        // Scroll down to show series section
        scrollViewRef.current?.scrollTo({ y: 500, animated: true });
      },
    },
  ], [measureSync]);

  return (
    <ScreenWrapper>
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Stories</Text>
            <Text style={styles.subtitle}>Immerse yourself</Text>
          </View>
          <View style={styles.headerRight}>
            {/* Usage Badge */}
            {!isPremium && (
              <View style={styles.usageBadge}>
                <Text style={styles.usageBadgeText}>{remaining}/{limit}</Text>
              </View>
            )}
            <View ref={setRef('hskSelector')}>
              <HSKSelector
                currentLevel={currentLevel}
                onLevelChange={setCurrentLevel}
              />
            </View>
          </View>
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
        <TouchableOpacity 
          ref={setRef('recommendations')}
          style={[styles.recsButton, showRecommendations && styles.recsButtonActive]} 
          activeOpacity={0.7}
          onPress={() => setShowRecommendations(!showRecommendations)}
        >
          <Sparkles size={18} color={showRecommendations ? '#FFFFFF' : colors.vermilion} />
          <Text style={[styles.recsText, showRecommendations && styles.recsTextActive]}>
            {showRecommendations 
              ? `${knownWordCount} words learned` 
              : 'Get Personalized Recommendations'}
          </Text>
          <ChevronRight 
            size={18} 
            color={showRecommendations ? '#FFFFFF' : colors.vermilion} 
            style={{ transform: [{ rotate: showRecommendations ? '90deg' : '0deg' }] }}
          />
        </TouchableOpacity>

        {/* Personalized Recommendations */}
        {showRecommendations && (
          <View style={styles.recommendationsContainer}>
            {recsLoading && (
              <View style={styles.recsLoadingContainer}>
                <ActivityIndicator size="small" color={colors.vermilion} />
                <Text style={styles.recsLoadingText}>Analyzing your vocabulary...</Text>
              </View>
            )}
            
            {recsError && (
              <View style={styles.recsErrorContainer}>
                <Text style={styles.recsErrorText}>Couldn't load recommendations</Text>
                <TouchableOpacity onPress={refreshRecs} style={styles.retryButton}>
                  <Text style={styles.retryText}>Try Again</Text>
                </TouchableOpacity>
              </View>
            )}
            
            {recommendations && !recsLoading && (
              <>
                {/* Comfort Zone - 95%+ */}
                {recommendations.comfort.items.length > 0 && (
                  <View style={styles.tierSection}>
                    <View style={styles.tierHeader}>
                      <Text style={styles.tierEmoji}>{recommendations.comfort.emoji}</Text>
                      <View>
                        <Text style={styles.tierTitle}>{recommendations.comfort.label}</Text>
                        <Text style={styles.tierDesc}>{recommendations.comfort.description}</Text>
                      </View>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalScroll}>
                      {recommendations.comfort.items.map((story, index) => (
                        <StoryCard
                          key={story.id}
                          title={story.title}
                          level={`HSK ${story.hskLevel}`}
                          colorIndex={index}
                          comprehension={story.comprehension}
                          unknownCount={story.unknownCount}
                          onPress={() => handleStoryPress(story.id, story.title)}
                        />
                      ))}
                    </ScrollView>
                  </View>
                )}
                
                {/* Challenge - 85-94% */}
                {recommendations.challenge.items.length > 0 && (
                  <View style={styles.tierSection}>
                    <View style={styles.tierHeader}>
                      <Text style={styles.tierEmoji}>{recommendations.challenge.emoji}</Text>
                      <View>
                        <Text style={styles.tierTitle}>{recommendations.challenge.label}</Text>
                        <Text style={styles.tierDesc}>{recommendations.challenge.description}</Text>
                      </View>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalScroll}>
                      {recommendations.challenge.items.map((story, index) => (
                        <StoryCard
                          key={story.id}
                          title={story.title}
                          level={`HSK ${story.hskLevel}`}
                          colorIndex={index + 2}
                          comprehension={story.comprehension}
                          unknownCount={story.unknownCount}
                          onPress={() => handleStoryPress(story.id, story.title)}
                        />
                      ))}
                    </ScrollView>
                  </View>
                )}
                
                {/* Stretch - 75-84% */}
                {recommendations.stretch.items.length > 0 && (
                  <View style={styles.tierSection}>
                    <View style={styles.tierHeader}>
                      <Text style={styles.tierEmoji}>{recommendations.stretch.emoji}</Text>
                      <View>
                        <Text style={styles.tierTitle}>{recommendations.stretch.label}</Text>
                        <Text style={styles.tierDesc}>{recommendations.stretch.description}</Text>
                      </View>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalScroll}>
                      {recommendations.stretch.items.map((story, index) => (
                        <StoryCard
                          key={story.id}
                          title={story.title}
                          level={`HSK ${story.hskLevel}`}
                          colorIndex={index + 4}
                          comprehension={story.comprehension}
                          unknownCount={story.unknownCount}
                          onPress={() => handleStoryPress(story.id, story.title)}
                        />
                      ))}
                    </ScrollView>
                  </View>
                )}
                
                {/* No recommendations */}
                {recommendations.comfort.items.length === 0 && 
                 recommendations.challenge.items.length === 0 && 
                 recommendations.stretch.items.length === 0 && (
                  <View style={styles.noRecsContainer}>
                    <Text style={styles.noRecsText}>
                      Learn more vocabulary to unlock personalized recommendations!
                    </Text>
                  </View>
                )}
              </>
            )}
          </View>
        )}

        {/* Loading State */}
        {isLoading && !showRecommendations && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.vermilion} />
          </View>
        )}

        {/* My Downloads */}
        {downloads.length > 0 && (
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
              {downloads.map((stored, index) => (
                <StoryCard
                  key={stored.id}
                  title={stored.bundle.title}
                  level={`HSK ${stored.bundle.hskLevel}`}
                  duration={`${stored.bundle.estimatedMinutes} min`}
                  colorIndex={index}
                  downloaded
                  onPress={() => handleStoryPress(stored.id, stored.bundle.title)}
                />
              ))}
            </ScrollView>
          </View>
        )}

        {/* Featured Stories */}
        {featuredSection && featuredSection.stories.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{featuredSection.title || 'Featured'}</Text>
              <TouchableOpacity>
                <Text style={styles.seeAll}>See All</Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalScroll}
            >
              {featuredSection.stories.map((story, index) => (
                <View 
                  key={story.id} 
                  ref={index === 0 ? setRef('featuredStory') : undefined}
                >
                  <StoryCard
                    title={story.title}
                    level={`HSK ${story.hskLevel}`}
                    duration={`${story.estimatedMinutes} min`}
                    colorIndex={index}
                    featured={index === 0}
                    onPress={() => handleStoryPress(story.id, story.title)}
                  />
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Series */}
        {seriesSection && seriesSection.stories.length > 0 && (
          <View ref={setRef('series')} style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Series</Text>
              <TouchableOpacity>
                <Text style={styles.seeAll}>Browse</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.seriesContainer}>
              {seriesSection.stories.map((series: any, index) => (
                <TouchableOpacity key={series.id} style={styles.seriesCard} activeOpacity={0.7}>
                  <View style={[styles.seriesIcon, { backgroundColor: STORY_COLORS[index % STORY_COLORS.length].accent + '15' }]}>
                    <Headphones size={20} color={STORY_COLORS[index % STORY_COLORS.length].accent} />
                  </View>
                  <View style={styles.seriesInfo}>
                    <Text style={styles.seriesTitle}>{series.title}</Text>
                    <Text style={styles.seriesEpisodes}>{series.totalParts || 'Multiple'} episodes</Text>
                  </View>
                  <ChevronRight size={20} color={colors.textTertiary} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Additional sections from API */}
        {sections
          .filter(s => s.type !== 'new_releases' && s.type !== 'popular' && s.type !== 'series')
          .map((section, sectionIndex) => (
            <View key={section.id} style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{section.title}</Text>
                <TouchableOpacity>
                  <Text style={styles.seeAll}>See All</Text>
                </TouchableOpacity>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalScroll}
              >
                {section.stories.map((story, index) => (
                  <StoryCard
                    key={story.id}
                    title={story.title}
                    level={`HSK ${story.hskLevel}`}
                    duration={`${story.estimatedMinutes} min`}
                    colorIndex={(sectionIndex * 3 + index) % STORY_COLORS.length}
                    onPress={() => handleStoryPress(story.id, story.title)}
                  />
                ))}
              </ScrollView>
            </View>
          ))}
      </ScrollView>
      
      {/* Contextual Onboarding */}
      {showOnboarding && (
        <ScreenOnboarding
          screenName="stories"
          steps={onboardingSteps}
          scrollViewRef={scrollViewRef}
        />
      )}
      
      {/* Usage Limit Modal */}
      <UsageLimitModal
        visible={showLimitModal}
        onClose={() => setShowLimitModal(false)}
        type="stories"
      />
      
      {/* Story Player Modal */}
      <Modal
        visible={!!selectedStory}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={handleStoryExit}
      >
        {selectedStory && (
          <StoryPlayerScreen
            storyId={selectedStory.id}
            storyTitle={selectedStory.title}
            onExit={handleStoryExit}
          />
        )}
      </Modal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 120,
  },
  loadingContainer: {
    padding: spacing.xl * 2,
    alignItems: 'center',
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
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  usageBadge: {
    backgroundColor: colors.vermilion + '15',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.vermilion + '30',
  },
  usageBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.vermilion,
    fontVariant: ['tabular-nums'],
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
  // Recommendations styles
  recsButtonActive: {
    backgroundColor: colors.vermilion,
  },
  recsTextActive: {
    color: '#FFFFFF',
  },
  recommendationsContainer: {
    marginHorizontal: spacing.xl,
    marginBottom: spacing.lg,
  },
  recsLoadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.sm,
  },
  recsLoadingText: {
    ...typography.secondary,
  },
  recsErrorContainer: {
    alignItems: 'center',
    padding: spacing.lg,
    gap: spacing.sm,
  },
  recsErrorText: {
    ...typography.secondary,
  },
  retryButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  retryText: {
    color: colors.vermilion,
    fontWeight: '500',
  },
  tierSection: {
    marginBottom: spacing.lg,
  },
  tierHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  tierEmoji: {
    fontSize: 24,
  },
  tierTitle: {
    ...typography.bodyMedium,
    fontWeight: '600',
  },
  tierDesc: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  noRecsContainer: {
    padding: spacing.lg,
    alignItems: 'center',
  },
  noRecsText: {
    ...typography.secondary,
    textAlign: 'center',
  },
  comprehensionBadge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    paddingVertical: 2,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  comprehensionText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  unknownWordsText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 10,
    marginTop: 2,
  },
});
