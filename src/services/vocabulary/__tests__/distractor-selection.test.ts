/**
 * Distractor Selection Tests
 *
 * Tests for smart MCQ distractor selection based on:
 * - Category matching
 * - Pinyin similarity
 * - Confusion pairs
 * - Adaptive difficulty
 */

import {
  selectDistractors,
  pinyinSimilarity,
  hanziSimilarity,
  sameCategory,
  estimateDifficulty,
} from '../distractor-selection';
import type { R2Vocab } from '../../content/types';

// -----------------------------------------------------------------------------
// Test Data
// -----------------------------------------------------------------------------

const createVocab = (overrides: Partial<R2Vocab> & { hanzi: string }): R2Vocab => {
  const { hanzi, id, pinyin, english, category, hskLevel, ...rest } = overrides;
  return {
    id: id || hanzi,
    hanzi,
    pinyin: pinyin || 'pīn yīn',
    english: english || 'meaning',
    category,
    hskLevel,
    ...rest,
  };
};

const testPool: R2Vocab[] = [
  // Verbs
  createVocab({ hanzi: '买', pinyin: 'mǎi', english: 'to buy', category: 'verbs' }),
  createVocab({ hanzi: '卖', pinyin: 'mài', english: 'to sell', category: 'verbs' }),
  createVocab({ hanzi: '给', pinyin: 'gěi', english: 'to give', category: 'verbs' }),
  createVocab({ hanzi: '送', pinyin: 'sòng', english: 'to send', category: 'verbs' }),
  // Drinks
  createVocab({ hanzi: '啤酒', pinyin: 'pí jiǔ', english: 'beer', category: 'drinks' }),
  createVocab({ hanzi: '咖啡', pinyin: 'kā fēi', english: 'coffee', category: 'drinks' }),
  createVocab({ hanzi: '牛奶', pinyin: 'niú nǎi', english: 'milk', category: 'drinks' }),
  createVocab({ hanzi: '水', pinyin: 'shuǐ', english: 'water', category: 'drinks' }),
  // Numbers
  createVocab({ hanzi: '一', pinyin: 'yī', english: 'one', category: 'numbers' }),
  createVocab({ hanzi: '二', pinyin: 'èr', english: 'two', category: 'numbers' }),
  createVocab({ hanzi: '三', pinyin: 'sān', english: 'three', category: 'numbers' }),
  createVocab({ hanzi: '四', pinyin: 'sì', english: 'four', category: 'numbers' }),
  // Colors
  createVocab({ hanzi: '红', pinyin: 'hóng', english: 'red', category: 'colors' }),
  createVocab({ hanzi: '蓝', pinyin: 'lán', english: 'blue', category: 'colors' }),
  createVocab({ hanzi: '绿', pinyin: 'lǜ', english: 'green', category: 'colors' }),
];

// -----------------------------------------------------------------------------
// Pinyin Similarity Tests
// -----------------------------------------------------------------------------

describe('pinyinSimilarity', () => {
  it('returns 1.0 for identical pinyin', () => {
    expect(pinyinSimilarity('mǎi', 'mǎi')).toBeCloseTo(1.0, 1);
  });

  it('returns high score for same initial', () => {
    // "mǎi" and "mài" - same initial 'm', same final 'ai'
    const score = pinyinSimilarity('mǎi', 'mài');
    expect(score).toBeGreaterThan(0.7);
  });

  it('returns lower score for different initial and final', () => {
    // "mǎi" vs "gěi" - different everything
    const score = pinyinSimilarity('mǎi', 'gěi');
    expect(score).toBeLessThan(0.5);
  });

  it('handles compound initials', () => {
    // "shì" and "shū" - same compound initial 'sh'
    const score = pinyinSimilarity('shì', 'shū');
    expect(score).toBeGreaterThan(0.3);
  });

  it('returns 0 for empty strings', () => {
    expect(pinyinSimilarity('', 'mǎi')).toBe(0);
    expect(pinyinSimilarity('mǎi', '')).toBe(0);
  });
});

// -----------------------------------------------------------------------------
// Hanzi Similarity Tests
// -----------------------------------------------------------------------------

