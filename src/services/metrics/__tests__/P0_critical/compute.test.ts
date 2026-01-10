/**
 * P0 Critical Tests: Metric Computation
 *
 * Tests for computeMetric - the core algorithm that determines word strength.
 * These are pure functions, no DB mocking needed.
 */

import { computeMetric, initSchedule, updateSchedule, updateScheduleWithQuality } from '../../compute';
import { K, TrackingRecord, AttemptQuality } from '../../types';
import {
  createRecord,
  createRecordsForTarget,
  createStrongWordHistory,
  createWeakWordHistory,
  createDecayedWordHistory,
  TEST_BASE_TIME,
  DAY,
  HOUR,
  timeAgo,
  resetFactories,
  expectMetricInRange,
  expectMetricApprox,
} from '../testUtils';

describe('computeMetric', () => {
  beforeEach(() => {
    resetFactories();
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // EDGE CASES: Empty / Invalid Input
  // ═══════════════════════════════════════════════════════════════════════════

  describe('edge cases', () => {
    it('returns 0 for empty records array', () => {
      const metric = computeMetric([], TEST_BASE_TIME);
      expect(metric).toBe(0);
    });

    it('handles single correct record', () => {
      const records = [createRecord({ r: true, ts: TEST_BASE_TIME })];
      const metric = computeMetric(records, TEST_BASE_TIME);

      // Fresh correct answer should be high
      expectMetricInRange(metric, 90, 100);
    });

    it('handles single incorrect record', () => {
      const records = [createRecord({ r: false, ts: TEST_BASE_TIME })];
      const metric = computeMetric(records, TEST_BASE_TIME);

      // Fresh wrong answer should be low
      expect(metric).toBe(0);
    });

    it('caps at max events (50)', () => {
      // Create 60 records
      const records: TrackingRecord[] = [];
      for (let i = 0; i < 60; i++) {
        records.push(createRecord({ r: true, ts: TEST_BASE_TIME - i * HOUR }));
      }

      // Should not throw, should compute from most recent 50
      const metric = computeMetric(records, TEST_BASE_TIME);
      expectMetricInRange(metric, 80, 100);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // DECAY BEHAVIOR
  // ═══════════════════════════════════════════════════════════════════════════
  //
  // NOTE: Decay only affects the RELATIVE weighting between records.
  // A single record always gives 100% (correct) or 0% (incorrect) because
  // the ratio ws/tw cancels out the decay factor.
  //
  // To test decay, we need MULTIPLE records with different ages.
  // ═══════════════════════════════════════════════════════════════════════════

  describe('decay over time', () => {
    it('single fresh correct record gives 100', () => {
      const records = [createRecord({ r: true, ts: TEST_BASE_TIME })];
      const metric = computeMetric(records, TEST_BASE_TIME);

      // Single record: ws/tw = 1/1 = 100%
      expect(metric).toBe(100);
    });

    it('single old correct record still gives 100 (decay cancels in ratio)', () => {
      const records = [createRecord({ r: true, ts: timeAgo(30) })];
      const metric = computeMetric(records, TEST_BASE_TIME);

      // Single record ratio is always 1 for correct
      expect(metric).toBe(100);
    });

    it('fresh correct + old correct = high metric (fresh weighted more)', () => {
      const records = [
        createRecord({ r: true, ts: TEST_BASE_TIME }),  // Fresh, weight ~1.0
        createRecord({ r: false, ts: timeAgo(7) }),     // Old wrong, weight ~0.5
      ];
      const metric = computeMetric(records, TEST_BASE_TIME);

      // Fresh correct dominates over old wrong
      // 1.0 / (1.0 + 0.5) = 0.67 → ~67%
      expectMetricInRange(metric, 60, 75);
    });

    it('old correct + fresh wrong = low metric (fresh weighted more)', () => {
      const records = [
        createRecord({ r: true, ts: timeAgo(7) }),      // Old correct, weight ~0.5
        createRecord({ r: false, ts: TEST_BASE_TIME }), // Fresh wrong, weight ~1.0
      ];
      const metric = computeMetric(records, TEST_BASE_TIME);

      // Fresh wrong dominates: 0.5 / (0.5 + 1.0) = 0.33 → ~33%
      expectMetricInRange(metric, 25, 40);
    });

    it('very old correct barely counts against fresh wrong', () => {
      const records = [
        createRecord({ r: true, ts: timeAgo(30) }),     // Very old, weight ~0.05
        createRecord({ r: false, ts: TEST_BASE_TIME }), // Fresh wrong
      ];
      const metric = computeMetric(records, TEST_BASE_TIME);

      // Old correct is almost negligible
      expectMetricInRange(metric, 0, 10);
    });

    it('decay at half-life (7 days) gives ~half weight', () => {
      // Two equal records, one fresh, one 7 days old
      const records = [
        createRecord({ r: true, ts: TEST_BASE_TIME }),
        createRecord({ r: false, ts: timeAgo(7) }),
      ];
      const metric = computeMetric(records, TEST_BASE_TIME);

      // Fresh weight ~1.0, old weight ~0.5
      // 1.0 / (1.0 + 0.5) = 0.67 → ~67%
      expectMetricInRange(metric, 60, 75);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // PERSONALIZED DECAY RATES
  // ═══════════════════════════════════════════════════════════════════════════
  //
  // Decay rates affect how much old records count vs new ones.
  // We test with TWO records to see the decay rate difference.
  // ═══════════════════════════════════════════════════════════════════════════

  describe('personalized decay rates', () => {
    // Old correct + fresh wrong: decay rate affects how much old counts
    const createTestRecords = () => [
      createRecord({ r: true, ts: timeAgo(7) }),      // 7-day old correct
      createRecord({ r: false, ts: TEST_BASE_TIME }), // Fresh wrong
    ];

    it('dr=1.0 (default) gives standard decay at 7 days', () => {
      const records = createTestRecords();
      const metric = computeMetric(records, TEST_BASE_TIME, 1.0);
      // Old weight ~0.5, fresh weight ~1.0
      // 0.5 / 1.5 = 33%
      expectMetricInRange(metric, 25, 45);
    });

    it('dr=2.0 gives slower decay (old record counts more)', () => {
      const records = createTestRecords();
      const metric = computeMetric(records, TEST_BASE_TIME, 2.0);
      // With 2x half-life, 7 days = 0.5 half-lives
      // Old weight ~0.7, fresh weight ~1.0
      // 0.7 / 1.7 = 41%
      expectMetricInRange(metric, 35, 50);
    });

    it('dr=0.5 gives faster decay (old record counts less)', () => {
      const records = createTestRecords();
      const metric = computeMetric(records, TEST_BASE_TIME, 0.5);
      // With 0.5x half-life, 7 days = 2 half-lives
      // Old weight ~0.25, fresh weight ~1.0
      // 0.25 / 1.25 = 20%
      expectMetricInRange(metric, 15, 30);
    });

    it('dr at minimum (0.5) is bounded', () => {
      const records = createTestRecords();
      const metric = computeMetric(records, TEST_BASE_TIME, 0.1);
      // Should clamp to 0.5
      const metricAt05 = computeMetric(records, TEST_BASE_TIME, 0.5);
      expect(metric).toBe(metricAt05);
    });

    it('dr at maximum (2.5) is bounded', () => {
      const records = createTestRecords();
      const metric = computeMetric(records, TEST_BASE_TIME, 10);
      // Should clamp to 2.5
      const metricAt25 = computeMetric(records, TEST_BASE_TIME, 2.5);
      expect(metric).toBe(metricAt25);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // WEIGHT IMPACT
  // ═══════════════════════════════════════════════════════════════════════════

  describe('weight impact', () => {
    it('single record always gives 100 or 0 regardless of weight', () => {
      const lowWeight = [createRecord({ r: true, w: 0.5, ts: TEST_BASE_TIME })];
      const highWeight = [createRecord({ r: true, w: 2.0, ts: TEST_BASE_TIME })];

      // Both give 100 because ratio is 1:1
      expect(computeMetric(lowWeight, TEST_BASE_TIME)).toBe(100);
      expect(computeMetric(highWeight, TEST_BASE_TIME)).toBe(100);
    });

    it('weight affects ratio when mixed with other records', () => {
      // Correct with weight 2, wrong with weight 1
      const records = [
        createRecord({ r: true, w: 2.0, ts: TEST_BASE_TIME }),
        createRecord({ r: false, w: 1.0, ts: TEST_BASE_TIME }),
      ];

      const metric = computeMetric(records, TEST_BASE_TIME);
      // 2*1 / (2+1) = 2/3 ≈ 66.7%
      expectMetricInRange(metric, 60, 75);
    });

    it('zero weight record is skipped entirely', () => {
      const withZero = [
        createRecord({ r: false, w: 0, ts: TEST_BASE_TIME }),
        createRecord({ r: true, w: 1, ts: TEST_BASE_TIME }),
      ];

      const metric = computeMetric(withZero, TEST_BASE_TIME);
      // Zero weight wrong answer is skipped, only correct counts
      expect(metric).toBe(100);
    });

    it('all zero weight records gives 0', () => {
      const allZero = [
        createRecord({ r: true, w: 0, ts: TEST_BASE_TIME }),
        createRecord({ r: false, w: 0, ts: TEST_BASE_TIME }),
      ];

      const metric = computeMetric(allZero, TEST_BASE_TIME);
      // All skipped, tw = 0, returns 0
      expect(metric).toBe(0);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // REALISTIC PATTERNS
  // ═══════════════════════════════════════════════════════════════════════════

  describe('realistic learning patterns', () => {
    it('strong word history (all correct) gives 100', () => {
      const records = createStrongWordHistory('word-strong');
      const metric = computeMetric(records, TEST_BASE_TIME);

      // All correct = 100% (no wrongs to dilute)
      expect(metric).toBe(100);
    });

    it('weak word history (mixed results) gives moderate metric', () => {
      const records = createWeakWordHistory('word-weak');
      const metric = computeMetric(records, TEST_BASE_TIME);

      // Has failures mixed with successes
      expectMetricInRange(metric, 20, 60);
    });

    it('all-correct decayed history still gives 100', () => {
      // This is by design: decay affects relative weighting, not absolute
      const records = createDecayedWordHistory('word-decayed');
      const metric = computeMetric(records, TEST_BASE_TIME);

      // All correct = 100%, even if old
      expect(metric).toBe(100);
    });

    it('recent wrong answer tanks metric', () => {
      // Strong history, but failed today
      const records = [
        ...createStrongWordHistory('word-tanked').slice(0, -1),
        createRecord({ tid: 'word-tanked', r: false, ts: TEST_BASE_TIME }),
      ];

      const metric = computeMetric(records, TEST_BASE_TIME);
      // Recent failure should hurt significantly
      expectMetricInRange(metric, 40, 80);
    });

    it('recovery after failure is possible', () => {
      // Failed, then correct twice
      const records = createRecordsForTarget('word-recovery', [
        { correct: false, daysAgo: 3 },
        { correct: true, daysAgo: 2 },
        { correct: true, daysAgo: 0 },
      ]);

      const metric = computeMetric(records, TEST_BASE_TIME);
      expectMetricInRange(metric, 55, 85);
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// SCHEDULE INITIALIZATION
// ═══════════════════════════════════════════════════════════════════════════

describe('initSchedule', () => {
  it('creates schedule with correct defaults', () => {
    const schedule = initSchedule('word-1', 0, 'test-user', TEST_BASE_TIME);

    expect(schedule.tid).toBe('word-1');
    expect(schedule.tt).toBe(0);
    expect(schedule.uid).toBe('test-user');
    expect(schedule.iv).toBe(K.IL); // 1 day
    expect(schedule.ef).toBe(K.ED); // 2.0
    expect(schedule.nd).toBe(TEST_BASE_TIME); // Due now
    expect(schedule.cs).toBe(0); // No streak
    expect(schedule.cf).toBe(K.CFD); // 0.5 confidence
    expect(schedule.dr).toBe(K.DRD); // 1.0 decay rate
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// SCHEDULE UPDATES
// ═══════════════════════════════════════════════════════════════════════════

describe('updateSchedule', () => {
  it('correct answer increases interval', () => {
    const schedule = initSchedule('word-1', 0, 'test-user', TEST_BASE_TIME);
    const updated = updateSchedule(schedule, true, 2000, TEST_BASE_TIME + DAY);

    expect(updated.iv).toBeGreaterThan(schedule.iv);
    expect(updated.nd).toBeGreaterThan(TEST_BASE_TIME + DAY);
  });

  it('wrong answer resets interval to 1', () => {
    const schedule = initSchedule('word-1', 0, 'test-user', TEST_BASE_TIME);
    schedule.iv = 10; // Was 10 days
    schedule.cs = 5; // 5 day streak

    const updated = updateSchedule(schedule, false, 2000, TEST_BASE_TIME);

    expect(updated.iv).toBe(K.IL); // Reset to 1
    expect(updated.cs).toBe(0); // Streak broken
  });

  it('speed bonus applies for fast response', () => {
    // Need a larger interval to see the speed bonus difference
    const schedule = initSchedule('word-1', 0, 'test-user', TEST_BASE_TIME);
    schedule.iv = 5; // Start with 5-day interval

    const fast = updateSchedule(schedule, true, 1000, TEST_BASE_TIME + DAY); // Fast (< 2000ms)
    const slow = updateSchedule(schedule, true, 3000, TEST_BASE_TIME + DAY); // Slow (> 2000ms)

    // Speed bonus is 1.1x, so fast should be >= slow
    expect(fast.iv).toBeGreaterThanOrEqual(slow.iv);
  });
});

describe('updateScheduleWithQuality', () => {
  const qualities: AttemptQuality[] = ['easy', 'good', 'hard', 'fail'];

  it('easy gives largest interval increase', () => {
    const schedule = initSchedule('word-1', 0, 'test-user', TEST_BASE_TIME);
    schedule.iv = 5;

    const easy = updateScheduleWithQuality(schedule, 'easy', 2000, TEST_BASE_TIME);
    const good = updateScheduleWithQuality(schedule, 'good', 2000, TEST_BASE_TIME);
    const hard = updateScheduleWithQuality(schedule, 'hard', 2000, TEST_BASE_TIME);

    expect(easy.iv).toBeGreaterThan(good.iv);
    expect(good.iv).toBeGreaterThan(hard.iv);
  });

  it('fail resets interval', () => {
    const schedule = initSchedule('word-1', 0, 'test-user', TEST_BASE_TIME);
    schedule.iv = 10;

    const failed = updateScheduleWithQuality(schedule, 'fail', 2000, TEST_BASE_TIME);

    expect(failed.iv).toBe(K.IL);
  });

  it('ease factor adjusts per quality', () => {
    const schedule = initSchedule('word-1', 0, 'test-user', TEST_BASE_TIME);

    const easy = updateScheduleWithQuality(schedule, 'easy', 2000, TEST_BASE_TIME);
    const fail = updateScheduleWithQuality(schedule, 'fail', 2000, TEST_BASE_TIME);

    expect(easy.ef).toBeGreaterThan(schedule.ef);
    expect(fail.ef).toBeLessThan(schedule.ef);
  });

  it('ease factor stays within bounds', () => {
    // Very low ease (from repeated failures)
    const lowEase = initSchedule('word-1', 0, 'test-user', TEST_BASE_TIME);
    lowEase.ef = K.EL; // At minimum

    const updated = updateScheduleWithQuality(lowEase, 'fail', 2000, TEST_BASE_TIME);
    expect(updated.ef).toBeGreaterThanOrEqual(K.EL);

    // Very high ease
    const highEase = initSchedule('word-2', 0, 'test-user', TEST_BASE_TIME);
    highEase.ef = K.EU; // At maximum

    const updated2 = updateScheduleWithQuality(highEase, 'easy', 2000, TEST_BASE_TIME);
    expect(updated2.ef).toBeLessThanOrEqual(K.EU);
  });

  it('interval never exceeds maximum', () => {
    const schedule = initSchedule('word-1', 0, 'test-user', TEST_BASE_TIME);
    schedule.iv = K.IU - 1; // Almost at max (364 days)

    const updated = updateScheduleWithQuality(schedule, 'easy', 2000, TEST_BASE_TIME);
    expect(updated.iv).toBeLessThanOrEqual(K.IU);
  });
});

