/**
 * FlashcardMode - Flip card practice
 *
 * Premium Chinese-inspired design with ink-wash card.
 * Swipe right = correct, swipe left = wrong.
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
  PanResponder,
} from 'react-native';
import { Check, X, Volume2, Loader } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { PracticeWord, FlashcardResult } from '../../../types/practice';
import { colors, typography, spacing, borderRadius, shadows } from '../../../theme';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SWIPE_THRESHOLD = 120;

interface FlashcardModeProps {
  word: PracticeWord;
  onResult: (result: FlashcardResult) => void;
  showPinyin?: boolean;
  onPlayAudio: () => void;
  isAudioPlaying?: boolean;
  isAudioLoading?: boolean;
}

export function FlashcardMode({
  word,
  onResult,
  showPinyin = true,
  onPlayAudio,
  isAudioPlaying = false,
  isAudioLoading = false,
}: FlashcardModeProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const cardStartTime = useRef(Date.now());

  // Animation values
  const flipAnimation = useRef(new Animated.Value(0)).current;
  const panX = useRef(new Animated.Value(0)).current;

  // Reset state when word changes
  useEffect(() => {
    setIsFlipped(false);
    flipAnimation.setValue(0);
    panX.setValue(0);
    cardStartTime.current = Date.now();
  }, [word.id]);

  // Flip the card
  const flipCard = useCallback(() => {
    const toValue = isFlipped ? 0 : 1;
    Animated.spring(flipAnimation, {
      toValue,
      friction: 8,
      tension: 10,
      useNativeDriver: true,
    }).start();
    setIsFlipped(!isFlipped);
  }, [isFlipped, flipAnimation]);

  // Submit result
  const submitResult = useCallback((correct: boolean) => {
    const durationMs = Date.now() - cardStartTime.current;
    onResult({
      kind: 'flashcard',
      correct,
      durationMs,
    });
  }, [onResult]);

  // Pan responder for swipe gestures
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 10;
      },
      onPanResponderMove: (_, gestureState) => {
        panX.setValue(gestureState.dx);
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx > SWIPE_THRESHOLD) {
          // Swipe right = correct
          Animated.spring(panX, {
            toValue: SCREEN_WIDTH,
            useNativeDriver: true,
          }).start(() => submitResult(true));
        } else if (gestureState.dx < -SWIPE_THRESHOLD) {
          // Swipe left = wrong
          Animated.spring(panX, {
            toValue: -SCREEN_WIDTH,
            useNativeDriver: true,
          }).start(() => submitResult(false));
        } else {
          // Snap back
          Animated.spring(panX, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  // Interpolations for flip effect
  const frontRotate = flipAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const backRotate = flipAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '360deg'],
  });

  const frontOpacity = flipAnimation.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 0, 0],
  });

  const backOpacity = flipAnimation.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 0, 1],
  });

  return (
    <View style={styles.container}>
      {/* Card */}
      <Animated.View
        style={[
          styles.cardContainer,
          {
            transform: [{ translateX: panX }],
          },
        ]}
        {...panResponder.panHandlers}
      >
        <TouchableOpacity
          activeOpacity={0.95}
          onPress={flipCard}
          style={styles.cardTouchable}
        >
          {/* Front of card */}
          <Animated.View
            style={[
              styles.cardFace,
              {
                opacity: frontOpacity,
                transform: [{ rotateY: frontRotate }],
              },
            ]}
          >
            <LinearGradient
              colors={['#FFFFFF', '#FAFAF9']}
              style={styles.cardGradient}
            >
              {/* Audio button */}
              <TouchableOpacity
                style={[
                  styles.audioButton,
                  isAudioPlaying && styles.audioButtonActive,
                ]}
                onPress={(e) => {
                  e.stopPropagation();
                  if (!isAudioLoading) onPlayAudio();
                }}
                activeOpacity={0.7}
                disabled={isAudioLoading}
              >
                {isAudioLoading ? (
                  <Loader size={20} color={colors.vermilion} />
                ) : (
                  <Volume2
                    size={20}
                    color={isAudioPlaying ? '#FFFFFF' : colors.vermilion}
                  />
                )}
              </TouchableOpacity>
              <View style={styles.cardContent}>
                <Text style={styles.hanzi}>{word.hanzi}</Text>
                {showPinyin && <Text style={styles.pinyin}>{word.pinyin}</Text>}
                <Text style={styles.tapHint}>Tap to reveal</Text>
              </View>
            </LinearGradient>
          </Animated.View>

          {/* Back of card */}
          <Animated.View
            style={[
              styles.cardFace,
              {
                opacity: backOpacity,
                transform: [{ rotateY: backRotate }],
              },
            ]}
          >
            <LinearGradient
              colors={['#FFFFFF', '#FFFBFB']}
              style={styles.cardGradient}
            >
              <View style={styles.cardContent}>
                <Text style={styles.hanziSmall}>{word.hanzi}</Text>
                <Text style={styles.meaning}>{word.meaning}</Text>

                {word.sentence && (
                  <View style={styles.sentenceContainer}>
                    <Text style={styles.sentence}>{word.sentence}</Text>
                    <Text style={styles.sentenceMeaning}>{word.sentenceMeaning}</Text>
                  </View>
                )}
              </View>
            </LinearGradient>
          </Animated.View>
        </TouchableOpacity>
      </Animated.View>

      {/* Swipe hints */}
      <View style={styles.swipeHints}>
        <View style={[styles.swipeHint, styles.swipeHintLeft]}>
          <X size={20} color={colors.vermilion} />
          <Text style={[styles.swipeHintText, { color: colors.vermilion }]}>Wrong</Text>
        </View>
        <View style={[styles.swipeHint, styles.swipeHintRight]}>
          <Text style={[styles.swipeHintText, { color: colors.jade }]}>Correct</Text>
          <Check size={20} color={colors.jade} />
        </View>
      </View>

      {/* Manual buttons */}
      <View style={styles.buttonRow}>
        <TouchableOpacity
          style={[styles.button, styles.wrongButton]}
          onPress={() => submitResult(false)}
          activeOpacity={0.8}
        >
          <X size={28} color={colors.vermilion} />
          <Text style={[styles.buttonText, { color: colors.vermilion }]}>Wrong</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.correctButton]}
          onPress={() => submitResult(true)}
          activeOpacity={0.8}
        >
          <Check size={28} color={colors.jade} />
          <Text style={[styles.buttonText, { color: colors.jade }]}>Correct</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const SCREEN_HEIGHT = Dimensions.get('window').height;
