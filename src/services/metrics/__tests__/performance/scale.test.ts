/**
 * Performance Tests: Scale & Speed
 *
 * Tests that the Smart Layer can handle:
 * - 10k words (worst case, no HSK mastery filtering)
 * - Old Android devices (2015 era, ~1GB RAM, slow CPU)
 *
 * Performance budgets:
 * - Single metric computation: < 1ms
 * - Queue build (1000 items): < 50ms
 * - Batch metric computation (10k): < 500ms
 * - Memory usage: < 50MB for all caches
 */

import { computeMetric, buildQueue, computePriority } from '../../compute';
import { K, TrackingRecord, ScheduleState, TargetMeta, UserPosition } from '../../types';
import {
  createRecord,
  createSchedule,
  createMeta,
  createPosition,
  TEST_BASE_TIME,
  DAY,
  resetFactories,
} from '../testUtils';

// ═══════════════════════════════════════════════════════════════════════════
// PERFORMANCE BUDGETS (for 2015 Android)
// ═══════════════════════════════════════════════════════════════════════════

const BUDGETS = {
  /** Max time for single metric computation */
  SINGLE_METRIC_MS: 1,
  /** Max time for computing 1000 metrics */
  BATCH_1K_METRICS_MS: 100,
  /** Max time for computing 10000 metrics */
  BATCH_10K_METRICS_MS: 1000,
  /** Max time to build queue from 1000 schedules */
  QUEUE_1K_MS: 50,
  /** Max time to build queue from 10000 schedules */
  QUEUE_10K_MS: 500,
  /** Max time for priority calculation (single) */
  SINGLE_PRIORITY_MS: 0.1,
  /** Max memory for 10k word cache (bytes) */
  CACHE_10K_BYTES: 50 * 1024 * 1024, // 50MB
} as const;

// ═══════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Generate N records for a single word (realistic learning history)
 */
function generateWordHistory(tid: string, eventCount: number): TrackingRecord[] {
  const records: TrackingRecord[] = [];
  for (let i = 0; i < eventCount; i++) {
    records.push(createRecord({
      tid,
      r: Math.random() > 0.3, // 70% correct
      ts: TEST_BASE_TIME - i * DAY * 0.5, // Spread over time
      d: 1000 + Math.random() * 4000,
    }));
  }
  return records;
}

/**
 * Generate test data for N words
 */
function generateTestData(wordCount: number, eventsPerWord: number = 10) {
  const allRecords = new Map<string, TrackingRecord[]>();
  const schedules: ScheduleState[] = [];
  const metas = new Map<string, TargetMeta>();
  const metrics = new Map<string, number>();

  for (let i = 0; i < wordCount; i++) {
    const tid = `word-${i}`;

    // Generate records
    allRecords.set(tid, generateWordHistory(tid, eventsPerWord));

    // Generate schedule
    schedules.push(createSchedule({
      tid,
      nd: TEST_BASE_TIME - DAY * Math.random() * 10, // Random due dates
    }));

    // Generate meta
    metas.set(tid, createMeta({
      tid,
      lv: Math.floor(Math.random() * 6) + 1, // HSK 1-6
      pi: i,
    }));

    // Pre-compute metric
    metrics.set(tid, Math.random() * 100);
  }

  return { allRecords, schedules, metas, metrics };
}

/**
 * Measure execution time in milliseconds
 */
function measureTime(fn: () => void): number {
  const start = performance.now();
  fn();
  const end = performance.now();
  return end - start;
}

/**
 * Measure async execution time
 */
async function measureTimeAsync(fn: () => Promise<void>): Promise<number> {
  const start = performance.now();
  await fn();
  const end = performance.now();
  return end - start;
}

/**
 * Estimate memory size of an object (rough)
 */
function estimateSize(obj: unknown): number {
  const seen = new WeakSet();
  
  function sizeOf(value: unknown): number {
    if (value === null) return 0;
    
    const type = typeof value;
    
    if (type === 'boolean') return 4;
    if (type === 'number') return 8;
    if (type === 'string') return (value as string).length * 2;
    if (type === 'undefined') return 0;
    
    if (type === 'object') {
      if (seen.has(value as object)) return 0;
      seen.add(value as object);
      
      if (Array.isArray(value)) {
        return value.reduce((acc, item) => acc + sizeOf(item), 0);
      }
      
      if (value instanceof Map) {
        let size = 0;
        value.forEach((v, k) => {
          size += sizeOf(k) + sizeOf(v);
        });
        return size;
      }
      
      return Object.entries(value as object).reduce(
        (acc, [key, val]) => acc + key.length * 2 + sizeOf(val),
        0
      );
    }
    
    return 0;
  }
  
  return sizeOf(obj);
}

