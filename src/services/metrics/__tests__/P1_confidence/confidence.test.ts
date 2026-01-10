/**
 * P1 Tests: Confidence Tracking
 *
 * Tests for prediction accuracy and personalized decay rates.
 * These are pure functions testing the confidence module.
 */

import {
  predictedWeak,
  actuallyWeak,
  classifyPrediction,
  calculateConfidenceUpdate,
  getEffectiveMetric,
  updateScheduleConfidence,
} from '../../engine/confidence';
import { K } from '../../types';
import {
  createSchedule,
  createHighConfidenceSchedule,
  createLowConfidenceSchedule,
  TEST_BASE_TIME,
  resetFactories,
  expectMetricInRange,
} from '../testUtils';

describe('predictedWeak', () => {
  it('returns true when metric below threshold (50)', () => {
    expect(predictedWeak(49)).toBe(true);
    expect(predictedWeak(30)).toBe(true);
    expect(predictedWeak(0)).toBe(true);
  });

  it('returns false when metric at or above threshold', () => {
    expect(predictedWeak(50)).toBe(false);
    expect(predictedWeak(51)).toBe(false);
    expect(predictedWeak(100)).toBe(false);
  });

  it('handles boundary exactly at threshold', () => {
    expect(predictedWeak(K.WT)).toBe(false); // 50 is NOT weak
    expect(predictedWeak(K.WT - 0.001)).toBe(true);
  });
});

describe('actuallyWeak', () => {
  it('returns true when wrong', () => {
    expect(actuallyWeak(false, 1000)).toBe(true);
    expect(actuallyWeak(false, 10000)).toBe(true);
  });

  it('returns true when correct but slow (> 5s)', () => {
    expect(actuallyWeak(true, 5001)).toBe(true);
    expect(actuallyWeak(true, 10000)).toBe(true);
  });

  it('returns false when correct and fast', () => {
    expect(actuallyWeak(true, 4999)).toBe(false);
    expect(actuallyWeak(true, 1000)).toBe(false);
  });

  it('handles boundary exactly at threshold', () => {
    expect(actuallyWeak(true, K.FRT)).toBe(false); // 5000ms is NOT slow
    expect(actuallyWeak(true, K.FRT + 1)).toBe(true);
  });
});

describe('classifyPrediction', () => {
  describe('false positive (predicted weak, was strong)', () => {
    it('detects when metric was low but user was fast and correct', () => {
      const result = classifyPrediction({
        targetId: 'word-1',
        previousMetric: 30, // Predicted weak
        wasCorrect: true,
        responseMs: 1500, // Fast
      });

      expect(result.wasFalsePositive).toBe(true);
      expect(result.wasFalseNegative).toBe(false);
      expect(result.wasCorrectPrediction).toBe(false);
    });
  });

  describe('false negative (predicted strong, was weak)', () => {
    it('detects when metric was high but user failed', () => {
      const result = classifyPrediction({
        targetId: 'word-1',
        previousMetric: 80, // Predicted strong
        wasCorrect: false,
        responseMs: 3000,
      });

      expect(result.wasFalseNegative).toBe(true);
      expect(result.wasFalsePositive).toBe(false);
      expect(result.wasCorrectPrediction).toBe(false);
    });

    it('detects when metric was high but user was slow', () => {
      const result = classifyPrediction({
        targetId: 'word-1',
        previousMetric: 70, // Predicted strong
        wasCorrect: true,
        responseMs: 8000, // Slow
      });

      expect(result.wasFalseNegative).toBe(true);
    });
  });

  describe('correct predictions', () => {
    it('detects weak prediction confirmed by failure', () => {
      const result = classifyPrediction({
        targetId: 'word-1',
        previousMetric: 30, // Predicted weak
        wasCorrect: false, // Actually weak
        responseMs: 5000,
      });

      expect(result.wasCorrectPrediction).toBe(true);
      expect(result.wasFalsePositive).toBe(false);
      expect(result.wasFalseNegative).toBe(false);
    });

    it('detects strong prediction confirmed by fast correct', () => {
      const result = classifyPrediction({
        targetId: 'word-1',
        previousMetric: 80, // Predicted strong
        wasCorrect: true,
        responseMs: 1500, // Fast correct
      });

      expect(result.wasCorrectPrediction).toBe(true);
    });
  });

  describe('edge cases', () => {
    it('handles metric exactly at threshold', () => {
      const result = classifyPrediction({
        targetId: 'word-1',
        previousMetric: 50, // Exactly at threshold (NOT weak)
        wasCorrect: true,
        responseMs: 2000,
      });

      // Predicted strong (50 is not weak), was strong = correct prediction
      expect(result.wasCorrectPrediction).toBe(true);
    });

    it('handles response time exactly at threshold', () => {
      const result = classifyPrediction({
        targetId: 'word-1',
        previousMetric: 30, // Predicted weak
        wasCorrect: true,
        responseMs: 5000, // Exactly at threshold (NOT slow)
      });

      // Was fast + correct = actually strong = false positive
      expect(result.wasFalsePositive).toBe(true);
    });
  });
});

