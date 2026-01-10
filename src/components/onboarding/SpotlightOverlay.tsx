/**
 * Spotlight Overlay
 *
 * Creates a dark overlay with a cutout to highlight a specific element
 * Supports animated transitions between spotlights
 */

import React, { useEffect } from 'react';
import { View, StyleSheet, Dimensions, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import Svg, { Defs, Rect, Mask, Circle, Path } from 'react-native-svg';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface SpotlightRect {
  x: number;
  y: number;
  width: number;
  height: number;
  borderRadius?: number;
}

interface SpotlightOverlayProps {
  target: SpotlightRect | null;
  visible: boolean;
  onOverlayPress?: () => void;
  padding?: number;
  overlayOpacity?: number;
}

const AnimatedRect = Animated.createAnimatedComponent(Rect);

export function SpotlightOverlay({
  target,
  visible,
  onOverlayPress,
  padding = 8,
  overlayOpacity = 0.85,
}: SpotlightOverlayProps) {
  const opacity = useSharedValue(0);
  const spotX = useSharedValue(SCREEN_WIDTH / 2);
  const spotY = useSharedValue(SCREEN_HEIGHT / 2);
  const spotWidth = useSharedValue(0);
  const spotHeight = useSharedValue(0);

  useEffect(() => {
    if (visible && target) {
      opacity.value = withTiming(1, { duration: 300 });
      spotX.value = withSpring(target.x - padding);
      spotY.value = withSpring(target.y - padding);
      spotWidth.value = withSpring(target.width + padding * 2);
      spotHeight.value = withSpring(target.height + padding * 2);
    } else if (!visible) {
      opacity.value = withTiming(0, { duration: 200 });
    }
  }, [visible, target, padding]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  if (!visible) return null;

  // For simplicity, use a View-based approach with absolute positioning
  // The "spotlight" effect is created by 4 dark rectangles around the target
  return (
    <Animated.View style={[styles.container, overlayStyle]} pointerEvents="box-none">
      <Pressable style={styles.pressable} onPress={onOverlayPress}>
        <View style={styles.overlay}>
          {target && (
            <>
              {/* Top rectangle */}
              <View
                style={[
                  styles.overlayPart,
                  {
                    top: 0,
                    left: 0,
                    right: 0,
                    height: Math.max(0, target.y - padding),
                    backgroundColor: `rgba(0, 0, 0, ${overlayOpacity})`,
                  },
                ]}
              />
              {/* Bottom rectangle */}
              <View
                style={[
                  styles.overlayPart,
                  {
                    top: target.y + target.height + padding,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: `rgba(0, 0, 0, ${overlayOpacity})`,
                  },
                ]}
              />
              {/* Left rectangle */}
              <View
                style={[
                  styles.overlayPart,
                  {
                    top: target.y - padding,
                    left: 0,
                    width: Math.max(0, target.x - padding),
                    height: target.height + padding * 2,
                    backgroundColor: `rgba(0, 0, 0, ${overlayOpacity})`,
                  },
                ]}
              />
              {/* Right rectangle */}
              <View
                style={[
                  styles.overlayPart,
                  {
                    top: target.y - padding,
                    left: target.x + target.width + padding,
                    right: 0,
                    height: target.height + padding * 2,
                    backgroundColor: `rgba(0, 0, 0, ${overlayOpacity})`,
                  },
                ]}
              />
              {/* Spotlight border (optional glow effect) */}
              <View
                style={[
                  styles.spotlightBorder,
                  {
                    top: target.y - padding - 2,
                    left: target.x - padding - 2,
                    width: target.width + padding * 2 + 4,
                    height: target.height + padding * 2 + 4,
                    borderRadius: (target.borderRadius || 12) + padding,
                  },
                ]}
              />
            </>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
  },
  pressable: {
    flex: 1,
  },
  overlay: {
    flex: 1,
  },
  overlayPart: {
    position: 'absolute',
  },
  spotlightBorder: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
});
