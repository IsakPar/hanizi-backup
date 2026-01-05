/**
 * PerformanceIcons - Custom SVG achievement icons
 *
 * Chinese-inspired icons for practice completion.
 * No standard emojis - premium custom designs.
 */

import React from 'react';
import Svg, { Path, Circle, G, Rect, Defs, LinearGradient, Stop } from 'react-native-svg';
import { colors } from '../../theme';

interface IconProps {
  size?: number;
  color?: string;
}

/**
 * Victory Seal - For outstanding performance (90%+)
 * Chinese victory seal (印章) with star burst
 */
export function VictorySealIcon({ size = 64, color = colors.jade }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Defs>
        <LinearGradient id="victoryGrad" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor={color} />
          <Stop offset="100%" stopColor={color} stopOpacity="0.7" />
        </LinearGradient>
      </Defs>
      {/* Outer seal circle */}
      <Circle cx="32" cy="32" r="28" stroke={color} strokeWidth="3" fill="none" />
      <Circle cx="32" cy="32" r="24" stroke={color} strokeWidth="1.5" fill="none" opacity="0.5" />
      {/* Star burst rays */}
      <G opacity="0.8">
        <Path d="M32 8 L34 16 L32 14 L30 16 Z" fill={color} />
        <Path d="M32 56 L34 48 L32 50 L30 48 Z" fill={color} />
        <Path d="M8 32 L16 30 L14 32 L16 34 Z" fill={color} />
        <Path d="M56 32 L48 30 L50 32 L48 34 Z" fill={color} />
        {/* Diagonal rays */}
        <Path d="M14 14 L20 18 L18 18 L18 20 Z" fill={color} />
        <Path d="M50 14 L44 18 L46 18 L46 20 Z" fill={color} />
        <Path d="M14 50 L20 46 L18 46 L18 44 Z" fill={color} />
        <Path d="M50 50 L44 46 L46 46 L46 44 Z" fill={color} />
      </G>
      {/* Center trophy/cup shape */}
      <Path
        d="M24 26 L24 22 L40 22 L40 26 L38 26 L38 34 C38 38 35 40 32 40 C29 40 26 38 26 34 L26 26 Z"
        fill="url(#victoryGrad)"
      />
      {/* Trophy handles */}
      <Path
        d="M24 24 C20 24 18 28 20 32 C21 34 23 34 24 33"
        stroke={color}
        strokeWidth="2"
        fill="none"
      />
      <Path
        d="M40 24 C44 24 46 28 44 32 C43 34 41 34 40 33"
        stroke={color}
        strokeWidth="2"
        fill="none"
      />
      {/* Trophy base */}
      <Rect x="28" y="40" width="8" height="3" rx="1" fill={color} />
      <Rect x="26" y="43" width="12" height="3" rx="1" fill={color} opacity="0.8" />
    </Svg>
  );
}

/**
 * Achievement Star - For great performance (70-89%)
 * Chinese-style star with elegant lines
 */
export function AchievementStarIcon({ size = 64, color = colors.gold }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Defs>
        <LinearGradient id="starGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={color} />
          <Stop offset="100%" stopColor={color} stopOpacity="0.6" />
        </LinearGradient>
      </Defs>
      {/* Main star */}
      <Path
        d="M32 8 L36 24 L52 24 L40 34 L44 50 L32 40 L20 50 L24 34 L12 24 L28 24 Z"
        fill="url(#starGrad)"
        stroke={color}
        strokeWidth="2"
      />
      {/* Inner star detail */}
      <Path
        d="M32 16 L34 26 L44 26 L36 32 L38 42 L32 36 L26 42 L28 32 L20 26 L30 26 Z"
        fill="none"
        stroke={color}
        strokeWidth="1"
        opacity="0.5"
      />
      {/* Decorative sparkles */}
      <Circle cx="52" cy="12" r="2" fill={color} opacity="0.6" />
      <Circle cx="12" cy="12" r="1.5" fill={color} opacity="0.4" />
      <Circle cx="56" cy="40" r="1.5" fill={color} opacity="0.5" />
      <Circle cx="8" cy="38" r="2" fill={color} opacity="0.3" />
    </Svg>
  );
}

/**
 * Rising Progress - For good effort (50-69%)
 * Upward arrow with growth symbolism
 */