const CARD_HEIGHT = Math.min(SCREEN_HEIGHT * 0.45, 380);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.xl,
  },
  cardContainer: {
    height: CARD_HEIGHT,
    marginBottom: spacing.xl,
  },
  cardTouchable: {
    flex: 1,
  },
  cardFace: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backfaceVisibility: 'hidden',
  },
  cardGradient: {
    flex: 1,
    borderRadius: borderRadius.xxl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.lg,
    position: 'relative',
  },
  audioButton: {
    position: 'absolute',
    top: spacing.lg,
    right: spacing.lg,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.vermilionSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    ...shadows.sm,
  },
  audioButtonActive: {
    backgroundColor: colors.vermilion,
  },
  cardContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  hanzi: {
    fontSize: 72,
    fontWeight: '300',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  hanziSmall: {
    fontSize: 48,
    fontWeight: '300',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  pinyin: {
    fontSize: 24,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  meaning: {
    fontSize: 28,
    fontWeight: '600',
    color: colors.vermilion,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  tapHint: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  sentenceContainer: {
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    alignItems: 'center',
  },
  sentence: {
    fontSize: 18,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  sentenceMeaning: {
    ...typography.secondary,
    textAlign: 'center',
  },
  swipeHints: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  swipeHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    opacity: 0.5,
  },
  swipeHintLeft: {},
  swipeHintRight: {},
  swipeHintText: {
    ...typography.caption,
    fontWeight: '600',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.xl,
    borderWidth: 2,
  },
  wrongButton: {
    backgroundColor: colors.vermilionSubtle,
    borderColor: colors.vermilion + '30',
  },
  correctButton: {
    backgroundColor: colors.jadeSubtle,
    borderColor: colors.jade + '30',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
