/**
 * GenerationOverlay - AI Lesson Generation Loading Screen
 *
 * Beautiful animated overlay shown while AI generates a personalized lesson.
 * Features floating Chinese characters, progress stages, and smooth animations.
 * 
 * Uses AITutorContext for state - generation continues in background when user leaves.
 */

import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { colors, spacing, borderRadius, shadows } from '../../theme';
import { Bot, AlertCircle, Check, Loader, ArrowLeft } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  withSequence,
  withDelay,
  cancelAnimation,
  FadeIn,
  FadeInUp,
} from 'react-native-reanimated';
import { useAITutor } from '../../context/AITutorContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

// ═══════════════════════════════════════════════════════════════════════════
// LOADING STAGES
// ═══════════════════════════════════════════════════════════════════════════

interface LoadingStage {
  id: string;
  label: string;
  description: string;
}

const LOADING_STAGES: LoadingStage[] = [
  { id: 'analyze', label: 'Analyzing', description: 'Understanding your weak areas' },
  { id: 'context', label: 'Gathering context', description: 'Finding related vocabulary' },
  { id: 'passage', label: 'Writing passage', description: 'Crafting a reading story' },
  { id: 'exercises', label: 'Creating exercises', description: 'Building practice questions' },
  { id: 'polish', label: 'Final touches', description: 'Validating & polishing' },
];

// ═══════════════════════════════════════════════════════════════════════════
// FLOATING CHARACTER COMPONENT
// ═══════════════════════════════════════════════════════════════════════════

interface FloatingCharacterProps {
  character: string;
  delay: number;
  index: number;
  total: number;
}