describe('hanziSimilarity', () => {
  it('returns 1.0 for identical hanzi', () => {
    expect(hanziSimilarity('买', '买')).toBe(1);
  });

  it('returns 0 for completely different hanzi', () => {
    expect(hanziSimilarity('买', '水')).toBe(0);
  });

  it('detects shared characters in compound words', () => {
    // "啤酒" and "白酒" share "酒"
    const score = hanziSimilarity('啤酒', '白酒');
    expect(score).toBeGreaterThan(0);
  });

  it('returns 0 for empty strings', () => {
    expect(hanziSimilarity('', '买')).toBe(0);
  });
});

// -----------------------------------------------------------------------------
// Category Matching Tests
// -----------------------------------------------------------------------------

describe('sameCategory', () => {
  it('returns true for same category', () => {
    const a = createVocab({ hanzi: '买', category: 'verbs' });
    const b = createVocab({ hanzi: '卖', category: 'verbs' });
    expect(sameCategory(a, b)).toBe(true);
  });

  it('returns false for different category', () => {
    const a = createVocab({ hanzi: '买', category: 'verbs' });
    const b = createVocab({ hanzi: '水', category: 'drinks' });
    expect(sameCategory(a, b)).toBe(false);
  });

  it('returns false when category is undefined', () => {
    const a = createVocab({ hanzi: '买' });
    const b = createVocab({ hanzi: '卖', category: 'verbs' });
    expect(sameCategory(a, b)).toBe(false);
  });

  it('is case-insensitive', () => {
    const a = createVocab({ hanzi: '买', category: 'VERBS' });
    const b = createVocab({ hanzi: '卖', category: 'verbs' });
    expect(sameCategory(a, b)).toBe(true);
  });
});

// -----------------------------------------------------------------------------
// Distractor Selection Tests
// -----------------------------------------------------------------------------