export function RisingProgressIcon({ size = 64, color = colors.vermilion }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Defs>
        <LinearGradient id="riseGrad" x1="0" y1="1" x2="0" y2="0">
          <Stop offset="0%" stopColor={color} stopOpacity="0.4" />
          <Stop offset="100%" stopColor={color} />
        </LinearGradient>
      </Defs>
      {/* Background circle */}
      <Circle cx="32" cy="32" r="26" stroke={color} strokeWidth="2" fill="none" opacity="0.3" />
      {/* Rising arrow */}
      <Path
        d="M32 12 L44 28 L36 28 L36 48 L28 48 L28 28 L20 28 Z"
        fill="url(#riseGrad)"
        stroke={color}
        strokeWidth="2"
      />
      {/* Growth lines */}
      <Path d="M16 44 L16 36" stroke={color} strokeWidth="2" strokeLinecap="round" opacity="0.5" />
      <Path d="M22 48 L22 38" stroke={color} strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      <Path d="M42 48 L42 38" stroke={color} strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      <Path d="M48 44 L48 36" stroke={color} strokeWidth="2" strokeLinecap="round" opacity="0.5" />
      {/* Small decorative dots */}
      <Circle cx="14" cy="28" r="2" fill={color} opacity="0.4" />
      <Circle cx="50" cy="28" r="2" fill={color} opacity="0.4" />
    </Svg>
  );
}

/**
 * Study Book - For learning phase (<50%)
 * Open book with Chinese character element
 */
export function StudyBookIcon({ size = 64, color = colors.ink }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Defs>
        <LinearGradient id="bookGrad" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor={color} stopOpacity="0.8" />
          <Stop offset="100%" stopColor={color} stopOpacity="0.5" />
        </LinearGradient>
      </Defs>
      {/* Book spine */}
      <Rect x="30" y="14" width="4" height="40" rx="1" fill={color} />
      {/* Left page */}
      <Path
        d="M30 14 C24 14 12 16 12 18 L12 50 C12 52 24 54 30 54 L30 14 Z"
        fill="url(#bookGrad)"
        stroke={color}
        strokeWidth="1.5"
      />
      {/* Right page */}
      <Path
        d="M34 14 C40 14 52 16 52 18 L52 50 C52 52 40 54 34 54 L34 14 Z"
        fill="url(#bookGrad)"
        stroke={color}
        strokeWidth="1.5"
      />
      {/* Page lines - left */}
      <Path d="M16 24 L26 22" stroke={color} strokeWidth="1" opacity="0.4" />
      <Path d="M16 30 L26 28" stroke={color} strokeWidth="1" opacity="0.4" />
      <Path d="M16 36 L26 34" stroke={color} strokeWidth="1" opacity="0.4" />
      <Path d="M16 42 L26 40" stroke={color} strokeWidth="1" opacity="0.4" />
      {/* Page lines - right */}
      <Path d="M38 22 L48 24" stroke={color} strokeWidth="1" opacity="0.4" />
      <Path d="M38 28 L48 30" stroke={color} strokeWidth="1" opacity="0.4" />
      <Path d="M38 34 L48 36" stroke={color} strokeWidth="1" opacity="0.4" />
      <Path d="M38 40 L48 42" stroke={color} strokeWidth="1" opacity="0.4" />
      {/* Simple Chinese character hint (学 simplified strokes) */}
      <G opacity="0.6">
        <Path d="M40 26 L46 26" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        <Path d="M43 24 L43 32" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        <Path d="M41 30 L45 30" stroke={color} strokeWidth="1" strokeLinecap="round" />
      </G>
      {/* Bookmark ribbon */}
      <Path
        d="M32 10 L32 20 L30 18 L28 20 L28 10"
        fill={colors.vermilion}
        opacity="0.8"
      />
    </Svg>
  );
}

/**
 * Get the appropriate icon component based on accuracy
 */
export function getPerformanceIcon(accuracy: number): {
  Icon: React.FC<IconProps>;
  color: string;
  message: string;
} {
  if (accuracy >= 90) {
    return {
      Icon: VictorySealIcon,
      color: colors.jade,
      message: 'Outstanding!',
    };
  }
  if (accuracy >= 70) {
    return {
      Icon: AchievementStarIcon,
      color: colors.gold,
      message: 'Great job!',
    };
  }
  if (accuracy >= 50) {
    return {
      Icon: RisingProgressIcon,
      color: colors.vermilion,
      message: 'Keep it up!',
    };
  }
  return {
    Icon: StudyBookIcon,
    color: colors.ink,
    message: 'Keep practicing!',
  };
}
