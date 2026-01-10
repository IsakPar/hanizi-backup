/**
 * P0 Critical Tests: Queue Building
 *
 * Tests for buildQueue and computePriority - determines what words to study.
 * Pure functions, no DB mocking needed.
 */

import { buildQueue, computePriority } from '../../compute';
import { K, ScheduleState, TargetMeta, UserPosition } from '../../types';
import {
  createSchedule,
  createDueSchedule,
  createFutureSchedule,
  createMeta,
  createMetaAtLevel,
  createGapMeta,
  createCriticalMeta,
  createPosition,
  TEST_BASE_TIME,
  DAY,
  resetFactories,
  expectQueueOrder,
} from '../testUtils';

describe('computePriority', () => {
  beforeEach(() => {
    resetFactories();
  });

  const defaultPosition = createPosition({ cl: 4, cp: 100 }); // HSK 4, position 100

  // ═══════════════════════════════════════════════════════════════════════════
  // GATING RULES
  // ═══════════════════════════════════════════════════════════════════════════

  describe('gating rules', () => {
    it('excludes words beyond curriculum position', () => {
      const meta = createMeta({ pi: 150 }); // Position 150, user at 100
      const priority = computePriority(50, meta, defaultPosition);

      expect(priority).toBeNull();
    });

    it('includes words at or before curriculum position', () => {
      const meta = createMeta({ pi: 50 }); // Position 50, user at 100
      const priority = computePriority(50, meta, defaultPosition);

      expect(priority).not.toBeNull();
    });

    it('excludes words 2+ levels above user', () => {
      const meta = createMetaAtLevel('word-1', 6); // HSK 6, user at 4
      meta.pi = 50; // Valid position
      const priority = computePriority(50, meta, defaultPosition);

      expect(priority).toBeNull();
    });

    it('includes words 1 level above (I+1)', () => {
      const meta = createMetaAtLevel('word-1', 5); // HSK 5, user at 4
      meta.pi = 50;
      const priority = computePriority(50, meta, defaultPosition);

      expect(priority).not.toBeNull();
    });

    it('includes words at same level', () => {
      const meta = createMetaAtLevel('word-1', 4); // HSK 4, user at 4
      meta.pi = 50;
      const priority = computePriority(50, meta, defaultPosition);

      expect(priority).not.toBeNull();
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // HSK MASTERY ASSUMPTIONS
  // ═══════════════════════════════════════════════════════════════════════════

  describe('HSK mastery assumptions', () => {
    it('excludes words 2+ levels below (assumed mastered)', () => {
      const meta = createMetaAtLevel('word-1', 2); // HSK 2, user at HSK 4
      meta.pi = 50;
      const priority = computePriority(50, meta, defaultPosition);

      expect(priority).toBeNull();
    });

    it('excludes words 3+ levels below', () => {
      const meta = createMetaAtLevel('word-1', 1); // HSK 1, user at HSK 4
      meta.pi = 50;
      const priority = computePriority(50, meta, defaultPosition);

      expect(priority).toBeNull();
    });

    it('includes 1 level below only if boosted metric below threshold', () => {
      const meta = createMetaAtLevel('word-1', 3); // HSK 3, user at HSK 4
      meta.pi = 50;

      // Metric 0: boost = 0 + (100-0)*0.75 = 75 < 80 threshold → included
      const priorityVeryLow = computePriority(0, meta, defaultPosition);
      expect(priorityVeryLow).not.toBeNull();

      // Metric 20: boost = 20 + (100-20)*0.75 = 80 >= 80 threshold → excluded
      const priorityLow = computePriority(20, meta, defaultPosition);
      expect(priorityLow).toBeNull();

      // High metric definitely excluded
      const priorityHigh = computePriority(80, meta, defaultPosition);
      expect(priorityHigh).toBeNull();
    });

    it('gap words override mastery assumption', () => {
      const meta = createGapMeta('word-gap'); // Gap word
      meta.lv = 2; // HSK 2, user at HSK 4 (normally excluded)
      meta.pi = 50;

      const priority = computePriority(30, meta, defaultPosition);
      expect(priority).not.toBeNull();
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // PRIORITY CALCULATION
  // ═══════════════════════════════════════════════════════════════════════════

  describe('priority calculation', () => {
    it('lower metric = higher priority', () => {
      const meta = createMeta({ pi: 50, lv: 4 });

      const lowMetric = computePriority(20, meta, defaultPosition);
      const highMetric = computePriority(80, meta, defaultPosition);

      expect(lowMetric!).toBeGreaterThan(highMetric!);
    });

    it('critical words have floor priority', () => {
      const meta = createCriticalMeta('word-crit');
      meta.pi = 50;
      meta.lv = 4;

      const priority = computePriority(95, meta, defaultPosition);
      expect(priority!).toBeGreaterThanOrEqual(K.CF);
    });

    it('gap words get priority boost', () => {
      const gap = createGapMeta('word-gap');
      gap.pi = 50;
      gap.lv = 4;

      const normal = createMeta({ tid: 'word-normal', pi: 50, lv: 4 });

      const gapPriority = computePriority(50, gap, defaultPosition);
      const normalPriority = computePriority(50, normal, defaultPosition);

      expect(gapPriority!).toBeGreaterThan(normalPriority!);
    });

    it('fresher words (recent in curriculum) get boost', () => {
      // Word learned recently (position 98, user at 100)
      const fresh = createMeta({ tid: 'word-fresh', pi: 98, lv: 4 });
      // Word learned long ago (position 10)
      const old = createMeta({ tid: 'word-old', pi: 10, lv: 4 });

      const freshPriority = computePriority(50, fresh, defaultPosition);
      const oldPriority = computePriority(50, old, defaultPosition);

      expect(freshPriority!).toBeGreaterThan(oldPriority!);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // CONFIDENCE ADJUSTMENT
  // ═══════════════════════════════════════════════════════════════════════════

  describe('confidence adjustment', () => {
    it('low confidence regresses metric toward 50', () => {
      const meta = createMeta({ pi: 50, lv: 4 });

      // Schedule with low confidence
      const lowConfSchedule = createSchedule({ cf: 0.2 });

      // Same metric, but with low confidence should have different effective priority
      const withConfidence = computePriority(20, meta, defaultPosition, lowConfSchedule);
      const withoutConfidence = computePriority(20, meta, defaultPosition);

      // Low confidence regresses toward 50, so effective metric is higher
      // Higher metric = lower priority
      expect(withConfidence!).toBeLessThan(withoutConfidence!);
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// BUILD QUEUE
// ═══════════════════════════════════════════════════════════════════════════

describe('buildQueue', () => {
  beforeEach(() => {
    resetFactories();
  });

  const defaultPosition = createPosition({ cl: 4, cp: 100 });

  // Helper to set up test data
  function setupTestData(config: {
    schedules?: ScheduleState[];
    metrics?: Map<string, number>;
    metas?: Map<string, TargetMeta>;
  }) {
    return {
      schedules: config.schedules ?? [],
      metrics: config.metrics ?? new Map(),
      metas: config.metas ?? new Map(),
    };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // BASIC BEHAVIOR
  // ═══════════════════════════════════════════════════════════════════════════

  describe('basic behavior', () => {
    it('returns empty array when no schedules', () => {
      const queue = buildQueue([], new Map(), new Map(), defaultPosition, TEST_BASE_TIME);
      expect(queue).toEqual([]);
    });

    it('returns empty array when no metas', () => {
      const schedules = [createDueSchedule('word-1')];
      const queue = buildQueue(schedules, new Map(), new Map(), defaultPosition, TEST_BASE_TIME);
      expect(queue).toEqual([]);
    });

    it('includes due items with valid meta', () => {
      const schedules = [createDueSchedule('word-1')];
      const metrics = new Map([['word-1', 50]]);
      const metas = new Map([['word-1', createMeta({ tid: 'word-1', pi: 50, lv: 4 })]]);

      const queue = buildQueue(schedules, metrics, metas, defaultPosition, TEST_BASE_TIME);

      expect(queue).toHaveLength(1);
      expect(queue[0].tid).toBe('word-1');
    });

    it('excludes not-yet-due items from primary queue', () => {
      const schedules = [createFutureSchedule('word-1', 5)]; // Due in 5 days
      const metrics = new Map([['word-1', 50]]);
      const metas = new Map([['word-1', createMeta({ tid: 'word-1', pi: 50, lv: 4 })]]);

      const queue = buildQueue(schedules, metrics, metas, defaultPosition, TEST_BASE_TIME);

      // Not in primary queue (might be in rescue if weak)
      expect(queue.find(q => q.tid === 'word-1')).toBeUndefined();
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // PRIORITY ORDERING
  // ═══════════════════════════════════════════════════════════════════════════

  describe('priority ordering', () => {
    it('sorts by priority descending', () => {
      const schedules = [
        createDueSchedule('word-high'),
        createDueSchedule('word-mid'),
        createDueSchedule('word-low'),
      ];
      const metrics = new Map([
        ['word-high', 20], // Low metric = high priority
        ['word-mid', 50],
        ['word-low', 80], // High metric = low priority
      ]);
      const metas = new Map([
        ['word-high', createMeta({ tid: 'word-high', pi: 50, lv: 4 })],
        ['word-mid', createMeta({ tid: 'word-mid', pi: 50, lv: 4 })],
        ['word-low', createMeta({ tid: 'word-low', pi: 50, lv: 4 })],
      ]);

      const queue = buildQueue(schedules, metrics, metas, defaultPosition, TEST_BASE_TIME);

      expectQueueOrder(queue, ['word-high', 'word-mid', 'word-low']);
    });

    it('gap words appear first', () => {
      const schedules = [
        createDueSchedule('word-normal'),
        createDueSchedule('word-gap'),
      ];
      const metrics = new Map([
        ['word-normal', 30],
        ['word-gap', 60], // Higher metric but gap
      ]);
      const metas = new Map([
        ['word-normal', createMeta({ tid: 'word-normal', pi: 50, lv: 4 })],
        ['word-gap', createGapMeta('word-gap')],
      ]);
      metas.get('word-gap')!.pi = 50;
      metas.get('word-gap')!.lv = 4;

      const queue = buildQueue(schedules, metrics, metas, defaultPosition, TEST_BASE_TIME);

      expect(queue[0].tid).toBe('word-gap');
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // RESCUE QUEUE
  // ═══════════════════════════════════════════════════════════════════════════

  describe('rescue queue', () => {
    it('includes weak words almost due', () => {
      // Due in 2 days (within rescue window of 3 days)
      const schedules = [createFutureSchedule('word-rescue', 2)];
      const metrics = new Map([['word-rescue', 30]]); // Weak (<50)
      const metas = new Map([['word-rescue', createMeta({ tid: 'word-rescue', pi: 50, lv: 4 })]]);

      const queue = buildQueue(schedules, metrics, metas, defaultPosition, TEST_BASE_TIME);

      expect(queue.find(q => q.tid === 'word-rescue')).toBeDefined();
    });

    it('excludes strong words from rescue', () => {
      const schedules = [createFutureSchedule('word-strong', 2)];
      const metrics = new Map([['word-strong', 80]]); // Strong (>50)
      const metas = new Map([['word-strong', createMeta({ tid: 'word-strong', pi: 50, lv: 4 })]]);

      const queue = buildQueue(schedules, metrics, metas, defaultPosition, TEST_BASE_TIME);

      expect(queue.find(q => q.tid === 'word-strong')).toBeUndefined();
    });

    it('excludes words too far in future', () => {
      const schedules = [createFutureSchedule('word-far', 10)]; // 10 days out
      const metrics = new Map([['word-far', 30]]); // Weak
      const metas = new Map([['word-far', createMeta({ tid: 'word-far', pi: 50, lv: 4 })]]);

      const queue = buildQueue(schedules, metrics, metas, defaultPosition, TEST_BASE_TIME);

      expect(queue.find(q => q.tid === 'word-far')).toBeUndefined();
    });

    it('limits rescue items to max', () => {
      // Create more rescue candidates than limit
      const schedules: ScheduleState[] = [];
      const metrics = new Map<string, number>();
      const metas = new Map<string, TargetMeta>();

      for (let i = 0; i < 20; i++) {
        const tid = `word-rescue-${i}`;
        schedules.push(createFutureSchedule(tid, 2));
        metrics.set(tid, 30); // All weak
        metas.set(tid, createMeta({ tid, pi: 50, lv: 4 }));
      }

      const queue = buildQueue(schedules, metrics, metas, defaultPosition, TEST_BASE_TIME);

      // Max rescue is K.RM (10)
      expect(queue.length).toBeLessThanOrEqual(K.RM);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // LIMITS
  // ═══════════════════════════════════════════════════════════════════════════

  describe('limits', () => {
    it('respects max items parameter', () => {
      const schedules: ScheduleState[] = [];
      const metrics = new Map<string, number>();
      const metas = new Map<string, TargetMeta>();

      for (let i = 0; i < 50; i++) {
        const tid = `word-${i}`;
        schedules.push(createDueSchedule(tid));
        metrics.set(tid, 50);
        metas.set(tid, createMeta({ tid, pi: 50, lv: 4 }));
      }

      const queue = buildQueue(schedules, metrics, metas, defaultPosition, TEST_BASE_TIME, 10);

      expect(queue).toHaveLength(10);
    });

    it('returns all if less than max', () => {
      const schedules = [
        createDueSchedule('word-1'),
        createDueSchedule('word-2'),
      ];
      const metrics = new Map([
        ['word-1', 50],
        ['word-2', 50],
      ]);
      const metas = new Map([
        ['word-1', createMeta({ tid: 'word-1', pi: 50, lv: 4 })],
        ['word-2', createMeta({ tid: 'word-2', pi: 50, lv: 4 })],
      ]);

      const queue = buildQueue(schedules, metrics, metas, defaultPosition, TEST_BASE_TIME, 100);

      expect(queue).toHaveLength(2);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // MASTERY FILTERING
  // ═══════════════════════════════════════════════════════════════════════════

  describe('mastery filtering', () => {
    it('excludes assumed mastered words from queue', () => {
      const schedules = [
        createDueSchedule('word-mastered'),
        createDueSchedule('word-current'),
      ];
      const metrics = new Map([
        ['word-mastered', 40], // Would show if not mastered
        ['word-current', 40],
      ]);
      const metas = new Map([
        ['word-mastered', createMeta({ tid: 'word-mastered', pi: 50, lv: 2 })], // HSK 2
        ['word-current', createMeta({ tid: 'word-current', pi: 50, lv: 4 })], // HSK 4
      ]);

      const queue = buildQueue(schedules, metrics, metas, defaultPosition, TEST_BASE_TIME);

      expect(queue.find(q => q.tid === 'word-mastered')).toBeUndefined();
      expect(queue.find(q => q.tid === 'word-current')).toBeDefined();
    });

    it('includes gap words despite mastery level', () => {
      const schedules = [createDueSchedule('word-gap')];
      const metrics = new Map([['word-gap', 40]]);

      const gapMeta = createGapMeta('word-gap');
      gapMeta.lv = 2; // HSK 2 (would be excluded normally)
      gapMeta.pi = 50;

      const metas = new Map([['word-gap', gapMeta]]);

      const queue = buildQueue(schedules, metrics, metas, defaultPosition, TEST_BASE_TIME);

      expect(queue.find(q => q.tid === 'word-gap')).toBeDefined();
    });
  });
});

