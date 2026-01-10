/**
 * Sync Safety Tests
 *
 * Ensures that:
 * 1. Cloud records merge with local (don't replace)
 * 2. Duplicate record IDs are safely ignored
 * 3. Schedules rebuild correctly from merged data
 * 4. No data loss in offline conflict scenarios
 */

import { TrackingRecord, ScheduleState } from '../../types';
import {
  createRecord,
  createSchedule,
  TEST_BASE_TIME,
  DAY,
  resetFactories,
} from '../testUtils';

// Mock the database
const mockDb = {
  records: new Map<string, TrackingRecord>(),
  schedules: new Map<string, ScheduleState>(),

  reset() {
    this.records.clear();
    this.schedules.clear();
  },

  async runAsync(sql: string, params: any[]) {
    // Simulate INSERT OR IGNORE
    if (sql.includes('INSERT OR IGNORE')) {
      const id = params[0];
      if (!this.records.has(id)) {
        this.records.set(id, {
          id: params[0],
          uid: params[1],
          tid: params[2],
          tt: params[3],
          m: params[4],
          r: params[5] === 1,
          d: params[6],
          ts: params[7],
          w: params[8],
          s: true,
        });
      }
      // If exists, silently ignore (this is the key behavior!)
    } else if (sql.includes('INSERT INTO tr')) {
      const id = params[0];
      // Regular insert throws on conflict (simulated by just adding)
      this.records.set(id, {
        id: params[0],
        uid: params[1],
        tid: params[2],
        tt: params[3],
        m: params[4],
        r: params[5] === 1,
        d: params[6],
        ts: params[7],
        w: params[8],
        s: params[9] === 1,
      });
    }
  },

  async getAllAsync<T>(sql: string, params: any[]): Promise<T[]> {
    const uid = params[0];
    const results: any[] = [];
    for (const rec of this.records.values()) {
      if (rec.uid === uid) {
        results.push({
          ...rec,
          r: rec.r ? 1 : 0,
          s: rec.s ? 1 : 0,
        });
      }
    }
    return results as T[];
  },

  async withTransactionAsync(fn: () => Promise<void>) {
    await fn();
  },
};

jest.mock('../../storage/db', () => ({
  getDb: () => mockDb,
}));

import * as Storage from '../../storage/records';

// ═══════════════════════════════════════════════════════════════════════════
// TESTS
// ═══════════════════════════════════════════════════════════════════════════