function FloatingCharacter({ character, delay, index, total }: FloatingCharacterProps) {
  const translateY = useSharedValue(0);
  const translateX = useSharedValue(0);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.5);

  const angle = (index / total) * Math.PI * 2 - Math.PI / 2;
  const radius = 90;
  const baseX = Math.cos(angle) * radius;
  const baseY = Math.sin(angle) * radius;

  useEffect(() => {
    opacity.value = withDelay(delay, withTiming(1, { duration: 600 }));
    scale.value = withDelay(delay, withTiming(1, { duration: 600, easing: Easing.out(Easing.back(1.5)) }));

    translateY.value = withDelay(
      delay + 300,
      withRepeat(
        withSequence(
          withTiming(-8, { duration: 2000 + index * 200, easing: Easing.inOut(Easing.sin) }),
          withTiming(8, { duration: 2000 + index * 200, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    translateX.value = withDelay(
      delay + 500,
      withRepeat(
        withSequence(
          withTiming(-4, { duration: 2500 + index * 300, easing: Easing.inOut(Easing.sin) }),
          withTiming(4, { duration: 2500 + index * 300, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );

    return () => {
      cancelAnimation(translateY);
      cancelAnimation(translateX);
      cancelAnimation(opacity);
      cancelAnimation(scale);
    };
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: baseX + translateX.value },
      { translateY: baseY + translateY.value },
      { scale: scale.value },
    ],
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={[styles.floatingChar, animatedStyle]}>
      <View style={styles.charBubble}>
        <Text style={styles.charText}>{character}</Text>
      </View>
    </Animated.View>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// TASK CHECKLIST ITEM
// ═══════════════════════════════════════════════════════════════════════════

interface TaskItemProps {
  stage: LoadingStage;
  status: 'pending' | 'active' | 'completed';
  index: number;
}

function TaskItem({ stage, status, index }: TaskItemProps) {
  const spinValue = useSharedValue(0);

  useEffect(() => {
    if (status === 'active') {
      spinValue.value = withRepeat(
        withTiming(360, { duration: 1500, easing: Easing.linear }),
        -1
      );
    } else {
      cancelAnimation(spinValue);
      spinValue.value = 0;
    }
  }, [status]);

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spinValue.value}deg` }],
  }));

  return (
    <Animated.View
      entering={FadeInUp.delay(100 * index).duration(300)}
      style={[
        styles.taskItem,
        status === 'active' && styles.taskItemActive,
        status === 'completed' && styles.taskItemCompleted,
      ]}
    >
      <View style={styles.taskIcon}>
        {status === 'completed' ? (
          <View style={styles.checkCircle}>
            <Check size={12} color="white" strokeWidth={3} />
          </View>
        ) : status === 'active' ? (
          <Animated.View style={spinStyle}>
            <Loader size={18} color={colors.vermilion} />
          </Animated.View>
        ) : (
          <View style={styles.pendingDot} />
        )}
      </View>
      <View style={styles.taskContent}>
        <Text style={[
          styles.taskLabel,
          status === 'completed' && styles.taskLabelCompleted,
          status === 'active' && styles.taskLabelActive,
        ]}>
          {stage.label}
        </Text>
        {status === 'active' && (
          <Text style={styles.taskDescription}>{stage.description}</Text>
        )}
      </View>
    </Animated.View>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// MAIN OVERLAY COMPONENT
// ═══════════════════════════════════════════════════════════════════════════

interface GenerationOverlayProps {
  onLeave: () => void;
  onComplete: () => void;
}

export function GenerationOverlay({ onLeave, onComplete }: GenerationOverlayProps) {
  const insets = useSafeAreaInsets();
  const { status, progress, focusWords, error, clearError } = useAITutor();

  // Animations
  const coreScale = useSharedValue(1);
  const glowOpacity = useSharedValue(0.3);

  useEffect(() => {
    // Start core animations
    coreScale.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin) })
      ),
      -1
    );

    glowOpacity.value = withRepeat(
      withSequence(
        withTiming(0.6, { duration: 2000 }),
        withTiming(0.3, { duration: 2000 })
      ),
      -1
    );

    return () => {
      cancelAnimation(coreScale);
      cancelAnimation(glowOpacity);
    };
  }, []);

  // Auto-complete when ready
  useEffect(() => {
    if (status === 'ready') {
      // Small delay to show 100% complete
      const timer = setTimeout(() => {
        onComplete();
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [status, onComplete]);

  const coreAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: coreScale.value }],
  }));

  const glowAnimatedStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const displayWords = focusWords.length > 0 ? focusWords : ['书', '读', '学', '习', '中'];
  const currentPercent = progress?.percent ?? 0;
  const currentStageIndex = progress?.stageIndex ?? 0;

  // Determine which stages are completed
  const getStageStatus = (index: number): 'pending' | 'active' | 'completed' => {
    if (index < currentStageIndex) return 'completed';
    if (index === currentStageIndex) return 'active';
    return 'pending';
  };

  if (error) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <LinearGradient
          colors={['rgba(245,243,239,0.98)', 'rgba(255,255,255,0.99)']}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View entering={FadeIn} style={styles.errorContainer}>
          <View style={styles.errorIcon}>
            <AlertCircle size={48} color={colors.error} />
          </View>
          <Text style={styles.errorTitle}>Generation Failed</Text>
          <Text style={styles.errorMessage}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => { clearError(); onLeave(); }}>
            <Text style={styles.retryText}>Go Back</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <LinearGradient
        colors={['rgba(245,243,239,0.98)', 'rgba(255,255,255,0.99)']}
        style={StyleSheet.absoluteFill}
      />

      <Animated.View entering={FadeIn.duration(400)} style={styles.content}>
        {/* Floating Characters Around Core */}
        <View style={styles.orbContainer}>
          <Animated.View style={[styles.glow, glowAnimatedStyle]} />

          <Animated.View style={[styles.core, coreAnimatedStyle]}>
            <LinearGradient
              colors={[colors.vermilion, colors.vermilionLight]}
              style={styles.coreGradient}
            >
              <Bot size={32} color="white" />
            </LinearGradient>
          </Animated.View>

          {displayWords.slice(0, 5).map((word, index) => (
            <FloatingCharacter
              key={word + index}
              character={word}
              delay={300 + index * 200}
              index={index}
              total={Math.min(displayWords.length, 5)}
            />
          ))}
        </View>

        {/* Title */}
        <Animated.View entering={FadeInUp.delay(200)} style={styles.titleContainer}>
          <Text style={styles.title}>Crafting Your Lesson</Text>
          <Text style={styles.subtitle}>
            {displayWords.length > 0
              ? `Focusing on ${displayWords.slice(0, 3).join(', ')}`
              : 'Personalizing content for you'}
          </Text>
        </Animated.View>

        {/* Task Checklist */}
        <View style={styles.taskList}>
          {LOADING_STAGES.map((stage, index) => (
            <TaskItem
              key={stage.id}
              stage={stage}
              status={getStageStatus(index)}
              index={index}
            />
          ))}
        </View>

        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressTrack}>
            <Animated.View
              style={[
                styles.progressBar,
                { width: `${currentPercent * 100}%` }
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            {Math.round(currentPercent * 100)}%
          </Text>
        </View>

        {/* Leave Button */}
        <TouchableOpacity onPress={onLeave} style={styles.leaveBtn}>
          <ArrowLeft size={18} color={colors.textSecondary} />
          <Text style={styles.leaveText}>Leave</Text>
        </TouchableOpacity>

        {/* Background hint */}
        <Text style={styles.backgroundHint}>
          This will continue in the background
        </Text>
      </Animated.View>
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════════════════

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: spacing.xl,
  },

  // Orb & Floating Characters
  orbContainer: {
    width: 220,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  glow: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.vermilion,
  },
  core: {
    width: 80,
    height: 80,
    borderRadius: 40,
    overflow: 'hidden',
    ...shadows.lg,
  },
  coreGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingChar: {
    position: 'absolute',
  },
  charBubble: {
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.lg,
    ...shadows.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  charText: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.textPrimary,
  },

  // Title
  titleContainer: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    fontWeight: '500',
  },

  // Task List
  taskList: {
    width: '100%',
    maxWidth: 300,
    marginBottom: spacing.xl,
    gap: 8,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: borderRadius.md,
    gap: 12,
  },
  taskItemActive: {
    backgroundColor: 'white',
    ...shadows.sm,
  },
  taskItemCompleted: {
    opacity: 0.7,
  },
  taskIcon: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.jade,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  taskContent: {
    flex: 1,
  },
  taskLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textTertiary,
  },
  taskLabelActive: {
    color: colors.textPrimary,
  },
  taskLabelCompleted: {
    color: colors.textSecondary,
  },
  taskDescription: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },

  // Progress
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
    maxWidth: 300,
    marginBottom: spacing.lg,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: colors.vermilion,
    borderRadius: 3,
  },
  progressText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
    width: 40,
    textAlign: 'right',
  },

  // Leave Button
  leaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: spacing.sm,
    backgroundColor: colors.surfaceTertiary,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.sm,
  },
  leaveText: {
    color: colors.textSecondary,
    fontSize: 15,
    fontWeight: '600',
  },

  // Background hint
  backgroundHint: {
    fontSize: 13,
    color: colors.textTertiary,
    fontStyle: 'italic',
  },

  // Error styles
  errorContainer: {
    alignItems: 'center',
    padding: spacing.xl,
  },
  errorIcon: {
    marginBottom: spacing.lg,
  },
  errorTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  errorMessage: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 280,
    marginBottom: spacing.xl,
    lineHeight: 22,
  },
  retryBtn: {
    backgroundColor: colors.surface,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  retryText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
});