describe('calculateConfidenceUpdate', () => {
  beforeEach(() => {
    resetFactories();
  });

  describe('correct prediction increases confidence', () => {
    it('increments cf on correct prediction', () => {
      const schedule = createSchedule({ cf: 0.5 });
      const result = calculateConfidenceUpdate(schedule, {
        targetId: 'word-1',
        previousMetric: 30, // Weak
        wasCorrect: false, // Confirmed weak
        responseMs: 3000,
      });

      expect(result.newConfidence).toBeGreaterThan(0.5);
      expect(result.newConfidence).toBe(0.5 + K.CFI);
    });
  });

  describe('false positive adjustments', () => {
    it('decreases confidence on false positive', () => {
      const schedule = createSchedule({ cf: 0.7 });
      const result = calculateConfidenceUpdate(schedule, {
        targetId: 'word-1',
        previousMetric: 30, // Predicted weak
        wasCorrect: true,
        responseMs: 1000, // But was fast/strong
      });

      expect(result.wasFalsePositive).toBe(true);
      expect(result.newConfidence).toBeLessThan(0.7);
    });

    it('increases decay rate on false positive (slows decay)', () => {
      const schedule = createSchedule({ dr: 1.0 });
      const result = calculateConfidenceUpdate(schedule, {
        targetId: 'word-1',
        previousMetric: 30,
        wasCorrect: true,
        responseMs: 1000,
      });

      expect(result.newDecayRate).toBeGreaterThan(1.0);
      expect(result.newDecayRate).toBe(1.0 * K.DRI_FP); // 1.15
    });
  });

  describe('false negative adjustments', () => {
    it('decreases confidence on false negative', () => {
      const schedule = createSchedule({ cf: 0.7 });
      const result = calculateConfidenceUpdate(schedule, {
        targetId: 'word-1',
        previousMetric: 80, // Predicted strong
        wasCorrect: false, // But was wrong
        responseMs: 3000,
      });

      expect(result.wasFalseNegative).toBe(true);
      expect(result.newConfidence).toBeLessThan(0.7);
    });

    it('decreases decay rate on false negative (speeds decay)', () => {
      const schedule = createSchedule({ dr: 1.0 });
      const result = calculateConfidenceUpdate(schedule, {
        targetId: 'word-1',
        previousMetric: 80,
        wasCorrect: false,
        responseMs: 3000,
      });

      expect(result.newDecayRate).toBeLessThan(1.0);
      expect(result.newDecayRate).toBe(1.0 * K.DRD_FN); // 0.85
    });
  });

  describe('bounds enforcement', () => {
    it('confidence never exceeds 1.0', () => {
      const schedule = createSchedule({ cf: 0.99 });
      const result = calculateConfidenceUpdate(schedule, {
        targetId: 'word-1',
        previousMetric: 80,
        wasCorrect: true,
        responseMs: 1000,
      });

      expect(result.newConfidence).toBeLessThanOrEqual(K.CFU);
    });

    it('confidence never goes below 0.1', () => {
      const schedule = createSchedule({ cf: 0.12 });
      const result = calculateConfidenceUpdate(schedule, {
        targetId: 'word-1',
        previousMetric: 30,
        wasCorrect: true,
        responseMs: 1000,
      });

      expect(result.newConfidence).toBeGreaterThanOrEqual(K.CFL);
    });

    it('decay rate never exceeds 2.5', () => {
      const schedule = createSchedule({ dr: 2.4 });
      const result = calculateConfidenceUpdate(schedule, {
        targetId: 'word-1',
        previousMetric: 30,
        wasCorrect: true,
        responseMs: 1000,
      });

      expect(result.newDecayRate).toBeLessThanOrEqual(K.DRU);
    });

    it('decay rate never goes below 0.5', () => {
      const schedule = createSchedule({ dr: 0.55 });
      const result = calculateConfidenceUpdate(schedule, {
        targetId: 'word-1',
        previousMetric: 80,
        wasCorrect: false,
        responseMs: 3000,
      });

      expect(result.newDecayRate).toBeGreaterThanOrEqual(K.DRL);
    });
  });
});