describe('Sync Safety', () => {
  beforeEach(() => {
    mockDb.reset();
    resetFactories();
  });

  describe('bulkInsertRecords (cloud import)', () => {
    it('ignores duplicate record IDs (no overwrite)', async () => {
      // Local record exists
      const localRecord: TrackingRecord = {
        id: 'rec-123',
        uid: 'user-1',
        tid: 'word-1',
        tt: 0,
        m: 1,
        r: true,  // Local says CORRECT
        d: 1000,
        ts: TEST_BASE_TIME,
        w: 1,
        s: false,
      };

      // Insert local record first
      await Storage.insertRecord(localRecord);

      // Cloud has same ID but different result
      const cloudRecord: TrackingRecord = {
        id: 'rec-123',  // SAME ID
        uid: 'user-1',
        tid: 'word-1',
        tt: 0,
        m: 1,
        r: false,  // Cloud says INCORRECT - should be IGNORED
        d: 2000,
        ts: TEST_BASE_TIME + 1000,
        w: 1,
        s: true,
      };

      // Import cloud records
      await Storage.bulkInsertRecords([cloudRecord]);

      // Verify local record is preserved
      const allRecords = await Storage.getAllRecordsForUser('user-1');
      const records = allRecords.get('word-1') || [];

      expect(records.length).toBe(1);
      expect(records[0].r).toBe(true);  // LOCAL value preserved
      expect(records[0].d).toBe(1000);  // LOCAL duration preserved
    });

    it('merges new records from cloud', async () => {
      // Local has record A
      const localRecord: TrackingRecord = {
        id: 'rec-A',
        uid: 'user-1',
        tid: 'word-1',
        tt: 0,
        m: 1,
        r: true,
        d: 1000,
        ts: TEST_BASE_TIME,
        w: 1,
        s: false,
      };

      await Storage.insertRecord(localRecord);

      // Cloud has different record B
      const cloudRecord: TrackingRecord = {
        id: 'rec-B',  // DIFFERENT ID
        uid: 'user-1',
        tid: 'word-1',
        tt: 0,
        m: 1,
        r: false,
        d: 2000,
        ts: TEST_BASE_TIME + DAY,
        w: 1,
        s: true,
      };

      await Storage.bulkInsertRecords([cloudRecord]);

      // Both records should exist
      const allRecords = await Storage.getAllRecordsForUser('user-1');
      const records = allRecords.get('word-1') || [];

      expect(records.length).toBe(2);
      expect(records.some(r => r.id === 'rec-A')).toBe(true);
      expect(records.some(r => r.id === 'rec-B')).toBe(true);
    });
  });

  describe('offline conflict scenarios', () => {
    it('preserves both device records when syncing after offline period', async () => {
      // Simulate: Device A and Device B both offline, both practice word-1

      // Device A's record (created offline)
      const deviceARecord: TrackingRecord = {
        id: 'device-A-rec-1',
        uid: 'user-1',
        tid: 'word-1',
        tt: 0,
        m: 1,
        r: true,
        d: 800,
        ts: TEST_BASE_TIME,
        w: 1,
        s: false,
      };

      // Device B's record (created offline, synced to cloud first)
      const deviceBRecord: TrackingRecord = {
        id: 'device-B-rec-1',
        uid: 'user-1',
        tid: 'word-1',
        tt: 0,
        m: 1,
        r: false,
        d: 1500,
        ts: TEST_BASE_TIME + 1000,
        w: 1,
        s: true,
      };

      // Device A has local record
      await Storage.insertRecord(deviceARecord);

      // Device A downloads Device B's record from cloud
      await Storage.bulkInsertRecords([deviceBRecord]);

      // Both records should exist - no data loss!
      const allRecords = await Storage.getAllRecordsForUser('user-1');
      const records = allRecords.get('word-1') || [];

      expect(records.length).toBe(2);

      // Can identify both
      const aRecord = records.find(r => r.id === 'device-A-rec-1');
      const bRecord = records.find(r => r.id === 'device-B-rec-1');

      expect(aRecord).toBeDefined();
      expect(bRecord).toBeDefined();
      expect(aRecord?.r).toBe(true);   // A's result
      expect(bRecord?.r).toBe(false);  // B's result
    });

    it('handles large batch import with duplicates efficiently', async () => {
      // Create 100 local records
      for (let i = 0; i < 100; i++) {
        await Storage.insertRecord({
          id: `local-${i}`,
          uid: 'user-1',
          tid: `word-${i % 10}`,
          tt: 0,
          m: 1,
          r: true,
          d: 1000,
          ts: TEST_BASE_TIME + i * 1000,
          w: 1,
          s: false,
        });
      }

      // Cloud has 150 records: 50 duplicates + 100 new
      const cloudRecords: TrackingRecord[] = [];

      // 50 duplicates (same IDs as local)
      for (let i = 0; i < 50; i++) {
        cloudRecords.push({
          id: `local-${i}`,  // DUPLICATE
          uid: 'user-1',
          tid: `word-${i % 10}`,
          tt: 0,
          m: 1,
          r: false,  // Different result - should be ignored
          d: 2000,
          ts: TEST_BASE_TIME + i * 1000,
          w: 1,
          s: true,
        });
      }

      // 100 new records
      for (let i = 0; i < 100; i++) {
        cloudRecords.push({
          id: `cloud-${i}`,  // NEW
          uid: 'user-1',
          tid: `word-${i % 10}`,
          tt: 0,
          m: 1,
          r: false,
          d: 1500,
          ts: TEST_BASE_TIME + DAY + i * 1000,
          w: 1,
          s: true,
        });
      }

      // Import
      await Storage.bulkInsertRecords(cloudRecords);

      // Should have 200 records total (100 local + 100 new cloud)
      // The 50 duplicates should be ignored
      const allRecords = await Storage.getAllRecordsForUser('user-1');

      let totalCount = 0;
      for (const [, records] of allRecords) {
        totalCount += records.length;
      }

      expect(totalCount).toBe(200);

      // Verify local records preserved their original values
      const word0Records = allRecords.get('word-0') || [];
      const localWord0 = word0Records.find(r => r.id.startsWith('local-'));
      expect(localWord0?.r).toBe(true);  // Original local value
    });
  });
});

describe('Record ID uniqueness', () => {
  beforeEach(() => {
    mockDb.reset();
    resetFactories();
  });

  it('each record gets a unique ID', () => {
    const ids = new Set<string>();

    for (let i = 0; i < 1000; i++) {
      const rec = createRecord({});
      expect(ids.has(rec.id)).toBe(false);
      ids.add(rec.id);
    }

    expect(ids.size).toBe(1000);
  });
});

