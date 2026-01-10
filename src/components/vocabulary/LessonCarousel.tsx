/**
 * LessonCarousel - Horizontal scrolling lesson cards
 *
 * Swipeable carousel with page indicators.
 */

import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Dimensions,
  TouchableOpacity,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Check } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BrushProgress } from '../BrushStroke';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH * 0.7;
const CARD_SPACING = spacing.md;

export interface Lesson {
  id: string;
  number: number;
  title: string;
  words: number;
  progress: number;
}

interface LessonCarouselProps {
  lessons: Lesson[];
  onPressLesson: (lesson: Lesson) => void;
  onPressSeeAll?: () => void;
  isLoading?: boolean;
}

export function LessonCarousel({ lessons, onPressLesson, onPressSeeAll, isLoading }: LessonCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffset = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffset / (CARD_WIDTH + CARD_SPACING));
    setActiveIndex(Math.max(0, Math.min(index, lessons.length - 1)));
  };

  const renderLesson = ({ item, index }: { item: Lesson; index: number }) => {
    const isCompleted = item.progress === 100;
    const isNew = item.progress === 0;

    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => onPressLesson(item)}
        style={[
          styles.cardWrapper,
          { marginLeft: index === 0 ? spacing.xl : CARD_SPACING / 2 },
          { marginRight: index === lessons.length - 1 ? spacing.xl : CARD_SPACING / 2 },
        ]}
      >
        <LinearGradient
          colors={isCompleted ? [colors.jadeSubtle, '#F0FDF9'] : ['#FFFFFF', '#FAFAF9']}
          style={styles.card}
        >
          {/* Lesson Number Badge */}
          <View style={[
            styles.numberBadge,
            isCompleted && styles.numberBadgeCompleted,
          ]}>
            {isCompleted ? (
              <Check size={16} color="#FFFFFF" />
            ) : (
              <Text style={[
                styles.numberText,
                isCompleted && styles.numberTextCompleted,
              ]}>
                {item.number}
              </Text>
            )}
          </View>

          {/* Status Tag */}
          {isNew && (
            <View style={styles.newTag}>
              <Text style={styles.newTagText}>New</Text>
            </View>
          )}

          {/* Content */}
          <View style={styles.cardContent}>
            <Text style={styles.lessonTitle} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.wordCount}>{item.words} words</Text>

            {/* Progress */}
            {!isNew && !isCompleted && (
              <View style={styles.progressContainer}>
                <BrushProgress progress={item.progress} variant="vermilion" height={4} />
                <Text style={styles.progressText}>{item.progress}%</Text>
              </View>
            )}

            {isCompleted && (
              <Text style={styles.completedText}>Completed</Text>
            )}
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  // Loading state
  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.sectionTitle}>Lessons</Text>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading lessons...</Text>
        </View>
      </View>
    );
  }

  // Empty state
  if (lessons.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.sectionTitle}>Lessons</Text>
        </View>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No lessons available</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.sectionTitle}>Lessons</Text>
        {onPressSeeAll && (
          <TouchableOpacity onPress={onPressSeeAll}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Carousel */}
      <FlatList
        ref={flatListRef}
        data={lessons}
        renderItem={renderLesson}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={CARD_WIDTH + CARD_SPACING}
        decelerationRate="fast"
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerStyle={styles.listContent}
      />

      {/* Page Indicators */}
      <View style={styles.indicators}>
        {lessons.map((_, index) => (
          <View
            key={index}
            style={[
              styles.indicator,
              index === activeIndex && styles.indicatorActive,
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
  },
  seeAll: {
    ...typography.caption,
    color: colors.vermilion,
    fontWeight: '600',
  },
  listContent: {
    paddingVertical: spacing.sm,
  },
  cardWrapper: {
    width: CARD_WIDTH,
  },
  card: {
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    minHeight: 140,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.md,
  },
  numberBadge: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.surfaceTertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberBadgeCompleted: {
    backgroundColor: colors.jade,
  },
  numberText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  numberTextCompleted: {
    color: '#FFFFFF',
  },
  newTag: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    backgroundColor: colors.vermilion,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  newTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
    textTransform: 'uppercase',
  },
  cardContent: {
    marginTop: 44,
  },
  lessonTitle: {
    ...typography.bodyMedium,
    marginBottom: spacing.xs,
  },
  wordCount: {
    ...typography.caption,
    color: colors.textTertiary,
    marginBottom: spacing.md,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  progressText: {
    ...typography.caption,
    color: colors.vermilion,
    fontWeight: '600',
    minWidth: 32,
  },
  completedText: {
    ...typography.caption,
    color: colors.jade,
    fontWeight: '600',
  },
  indicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  indicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border,
  },
  indicatorActive: {
    backgroundColor: colors.vermilion,
    width: 18,
  },
  loadingContainer: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    alignItems: 'center',
  },
  loadingText: {
    ...typography.body,
    color: colors.textTertiary,
  },
  emptyContainer: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    alignItems: 'center',
  },
  emptyText: {
    ...typography.body,
    color: colors.textTertiary,
  },
});