// ═══════════════════════════════════════════════════════════════════════════
// SINGLE OPERATION PERFORMANCE
// ═══════════════════════════════════════════════════════════════════════════

describe('Single Operation Performance', () => {
  beforeEach(() => {
    resetFactories();
  });

  describe('computeMetric', () => {
    it('computes single metric under budget', () => {
      const records = generateWordHistory('word-test', 50); // Max events
      
      // Warm up
      computeMetric(records, TEST_BASE_TIME);
      
      // Measure 100 iterations
      const times: number[] = [];
      for (let i = 0; i < 100; i++) {
        const time = measureTime(() => {
          computeMetric(records, TEST_BASE_TIME);
        });
        times.push(time);
      }
      
      const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
      const maxTime = Math.max(...times);
      
      console.log(`computeMetric: avg=${avgTime.toFixed(3)}ms, max=${maxTime.toFixed(3)}ms`);
      
      expect(avgTime).toBeLessThan(BUDGETS.SINGLE_METRIC_MS);
    });

    it('handles empty records instantly', () => {
      const time = measureTime(() => {
        for (let i = 0; i < 1000; i++) {
          computeMetric([], TEST_BASE_TIME);
        }
      });
      
      const avgTime = time / 1000;
      console.log(`computeMetric (empty): avg=${avgTime.toFixed(4)}ms`);
      
      expect(avgTime).toBeLessThan(0.01);
    });
  });

  describe('computePriority', () => {
    it('computes single priority under budget', () => {
      const meta = createMeta({ pi: 50, lv: 4 });
      const pos = createPosition({ cl: 4, cp: 100 });
      
      // Warm up
      computePriority(50, meta, pos);
      
      // Measure
      const times: number[] = [];
      for (let i = 0; i < 1000; i++) {
        const time = measureTime(() => {
          computePriority(50, meta, pos);
        });
        times.push(time);
      }
      
      const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
      console.log(`computePriority: avg=${avgTime.toFixed(4)}ms`);
      
      expect(avgTime).toBeLessThan(BUDGETS.SINGLE_PRIORITY_MS);
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// BATCH PERFORMANCE (1000 words)
// ═══════════════════════════════════════════════════════════════════════════

describe('Batch Performance (1000 words)', () => {
  let testData: ReturnType<typeof generateTestData>;
  
  beforeAll(() => {
    resetFactories();
    testData = generateTestData(1000, 10);
  });

  it('computes 1000 metrics under budget', () => {
    const { allRecords } = testData;
    
    const time = measureTime(() => {
      for (const [tid, records] of allRecords) {
        computeMetric(records, TEST_BASE_TIME);
      }
    });
    
    console.log(`computeMetric x1000: ${time.toFixed(1)}ms`);
    
    expect(time).toBeLessThan(BUDGETS.BATCH_1K_METRICS_MS);
  });

  it('builds queue from 1000 schedules under budget', () => {
    const { schedules, metrics, metas } = testData;
    const pos = createPosition({ cl: 4, cp: 500 });
    
    const time = measureTime(() => {
      buildQueue(schedules, metrics, metas, pos, TEST_BASE_TIME, 50);
    });
    
    console.log(`buildQueue x1000: ${time.toFixed(1)}ms`);
    
    expect(time).toBeLessThan(BUDGETS.QUEUE_1K_MS);
  });

  it('memory usage for 1000 words is reasonable', () => {
    const { allRecords, schedules, metas, metrics } = testData;
    
    const recordsSize = estimateSize(allRecords);
    const schedulesSize = estimateSize(schedules);
    const metasSize = estimateSize(metas);
    const metricsSize = estimateSize(metrics);
    const totalSize = recordsSize + schedulesSize + metasSize + metricsSize;
    
    console.log(`Memory (1000 words):`);
    console.log(`  Records: ${(recordsSize / 1024).toFixed(1)} KB`);
    console.log(`  Schedules: ${(schedulesSize / 1024).toFixed(1)} KB`);
    console.log(`  Metas: ${(metasSize / 1024).toFixed(1)} KB`);
    console.log(`  Metrics: ${(metricsSize / 1024).toFixed(1)} KB`);
    console.log(`  Total: ${(totalSize / 1024).toFixed(1)} KB`);
    
    // 1000 words should use < 5MB
    expect(totalSize).toBeLessThan(5 * 1024 * 1024);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// STRESS TEST (10000 words)
// ═══════════════════════════════════════════════════════════════════════════

describe('Stress Test (10000 words)', () => {
  let testData: ReturnType<typeof generateTestData>;
  
  beforeAll(() => {
    resetFactories();
    // Generate 10k words with 5 events each (reduced for memory)
    testData = generateTestData(10000, 5);
  });

  it('computes 10000 metrics under budget', () => {
    const { allRecords } = testData;
    
    const time = measureTime(() => {
      for (const [tid, records] of allRecords) {
        computeMetric(records, TEST_BASE_TIME);
      }
    });
    
    console.log(`computeMetric x10000: ${time.toFixed(1)}ms`);
    
    expect(time).toBeLessThan(BUDGETS.BATCH_10K_METRICS_MS);
  });

  it('builds queue from 10000 schedules under budget', () => {
    const { schedules, metrics, metas } = testData;
    const pos = createPosition({ cl: 4, cp: 5000 });
    
    const time = measureTime(() => {
      buildQueue(schedules, metrics, metas, pos, TEST_BASE_TIME, 50);
    });
    
    console.log(`buildQueue x10000: ${time.toFixed(1)}ms`);
    
    expect(time).toBeLessThan(BUDGETS.QUEUE_10K_MS);
  });

  it('memory usage for 10000 words stays under budget', () => {
    const { allRecords, schedules, metas, metrics } = testData;
    
    const recordsSize = estimateSize(allRecords);
    const schedulesSize = estimateSize(schedules);
    const metasSize = estimateSize(metas);
    const metricsSize = estimateSize(metrics);
    const totalSize = recordsSize + schedulesSize + metasSize + metricsSize;
    
    console.log(`Memory (10000 words):`);
    console.log(`  Records: ${(recordsSize / 1024 / 1024).toFixed(2)} MB`);
    console.log(`  Schedules: ${(schedulesSize / 1024 / 1024).toFixed(2)} MB`);
    console.log(`  Metas: ${(metasSize / 1024 / 1024).toFixed(2)} MB`);
    console.log(`  Metrics: ${(metricsSize / 1024 / 1024).toFixed(2)} MB`);
    console.log(`  Total: ${(totalSize / 1024 / 1024).toFixed(2)} MB`);
    
    expect(totalSize).toBeLessThan(BUDGETS.CACHE_10K_BYTES);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// REAL WORLD SCENARIO
// ═══════════════════════════════════════════════════════════════════════════

describe('Real World Scenario', () => {
  beforeEach(() => {
    resetFactories();
  });

  it('simulates daily practice session (200 words, 1000 events)', () => {
    // User has learned 200 words, total 1000 practice events
    const wordsLearned = 200;
    const eventsPerWord = 5;
    const testData = generateTestData(wordsLearned, eventsPerWord);
    const pos = createPosition({ cl: 4, cp: 150 });

    // Simulate app startup: compute all metrics
    const metricsTime = measureTime(() => {
      for (const [tid, records] of testData.allRecords) {
        computeMetric(records, TEST_BASE_TIME);
      }
    });

    // Simulate getting study queue
    const queueTime = measureTime(() => {
      buildQueue(testData.schedules, testData.metrics, testData.metas, pos, TEST_BASE_TIME, 20);
    });

    console.log(`Real scenario (200 words):`);
    console.log(`  Startup metrics: ${metricsTime.toFixed(1)}ms`);
    console.log(`  Queue build: ${queueTime.toFixed(1)}ms`);
    console.log(`  Total: ${(metricsTime + queueTime).toFixed(1)}ms`);

    // Should feel instant (< 100ms total)
    expect(metricsTime + queueTime).toBeLessThan(100);
  });

  it('simulates advanced user (500 words, heavy history)', () => {
    // Advanced user: 500 words, 20 events each
    const wordsLearned = 500;
    const eventsPerWord = 20;
    const testData = generateTestData(wordsLearned, eventsPerWord);
    const pos = createPosition({ cl: 5, cp: 400 });

    const metricsTime = measureTime(() => {
      for (const [tid, records] of testData.allRecords) {
        computeMetric(records, TEST_BASE_TIME);
      }
    });

    const queueTime = measureTime(() => {
      buildQueue(testData.schedules, testData.metrics, testData.metas, pos, TEST_BASE_TIME, 20);
    });

    console.log(`Advanced user (500 words):`);
    console.log(`  Startup metrics: ${metricsTime.toFixed(1)}ms`);
    console.log(`  Queue build: ${queueTime.toFixed(1)}ms`);
    console.log(`  Total: ${(metricsTime + queueTime).toFixed(1)}ms`);

    // Should still feel snappy (< 200ms total)
    expect(metricsTime + queueTime).toBeLessThan(200);
  });

  it('simulates recording practice event (incremental update)', () => {
    // After recording, we only recompute ONE metric
    const records = generateWordHistory('word-practiced', 50);
    
    const times: number[] = [];
    for (let i = 0; i < 100; i++) {
      const time = measureTime(() => {
        // Add new record
        records.push(createRecord({ tid: 'word-practiced', r: true }));
        // Recompute metric
        computeMetric(records, TEST_BASE_TIME);
      });
      times.push(time);
      records.pop(); // Reset for next iteration
    }

    const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
    console.log(`Incremental update: avg=${avgTime.toFixed(3)}ms`);

    // Should be imperceptible (< 1ms)
    expect(avgTime).toBeLessThan(1);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// ALGORITHM COMPLEXITY VERIFICATION
// ═══════════════════════════════════════════════════════════════════════════

describe('Algorithm Complexity', () => {
  beforeEach(() => {
    resetFactories();
  });

  it('computeMetric is O(n) where n = events', () => {
    // Time should grow linearly with event count
    const sizes = [10, 20, 30, 40, 50];
    const times: number[] = [];

    for (const size of sizes) {
      const records = generateWordHistory('word-test', size);
      
      const iterations = 100;
      const start = performance.now();
      for (let i = 0; i < iterations; i++) {
        computeMetric(records, TEST_BASE_TIME);
      }
      const end = performance.now();
      
      times.push((end - start) / iterations);
    }

    console.log('computeMetric complexity:');
    sizes.forEach((size, i) => {
      console.log(`  ${size} events: ${times[i].toFixed(4)}ms`);
    });

    // Verify roughly linear: 50 events should be ~5x slower than 10 events
    // Allow 10x margin for variance
    const ratio = times[4] / times[0];
    expect(ratio).toBeLessThan(10);
  });

  it('buildQueue is O(n log n) where n = schedules', () => {
    const sizes = [100, 500, 1000];
    const times: number[] = [];
    const pos = createPosition({ cl: 4, cp: 1000 });

    for (const size of sizes) {
      const testData = generateTestData(size, 5);
      
      const iterations = 10;
      const start = performance.now();
      for (let i = 0; i < iterations; i++) {
        buildQueue(testData.schedules, testData.metrics, testData.metas, pos, TEST_BASE_TIME, 50);
      }
      const end = performance.now();
      
      times.push((end - start) / iterations);
    }

    console.log('buildQueue complexity:');
    sizes.forEach((size, i) => {
      console.log(`  ${size} schedules: ${times[i].toFixed(2)}ms`);
    });

    // Verify O(n log n): 1000 should be ~10-15x slower than 100
    // Allow 40x margin for system variance (sorting has overhead)
    const ratio = times[2] / times[0];
    expect(ratio).toBeLessThan(40);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// ANDROID-SPECIFIC TESTS
// Simulate conditions on older Android devices (2015-2017)
// ═══════════════════════════════════════════════════════════════════════════

describe('Android Device Compatibility', () => {
  beforeEach(() => {
    resetFactories();
  });

  /**
   * Test: Low memory scenario
   * Simulates an Android device with limited RAM (1GB total, ~300MB available)
   * Ensures the Smart Layer doesn't cause memory pressure
   */
  it('handles low memory scenario (300MB available)', () => {
    // Budget: Use less than 10% of available memory for caches
    const AVAILABLE_MEMORY = 300 * 1024 * 1024; // 300MB
    const MAX_ALLOWED = AVAILABLE_MEMORY * 0.1; // 30MB

    // Create a realistic user scenario: 2000 words, 3 months of data
    const WORD_COUNT = 2000;
    const EVENTS_PER_WORD = 20;

    // Measure memory before
    const memBefore = process.memoryUsage().heapUsed;

    // Create all data structures
    const records = new Map<string, TrackingRecord[]>();
    const schedules: ScheduleState[] = [];
    const metas = new Map<string, TargetMeta>();
    const metrics = new Map<string, number>();

    for (let i = 0; i < WORD_COUNT; i++) {
      const tid = `word_${i}`;
      const wordRecords: TrackingRecord[] = [];

      for (let j = 0; j < EVENTS_PER_WORD; j++) {
        wordRecords.push(createRecord({
          ts: TEST_BASE_TIME - (EVENTS_PER_WORD - j) * DAY,
          r: Math.random() > 0.2,
          d: 800 + Math.random() * 2000,
          m: j % 3,
        }));
      }

      records.set(tid, wordRecords);
      schedules.push(createSchedule({ tid }));
      metas.set(tid, createMeta({ tid, lv: Math.ceil(i / 500) + 1 }));
    }

    // Measure memory after
    const memAfter = process.memoryUsage().heapUsed;
    const memUsed = memAfter - memBefore;

    console.log(`Android low-memory test: ${WORD_COUNT} words used ${(memUsed / 1024 / 1024).toFixed(2)}MB`);

    // Must be under 30MB
    expect(memUsed).toBeLessThan(MAX_ALLOWED);

    // Also verify we can still compute metrics efficiently
    const pos = createPosition({ cl: 4, cp: WORD_COUNT });

    const start = performance.now();
    for (const [tid, recs] of records) {
      metrics.set(tid, computeMetric(recs, TEST_BASE_TIME));
    }
    const queueResult = buildQueue(schedules, metrics, metas, pos, TEST_BASE_TIME, 50);
    const elapsed = performance.now() - start;

    console.log(`  Computed ${WORD_COUNT} metrics + queue in ${elapsed.toFixed(2)}ms`);

    // Should complete in under 500ms on any device
    expect(elapsed).toBeLessThan(500);
    expect(queueResult.length).toBeLessThanOrEqual(50);
  });

  /**
   * Test: Slow CPU scenario
   * Simulates multiple rapid operations that might happen during a practice session
   * Ensures no operation blocks the UI thread (max 16ms for 60fps)
   */
  it('no single operation blocks UI thread (16ms budget)', () => {
    const WORD_COUNT = 500;
    const EVENTS_PER_WORD = 10;

    // Setup
    const records = new Map<string, TrackingRecord[]>();
    const schedules: ScheduleState[] = [];
    const metas = new Map<string, TargetMeta>();
    const metrics = new Map<string, number>();

    for (let i = 0; i < WORD_COUNT; i++) {
      const tid = `word_${i}`;
      const wordRecords: TrackingRecord[] = [];

      for (let j = 0; j < EVENTS_PER_WORD; j++) {
        wordRecords.push(createRecord({
          ts: TEST_BASE_TIME - (EVENTS_PER_WORD - j) * DAY,
          r: Math.random() > 0.2,
        }));
      }

      records.set(tid, wordRecords);
      schedules.push(createSchedule({ tid }));
      metas.set(tid, createMeta({ tid, lv: Math.ceil(i / 150) + 1 }));
    }

    for (const [tid, recs] of records) {
      metrics.set(tid, computeMetric(recs, TEST_BASE_TIME));
    }

    const pos = createPosition({ cl: 3, cp: WORD_COUNT });

    // Simulate rapid operations (like during a practice session)
    const operations = [
      // Get metric for a word
      () => computeMetric(records.get('word_0')!, TEST_BASE_TIME),
      // Calculate priority
      () => computePriority(
        metrics.get('word_0')!,
        metas.get('word_0')!,
        pos,
        schedules[0]
      ),
      // Build queue
      () => buildQueue(schedules, metrics, metas, pos, TEST_BASE_TIME, 20),
      // Compute 10 metrics
      () => {
        for (let i = 0; i < 10; i++) {
          computeMetric(records.get(`word_${i}`)!, TEST_BASE_TIME);
        }
      },
    ];

    const maxTime = 16; // 60fps = 16.67ms per frame
    const timings: number[] = [];

    for (const op of operations) {
      const start = performance.now();
      op();
      const elapsed = performance.now() - start;
      timings.push(elapsed);
    }

    console.log('UI thread blocking test:');
    console.log(`  Single metric: ${timings[0].toFixed(3)}ms`);
    console.log(`  Single priority: ${timings[1].toFixed(3)}ms`);
    console.log(`  Build queue (20): ${timings[2].toFixed(3)}ms`);
    console.log(`  Batch 10 metrics: ${timings[3].toFixed(3)}ms`);

    // Every operation must complete in under 16ms
    for (let i = 0; i < timings.length; i++) {
      expect(timings[i]).toBeLessThan(maxTime);
    }
  });
});

