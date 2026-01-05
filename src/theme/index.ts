/**
 * Premium Chinese-Inspired Design System
 *
 * Combines Apple's refined aesthetic with traditional Chinese visual language.
 * Rich, warm backgrounds with vermilion and ink accents.
 */

export const colors = {
  // === BACKGROUNDS (Premium, warm, not stark white) ===
  background: '#FAF9F7',        // Warm off-white (rice paper)
  backgroundDeep: '#F5F3F0',    // Slightly deeper warm tone
  backgroundElevated: '#FFFFFF', // Pure white for elevated cards

  // Surface layers (for depth)
  surface: '#FFFFFF',
  surfaceSecondary: '#F7F6F4',  // Subtle card backgrounds
  surfaceTertiary: '#F0EEEB',   // Deeper surface

  // === CHINESE ACCENT COLORS ===
  vermilion: '#C23A3A',         // Traditional Chinese red (柿红)
  vermilionDark: '#A32D2D',     // Darker vermilion for gradients
  vermilionLight: '#E85D5D',    // Lighter vermilion
  vermilionSubtle: '#FEF2F2',   // Very subtle red tint

  ink: '#1C1917',               // Deep ink black (墨)
  inkLight: '#292524',          // Slightly lighter ink
  inkWash: '#78716C',           // Diluted ink (淡墨)

  jade: '#1D7A5F',              // Deep jade green (翡翠)
  jadeDark: '#16624C',          // Darker jade for gradients
  jadeLight: '#2A9D7A',         // Brighter jade
  jadeSubtle: '#ECFDF5',        // Subtle jade tint

  gold: '#B8860B',              // Antique gold (金)
  goldLight: '#D4A84B',         // Lighter gold
  goldSubtle: '#FEF9E7',        // Subtle gold tint

  // === TEXT HIERARCHY ===
  textPrimary: '#1C1917',       // Ink black
  textSecondary: '#57534E',     // Stone 600
  textTertiary: '#A8A29E',      // Stone 400
  textMuted: '#D6D3D1',         // Stone 300
  textInverted: '#FAFAF9',      // Off-white

  // === UI ELEMENTS ===
  border: '#E7E5E4',            // Warm stone border
  borderLight: '#F5F5F4',       // Lighter border
  divider: '#E7E5E4',           // Section dividers

  // === FUNCTIONAL ===
  success: '#1D7A5F',           // Jade green
  warning: '#B8860B',           // Gold
  error: '#C23A3A',             // Vermilion

  // === GRADIENTS (as arrays for LinearGradient) ===
  gradients: {
    inkWash: ['#F7F6F4', '#EEEBE7'],           // Subtle ink wash
    warmStone: ['#FAF9F7', '#F0EEEB'],         // Warm depth
    vermilionGlow: ['#FEF2F2', '#FEE2E2'],     // Subtle red glow
    jadeGlow: ['#ECFDF5', '#D1FAE5'],          // Subtle jade glow
    goldGlow: ['#FEF9E7', '#FEF3C7'],          // Subtle gold glow
    premium: ['#FAFAF9', '#F5F5F4', '#E7E5E4'], // Premium depth
    inkDeep: ['#292524', '#1C1917'],           // Deep ink
  },
};

export const typography = {
  // Display - for hero numbers and large Chinese characters
  display: {
    fontSize: 48,
    fontWeight: '700' as const,
    letterSpacing: -1,
    lineHeight: 56,
  },

  // Headings
  h1: {
    fontSize: 28,
    fontWeight: '700' as const,
    letterSpacing: -0.5,
    lineHeight: 34,
    color: colors.textPrimary,
  },
  h2: {
    fontSize: 22,
    fontWeight: '600' as const,
    letterSpacing: -0.3,
    lineHeight: 28,
    color: colors.textPrimary,
  },
  h3: {
    fontSize: 18,
    fontWeight: '600' as const,
    letterSpacing: -0.2,
    lineHeight: 24,
    color: colors.textPrimary,
  },
  h4: {
    fontSize: 16,
    fontWeight: '600' as const,
    lineHeight: 22,
    color: colors.textPrimary,
  },

  // Body text
  body: {
    fontSize: 16,
    fontWeight: '400' as const,
    lineHeight: 24,
    color: colors.textPrimary,
  },
  bodyMedium: {
    fontSize: 16,
    fontWeight: '500' as const,
    lineHeight: 24,
    color: colors.textPrimary,
  },

  // Secondary text
  secondary: {
    fontSize: 15,
    fontWeight: '400' as const,
    lineHeight: 22,
    color: colors.textSecondary,
  },

  // Captions and labels
  caption: {
    fontSize: 13,
    fontWeight: '500' as const,
    lineHeight: 18,
    color: colors.textTertiary,
  },
  captionSmall: {
    fontSize: 11,
    fontWeight: '600' as const,
    lineHeight: 14,
    letterSpacing: 0.3,
    textTransform: 'uppercase' as const,
    color: colors.textTertiary,
  },

  // Chinese character display
  hanzi: {
    large: { fontSize: 42, fontWeight: '400' as const, lineHeight: 52 },
    medium: { fontSize: 32, fontWeight: '400' as const, lineHeight: 40 },
    small: { fontSize: 24, fontWeight: '400' as const, lineHeight: 32 },
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 9999,
};

export const shadows = {
  // Subtle elevation
  sm: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
  },
  // Medium elevation (cards)
  md: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 4,
  },
  // Prominent elevation
  lg: {
    shadowColor: '#1C1917',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 8,
  },
  // Vermilion glow (for active states)
  vermilionGlow: {
    shadowColor: '#C23A3A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  // Jade glow
  jadeGlow: {
    shadowColor: '#1D7A5F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
};

// Shared component styles
export const cardStyles = {
  base: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    ...shadows.md,
  },
  elevated: {
    backgroundColor: colors.backgroundElevated,
    borderRadius: borderRadius.xl,
    ...shadows.lg,
  },
  subtle: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
};
