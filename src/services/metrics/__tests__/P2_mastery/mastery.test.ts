/**
 * P2 Tests: HSK Mastery + Gap Detection
 *
 * Tests for level-based mastery assumptions and gap detection.
 * Pure function tests for the mastery module.
 */

import {
  MASTERY_CONFIG,
  getEffectiveStrength,
  isAssumedMastered,
} from '../../engine/mastery';
import {
  createMeta,
  createMetaAtLevel,
  createGapMeta,
  resetFactories,
} from '../testUtils';

describe('isAssumedMastered', () => {
  describe('with user at HSK 4', () => {
    const userLevel = 4;

    it('returns true for HSK 1 words (3 levels below)', () => {
      expect(isAssumedMastered(1, userLevel)).toBe(true);
    });

    it('returns true for HSK 2 words (2 levels below)', () => {
      expect(isAssumedMastered(2, userLevel)).toBe(true);
    });

    it('returns false for HSK 3 words (1 level below)', () => {
      expect(isAssumedMastered(3, userLevel)).toBe(false);
    });

    it('returns false for HSK 4 words (same level)', () => {
      expect(isAssumedMastered(4, userLevel)).toBe(false);
    });

    it('returns false for HSK 5 words (1 level above)', () => {
      expect(isAssumedMastered(5, userLevel)).toBe(false);
    });
  });

  describe('with user at HSK 1', () => {
    const userLevel = 1;

    it('returns false for all levels (no lower levels)', () => {
      expect(isAssumedMastered(1, userLevel)).toBe(false);
      expect(isAssumedMastered(2, userLevel)).toBe(false);
    });
  });

  describe('boundary: exactly at threshold', () => {
    it('2 levels below = mastered', () => {
      expect(isAssumedMastered(3, 5)).toBe(true); // 5-3=2
    });

    it('1 level below = not mastered', () => {
      expect(isAssumedMastered(4, 5)).toBe(false); // 5-4=1
    });
  });
});