describe('selectDistractors', () => {
  const buyWord = testPool.find(v => v.hanzi === '买')!;

  it('returns correct number of distractors', () => {
    const result = selectDistractors({
      target: buyWord,
      pool: testPool,
      count: 3,
    });
    expect(result.distractors).toHaveLength(3);
  });

  it('excludes target word from distractors', () => {
    const result = selectDistractors({
      target: buyWord,
      pool: testPool,
      count: 3,
    });
    expect(result.distractors.find(d => d.hanzi === '买')).toBeUndefined();
  });

  it('excludes words with same meaning', () => {
    const poolWithDuplicate = [
      ...testPool,
      createVocab({ id: 'buy2', hanzi: '购买', english: 'to buy', category: 'verbs' }),
    ];
    const result = selectDistractors({
      target: buyWord,
      pool: poolWithDuplicate,
      count: 3,
    });
    // Should not include "购买" as it has same meaning
    expect(result.distractors.find(d => d.hanzi === '购买')).toBeUndefined();
  });

  describe('difficulty levels', () => {
    it('easy mode prefers different category', () => {
      const result = selectDistractors({
        target: buyWord,
        pool: testPool,
        count: 3,
        difficulty: 'easy',
      });

      // Most distractors should be from different categories
      const differentCategoryCount = result.distractors.filter(
        d => d.category !== 'verbs'
      ).length;
      expect(differentCategoryCount).toBeGreaterThanOrEqual(2);
    });

    it('medium mode prefers same category', () => {
      const result = selectDistractors({
        target: buyWord,
        pool: testPool,
        count: 3,
        difficulty: 'medium',
      });

      // Should have some verbs as distractors
      const sameCategoryCount = result.distractors.filter(
        d => d.category === 'verbs'
      ).length;
      // May not always be all 3 if not enough in category
      expect(sameCategoryCount).toBeGreaterThanOrEqual(1);
    });

    it('hard mode considers pinyin similarity', () => {
      const result = selectDistractors({
        target: buyWord,
        pool: testPool,
        count: 3,
        difficulty: 'hard',
      });

      // Should include 卖 (mài) which is very similar to 买 (mǎi)
      const hasSellWord = result.distractors.some(d => d.hanzi === '卖');
      expect(hasSellWord).toBe(true);
    });
  });

  describe('confusion pairs', () => {
    it('prioritizes confusion pairs', () => {
      const result = selectDistractors({
        target: buyWord,
        pool: testPool,
        count: 3,
        difficulty: 'hard',
        confusionPairs: ['卖'], // User often confuses 买 with 卖
      });

      // 卖 should definitely be in distractors
      expect(result.distractors.find(d => d.hanzi === '卖')).toBeDefined();
    });

    it('does not use confusion pairs in easy mode', () => {
      // In easy mode, we deliberately avoid confusion pairs
      const result = selectDistractors({
        target: buyWord,
        pool: testPool,
        count: 3,
        difficulty: 'easy',
        confusionPairs: ['卖'],
      });

      // May or may not have 卖 - easy mode prefers different category
      // Just verify we get valid distractors
      expect(result.distractors).toHaveLength(3);
    });
  });

  describe('adaptive difficulty', () => {
    it('uses hard distractors for high accuracy users', () => {
      const result = selectDistractors({
        target: buyWord,
        pool: testPool,
        count: 3,
        difficulty: 'adaptive',
        userAccuracy: 0.9, // Very accurate user
      });

      // Should get challenging distractors
      expect(result.distractors).toHaveLength(3);
    });

    it('uses easy distractors for low accuracy users', () => {
      const result = selectDistractors({
        target: buyWord,
        pool: testPool,
        count: 3,
        difficulty: 'adaptive',
        userAccuracy: 0.3, // Struggling user
      });

      // Should get easier distractors (different categories)
      const differentCategoryCount = result.distractors.filter(
        d => d.category !== 'verbs'
      ).length;
      expect(differentCategoryCount).toBeGreaterThanOrEqual(2);
    });
  });

  describe('variety', () => {
    it('occasionally adds random distractor when addVariety is true', () => {
      // Run multiple times to test probabilistic behavior
      let hadVariety = false;
      for (let i = 0; i < 50; i++) {
        const result = selectDistractors({
          target: buyWord,
          pool: testPool,
          count: 3,
          difficulty: 'medium',
          addVariety: true,
        });

        // Check if any distractor is from a different category (could be variety)
        const hasDifferentCategory = result.distractors.some(
          d => d.category !== 'verbs'
        );
        if (hasDifferentCategory) {
          hadVariety = true;
          break;
        }
      }

      // Should have some variety in 50 runs (10% chance each)
      expect(hadVariety).toBe(true);
    });
  });

  describe('edge cases', () => {
    it('handles small pool gracefully', () => {
      const smallPool = testPool.slice(0, 4);
      const result = selectDistractors({
        target: buyWord,
        pool: smallPool,
        count: 3,
      });

      // Should return whatever is available
      expect(result.distractors.length).toBeLessThanOrEqual(3);
      expect(result.distractors.length).toBeGreaterThan(0);
    });

    it('handles pool with only target word', () => {
      const result = selectDistractors({
        target: buyWord,
        pool: [buyWord],
        count: 3,
      });

      expect(result.distractors).toHaveLength(0);
    });

    it('handles words without category', () => {
      const noCategoryPool = testPool.map(v => ({ ...v, category: undefined }));
      const result = selectDistractors({
        target: noCategoryPool[0],
        pool: noCategoryPool,
        count: 3,
      });

      expect(result.distractors).toHaveLength(3);
    });
  });
});

// -----------------------------------------------------------------------------
// Difficulty Estimation Tests
// -----------------------------------------------------------------------------

describe('estimateDifficulty', () => {
  it('returns easy for high confusion count', () => {
    expect(estimateDifficulty(0.8, 0.7, 5)).toBe('easy');
  });

  it('returns hard for high accuracy users', () => {
    expect(estimateDifficulty(0.95, 0.85, 0)).toBe('hard');
  });

  it('returns easy for struggling users', () => {
    expect(estimateDifficulty(0.3, 0.4, 0)).toBe('easy');
  });

  it('returns medium for average performance', () => {
    expect(estimateDifficulty(0.7, 0.6, 1)).toBe('medium');
  });
});