describe('getEffectiveMetric', () => {
  it('full confidence returns raw metric', () => {
    const result = getEffectiveMetric(80, 1.0);
    expect(result).toBe(80);
  });

  it('zero confidence clamps to minimum (0.1)', () => {
    // Confidence 0 clamps to 0.1 (K.CFL)
    // 80 * 0.1 + 50 * 0.9 = 8 + 45 = 53
    const result = getEffectiveMetric(80, 0);
    expect(result).toBe(53);
  });

  it('half confidence regresses halfway to 50', () => {
    // Raw 80, cf 0.5 → 80*0.5 + 50*0.5 = 40 + 25 = 65
    const result = getEffectiveMetric(80, 0.5);
    expect(result).toBe(65);
  });

  it('low confidence regresses toward 50', () => {
    // Raw 20, cf 0.2 → 20*0.2 + 50*0.8 = 4 + 40 = 44
    const result = getEffectiveMetric(20, 0.2);
    expect(result).toBe(44);
  });

  it('handles confidence below minimum (clamps to 0.1)', () => {
    const result = getEffectiveMetric(80, 0.05); // Below CFL
    // Should clamp to 0.1: 80*0.1 + 50*0.9 = 53
    const expected = getEffectiveMetric(80, 0.1);
    expect(result).toBe(expected);
    expect(result).toBe(53);
  });

  it('handles confidence above maximum (clamps)', () => {
    const result = getEffectiveMetric(80, 1.5); // Above CFU
    // Should clamp to 1.0
    expect(result).toBe(80);
  });
});

describe('updateScheduleConfidence', () => {
  beforeEach(() => {
    resetFactories();
  });

  it('updates confidence and decay rate', () => {
    const schedule = createSchedule({ tid: 'word-1', cf: 0.5, dr: 1.0, fp: 0, fn: 0 });
    const updated = updateScheduleConfidence(schedule, {
      targetId: 'word-1',
      previousMetric: 30, // Weak prediction
      wasCorrect: true, // But was strong
      responseMs: 1000, // And fast
    });

    // False positive should have been detected
    expect(updated.cf).toBeLessThan(0.5);
    expect(updated.dr).toBeGreaterThan(1.0);
    expect(updated.fp).toBe(1);
    expect(updated.fn).toBe(0);
  });

  it('increments false positive counter', () => {
    const schedule = createSchedule({ tid: 'word-1', fp: 3 });
    const updated = updateScheduleConfidence(schedule, {
      targetId: 'word-1',
      previousMetric: 30,
      wasCorrect: true,
      responseMs: 1000,
    });

    expect(updated.fp).toBe(4);
  });

  it('increments false negative counter', () => {
    const schedule = createSchedule({ tid: 'word-1', fn: 2 });
    const updated = updateScheduleConfidence(schedule, {
      targetId: 'word-1',
      previousMetric: 80,
      wasCorrect: false,
      responseMs: 3000,
    });

    expect(updated.fn).toBe(3);
  });

  it('preserves other schedule fields', () => {
    const schedule = createSchedule({
      tid: 'word-1',
      iv: 7,
      ef: 2.3,
      nd: TEST_BASE_TIME + 10000,
      cs: 5,
    });

    const updated = updateScheduleConfidence(schedule, {
      targetId: 'word-1',
      previousMetric: 50,
      wasCorrect: true,
      responseMs: 2000,
    });

    expect(updated.tid).toBe('word-1');
    expect(updated.iv).toBe(7);
    expect(updated.ef).toBe(2.3);
    expect(updated.cs).toBe(5);
  });
});

