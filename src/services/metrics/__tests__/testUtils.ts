/**
 * Test Utilities for Smart Layer
 *
 * Provides factories, mocks, and helpers for robust testing.
 * These are the building blocks for all test files.
 */

import {
  TrackingRecord,
  ScheduleState,
  TargetMeta,
  UserPosition,
  K,
} from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// TIME UTILITIES
// ═══════════════════════════════════════════════════════════════════════════

/** Base timestamp for tests - Jan 15, 2026, 12:00 UTC */
export const TEST_BASE_TIME = new Date('2026-01-15T12:00:00Z').getTime();

/** One day in ms */
export const DAY = K.D;

/** One hour in ms */
export const HOUR = 3600000;

/** One minute in ms */
export const MINUTE = 60000;

/**
 * Create a timestamp relative to TEST_BASE_TIME
 * @param daysAgo - Negative for past, positive for future
 */
export function timeAgo(daysAgo: number): number {
  return TEST_BASE_TIME - daysAgo * DAY;
}

/**
 * Create a timestamp at specific hours ago
 */
export function hoursAgo(hours: number): number {
  return TEST_BASE_TIME - hours * HOUR;
}

/**
 * Get a date string (YYYY-MM-DD) from timestamp
 */
export function toDateString(ts: number): string {
  return new Date(ts).toISOString().split('T')[0];
}

/**
 * Get a month string (YYYY-MM) from timestamp
 */