describe('getEffectiveStrength', () => {
  beforeEach(() => {
    resetFactories();
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // FULLY MASTERED (2+ levels below)
  // ═══════════════════════════════════════════════════════════════════════════

  describe('fully mastered words (2+ levels below)', () => {
    it('returns 100 effective metric', () => {
      const result = getEffectiveStrength(30, 0.5, 2, 4); // HSK 2, user HSK 4

      expect(result.effectiveMetric).toBe(100);
      expect(result.reason).toBe('level_mastered');
    });

    it('should not show in review', () => {
      const result = getEffectiveStrength(30, 0.5, 1, 4); // HSK 1, user HSK 4

      expect(result.shouldShowInReview).toBe(false);
    });

    it('preserves raw metric', () => {
      const result = getEffectiveStrength(30, 0.5, 2, 4);

      expect(result.rawMetric).toBe(30);
    });

    it('has no gap', () => {
      const result = getEffectiveStrength(30, 0.5, 2, 4);

      expect(result.hasGap).toBe(false);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // NEAR MASTERED (1 level below)
  // ═══════════════════════════════════════════════════════════════════════════

  describe('near mastered words (1 level below)', () => {
    it('applies 75% boost', () => {
      // Raw 40, boost = 40 + (100-40)*0.75 = 40 + 45 = 85
      const result = getEffectiveStrength(40, 1.0, 3, 4); // HSK 3, user HSK 4

      expect(result.reason).toBe('level_boosted');
      // Then confidence applied: 85 * 1.0 + 50 * 0 = 85
      expect(result.effectiveMetric).toBe(85);
    });

    it('shows in review if below near-mastered threshold', () => {
      // Raw 30, boost = 30 + (100-30)*0.75 = 30 + 52.5 = 82.5
      const result = getEffectiveStrength(30, 1.0, 3, 4);

      // 82.5 > 80 threshold, should NOT show
      expect(result.shouldShowInReview).toBe(false);
    });

    it('shows in review if boost still below threshold', () => {
      // Raw 0, boost = 0 + (100-0)*0.75 = 75
      const result = getEffectiveStrength(0, 1.0, 3, 4);

      // 75 < 80 threshold, should show
      expect(result.shouldShowInReview).toBe(true);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // CURRENT LEVEL (normal tracking)
  // ═══════════════════════════════════════════════════════════════════════════

  describe('current level words (normal)', () => {
    it('uses normal tracking', () => {
      const result = getEffectiveStrength(50, 0.8, 4, 4); // HSK 4, user HSK 4

      expect(result.reason).toBe('normal');
    });

    it('applies confidence adjustment', () => {
      // Raw 50, cf 0.8 → 50*0.8 + 50*0.2 = 40 + 10 = 50
      const result = getEffectiveStrength(50, 0.8, 4, 4);

      expect(result.effectiveMetric).toBe(50);
    });

    it('shows in review if below threshold', () => {
      const result = getEffectiveStrength(60, 1.0, 4, 4);

      // 60 < 70, should show
      expect(result.shouldShowInReview).toBe(true);
    });

    it('does not show if above threshold', () => {
      const result = getEffectiveStrength(80, 1.0, 4, 4);

      // 80 > 70, should not show
      expect(result.shouldShowInReview).toBe(false);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // GAP OVERRIDE
  // ═══════════════════════════════════════════════════════════════════════════

  describe('gap words override mastery', () => {
    it('gap word tracks normally despite level', () => {
      const gapMeta = createGapMeta('word-gap');
      gapMeta.lv = 2; // HSK 2 (would be mastered)

      const result = getEffectiveStrength(30, 0.8, 2, 4, gapMeta);

      expect(result.reason).toBe('gap_override');
      expect(result.hasGap).toBe(true);
      // Does NOT return 100 like mastered would
      expect(result.effectiveMetric).not.toBe(100);
    });

    it('gap word shows in review', () => {
      const gapMeta = createGapMeta('word-gap');
      gapMeta.lv = 2;

      const result = getEffectiveStrength(30, 0.8, 2, 4, gapMeta);

      expect(result.shouldShowInReview).toBe(true);
    });

    it('gap word applies confidence adjustment', () => {
      const gapMeta = createGapMeta('word-gap');
      gapMeta.lv = 2;

      // Raw 50, cf 0.5 → 50*0.5 + 50*0.5 = 50
      const result = getEffectiveStrength(50, 0.5, 2, 4, gapMeta);

      expect(result.effectiveMetric).toBe(50);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // EDGE CASES
  // ═══════════════════════════════════════════════════════════════════════════

  describe('edge cases', () => {
    it('handles metric of 0', () => {
      const result = getEffectiveStrength(0, 1.0, 4, 4);

      expect(result.effectiveMetric).toBe(0);
      expect(result.shouldShowInReview).toBe(true);
    });

    it('handles metric of 100', () => {
      const result = getEffectiveStrength(100, 1.0, 4, 4);

      expect(result.effectiveMetric).toBe(100);
      expect(result.shouldShowInReview).toBe(false);
    });

    it('handles confidence of 0 (clamps to minimum 0.1)', () => {
      // Confidence 0 clamps to 0.1 (K.CFL)
      // 80 * 0.1 + 50 * 0.9 = 8 + 45 = 53
      const result = getEffectiveStrength(80, 0, 4, 4);

      expect(result.effectiveMetric).toBe(53);
    });

    it('handles same level as user', () => {
      const result = getEffectiveStrength(50, 1.0, 5, 5);

      expect(result.reason).toBe('normal');
    });

    it('handles word above user level (would be gated elsewhere)', () => {
      const result = getEffectiveStrength(50, 1.0, 6, 4);

      // Still returns normal tracking (gating is done elsewhere)
      expect(result.reason).toBe('normal');
    });
  });
});

describe('MASTERY_CONFIG', () => {
  it('has correct threshold for fully mastered', () => {
    expect(MASTERY_CONFIG.fullyMasteredLevelDiff).toBe(2);
  });

  it('has correct boost for near mastered', () => {
    expect(MASTERY_CONFIG.nearMasteredBoost).toBe(0.75);
  });

  it('has correct review threshold', () => {
    expect(MASTERY_CONFIG.reviewThreshold).toBe(70);
  });

  it('has correct near-mastered review threshold', () => {
    expect(MASTERY_CONFIG.nearMasteredReviewThreshold).toBe(80);
  });

  it('has correct gap threshold', () => {
    expect(MASTERY_CONFIG.gapThreshold).toBe(2);
  });
});