export function toMonthString(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// ═══════════════════════════════════════════════════════════════════════════
// RECORD FACTORY
// ═══════════════════════════════════════════════════════════════════════════

let recordIdCounter = 0;

export interface RecordOptions {
  id?: string;
  uid?: string;
  tid?: string;
  tt?: 0 | 1;
  m?: number;
  r?: boolean;
  d?: number;
  ts?: number;
  w?: number;
  s?: boolean;
}

/**
 * Create a TrackingRecord with sensible defaults
 */
export function createRecord(options: RecordOptions = {}): TrackingRecord {
  recordIdCounter++;
  return {
    id: options.id ?? `rec-${recordIdCounter}`,
    uid: options.uid ?? 'test-user',
    tid: options.tid ?? `word-${recordIdCounter}`,
    tt: options.tt ?? 0,
    m: options.m ?? 2, // quiz mode
    r: options.r ?? true,
    d: options.d ?? 2000,
    ts: options.ts ?? TEST_BASE_TIME,
    w: options.w ?? 1.0,
    s: options.s ?? false,
  };
}

/**
 * Create multiple records for the same target
 */
export function createRecordsForTarget(
  tid: string,
  configs: Array<{ correct: boolean; daysAgo: number; weight?: number; durationMs?: number }>
): TrackingRecord[] {
  return configs.map((cfg, i) =>
    createRecord({
      tid,
      r: cfg.correct,
      ts: timeAgo(cfg.daysAgo),
      w: cfg.weight ?? 1.0,
      d: cfg.durationMs ?? 2000,
      id: `${tid}-rec-${i}`,
    })
  );
}

/**
 * Create a "perfect" learning history for a word
 * 5 correct answers over 2 weeks
 */
export function createStrongWordHistory(tid: string): TrackingRecord[] {
  return createRecordsForTarget(tid, [
    { correct: true, daysAgo: 14 },
    { correct: true, daysAgo: 10 },
    { correct: true, daysAgo: 6 },
    { correct: true, daysAgo: 3 },
    { correct: true, daysAgo: 1 },
  ]);
}

/**
 * Create a "struggling" learning history for a word
 * Mixed results with recent failures
 */
export function createWeakWordHistory(tid: string): TrackingRecord[] {
  return createRecordsForTarget(tid, [
    { correct: true, daysAgo: 14 },
    { correct: false, daysAgo: 10 },
    { correct: false, daysAgo: 6 },
    { correct: true, daysAgo: 3 },
    { correct: false, daysAgo: 1 },
  ]);
}

/**
 * Create a "decayed" word - was strong, now old
 */
export function createDecayedWordHistory(tid: string): TrackingRecord[] {
  return createRecordsForTarget(tid, [
    { correct: true, daysAgo: 30 },
    { correct: true, daysAgo: 28 },
    { correct: true, daysAgo: 25 },
  ]);
}

// ═══════════════════════════════════════════════════════════════════════════
// SCHEDULE FACTORY
// ═══════════════════════════════════════════════════════════════════════════

let scheduleIdCounter = 0;

export interface ScheduleOptions {
  tid?: string;
  tt?: 0 | 1;
  uid?: string;
  iv?: number;
  ef?: number;
  nd?: number;
  cs?: number;
  ut?: number;
  cf?: number;
  fp?: number;
  fn?: number;
  dr?: number;
}

/**
 * Create a ScheduleState with sensible defaults
 */
export function createSchedule(options: ScheduleOptions = {}): ScheduleState {
  scheduleIdCounter++;
  const now = options.ut ?? TEST_BASE_TIME;
  return {
    tid: options.tid ?? `word-${scheduleIdCounter}`,
    tt: options.tt ?? 0,
    uid: options.uid ?? 'test-user',
    iv: options.iv ?? 1,
    ef: options.ef ?? K.ED,
    nd: options.nd ?? now,
    cs: options.cs ?? 0,
    ut: now,
    cf: options.cf ?? K.CFD,
    fp: options.fp ?? 0,
    fn: options.fn ?? 0,
    dr: options.dr ?? K.DRD,
  };
}

/**
 * Create a schedule that is due NOW
 */
export function createDueSchedule(tid: string, options: ScheduleOptions = {}): ScheduleState {
  return createSchedule({
    ...options,
    tid,
    nd: TEST_BASE_TIME - DAY, // Due yesterday
  });
}

/**
 * Create a schedule that is NOT due yet
 */
export function createFutureSchedule(tid: string, daysUntil: number = 3): ScheduleState {
  return createSchedule({
    tid,
    nd: TEST_BASE_TIME + daysUntil * DAY,
  });
}

/**
 * Create a schedule with high confidence (trusted predictions)
 */
export function createHighConfidenceSchedule(tid: string): ScheduleState {
  return createSchedule({
    tid,
    cf: 0.9,
    dr: 1.5, // Slower decay (word sticks)
  });
}

/**
 * Create a schedule with low confidence (uncertain predictions)
 */
export function createLowConfidenceSchedule(tid: string): ScheduleState {
  return createSchedule({
    tid,
    cf: 0.2,
    fp: 5,
    fn: 3,
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// META FACTORY
// ═══════════════════════════════════════════════════════════════════════════

let metaIdCounter = 0;

export interface MetaOptions {
  tid?: string;
  tt?: 0 | 1;
  lv?: number;
  pi?: number;
  cr?: boolean;
  gap?: boolean;
  gc?: number;
}

/**
 * Create a TargetMeta with sensible defaults
 */
export function createMeta(options: MetaOptions = {}): TargetMeta {
  metaIdCounter++;
  return {
    tid: options.tid ?? `word-${metaIdCounter}`,
    tt: options.tt ?? 0,
    lv: options.lv ?? 4, // HSK 4
    pi: options.pi ?? 50, // Mid curriculum
    cr: options.cr ?? false,
    gap: options.gap ?? false,
    gc: options.gc ?? 0,
  };
}

/**
 * Create meta for a word at specific HSK level
 */
export function createMetaAtLevel(tid: string, hskLevel: number): TargetMeta {
  return createMeta({ tid, lv: hskLevel });
}

/**
 * Create meta for a critical (high-frequency) word
 */
export function createCriticalMeta(tid: string): TargetMeta {
  return createMeta({ tid, cr: true });
}

/**
 * Create meta for a gap word
 */
export function createGapMeta(tid: string, gapCount: number = 2): TargetMeta {
  return createMeta({ tid, gap: true, gc: gapCount });
}

// ═══════════════════════════════════════════════════════════════════════════
// POSITION FACTORY
// ═══════════════════════════════════════════════════════════════════════════

export interface PositionOptions {
  uid?: string;
  cl?: number;
  cp?: number;
  ut?: number;
}

/**
 * Create a UserPosition with sensible defaults
 */
export function createPosition(options: PositionOptions = {}): UserPosition {
  return {
    uid: options.uid ?? 'test-user',
    cl: options.cl ?? 4, // HSK 4
    cp: options.cp ?? 100, // Position 100 in curriculum
    ut: options.ut ?? TEST_BASE_TIME,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// ASSERTION HELPERS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Assert metric is within expected range
 */
export function expectMetricInRange(metric: number, min: number, max: number): void {
  expect(metric).toBeGreaterThanOrEqual(min);
  expect(metric).toBeLessThanOrEqual(max);
}

/**
 * Assert metric is approximately equal (within tolerance)
 */
export function expectMetricApprox(actual: number, expected: number, tolerance: number = 5): void {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);
}

/**
 * Assert array contains exactly these IDs
 */
export function expectIdsMatch(actual: string[], expected: string[]): void {
  expect(actual.sort()).toEqual(expected.sort());
}

/**
 * Assert queue order (first N items match)
 */
export function expectQueueOrder(queue: Array<{ tid: string }>, expectedOrder: string[]): void {
  const actualOrder = queue.slice(0, expectedOrder.length).map(q => q.tid);
  expect(actualOrder).toEqual(expectedOrder);
}

// ═══════════════════════════════════════════════════════════════════════════
// SCENARIO BUILDERS
// ═══════════════════════════════════════════════════════════════════════════

export interface DayActivity {
  date: number;
  events: Array<{
    tid: string;
    correct: boolean;
    durationMs?: number;
  }>;
}

/**
 * Generate records simulating a week of activity
 */
export function simulateWeekActivity(
  startDate: number,
  dailyEvents: number = 10,
  accuracy: number = 0.8
): TrackingRecord[] {
  const records: TrackingRecord[] = [];

  for (let day = 0; day < 7; day++) {
    for (let event = 0; event < dailyEvents; event++) {
      const isCorrect = Math.random() < accuracy;
      records.push(
        createRecord({
          tid: `word-${event % 20}`, // 20 unique words
          r: isCorrect,
          ts: startDate - day * DAY + event * MINUTE * 5,
          d: 1500 + Math.random() * 3000,
        })
      );
    }
  }

  return records;
}

/**
 * Generate records for streak testing (consecutive days)
 */
export function simulateStreak(startDate: number, streakDays: number): TrackingRecord[] {
  const records: TrackingRecord[] = [];

  for (let day = 0; day < streakDays; day++) {
    // At least one event per day
    records.push(
      createRecord({
        tid: `word-streak-${day}`,
        r: true,
        ts: startDate - day * DAY,
      })
    );
  }

  return records;
}

/**
 * Generate records with a gap in the middle (broken streak)
 */
export function simulateBrokenStreak(
  startDate: number,
  firstStreak: number,
  gapDays: number,
  secondStreak: number
): TrackingRecord[] {
  const records: TrackingRecord[] = [];

  // First streak
  for (let day = 0; day < firstStreak; day++) {
    records.push(
      createRecord({
        tid: `word-streak1-${day}`,
        r: true,
        ts: startDate - day * DAY,
      })
    );
  }

  // Second streak (after gap)
  const secondStart = startDate - (firstStreak + gapDays) * DAY;
  for (let day = 0; day < secondStreak; day++) {
    records.push(
      createRecord({
        tid: `word-streak2-${day}`,
        r: true,
        ts: secondStart - day * DAY,
      })
    );
  }

  return records;
}

// ═══════════════════════════════════════════════════════════════════════════
// RESET HELPERS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Reset all factory counters (call in beforeEach)
 */
export function resetFactories(): void {
  recordIdCounter = 0;
  scheduleIdCounter = 0;
  metaIdCounter = 0;
}

