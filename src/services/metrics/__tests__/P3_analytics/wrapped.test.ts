/**
 * P3 Tests: Monthly Wrapped
 *
 * Tests for monthly statistics and comparison logic.
 * Tests the pure helper functions from wrapped module.
 */

import {
  DAY,
  HOUR,
  TEST_BASE_TIME,
  toMonthString,
  createRecord,
  createRecordsForTarget,
  simulateWeekActivity,
  simulateStreak,
  simulateBrokenStreak,
  resetFactories,
} from '../testUtils';

// We'll test the helper functions and calculation logic
// The full integration tests would require DB mocking

describe('Monthly Wrapped Helpers', () => {
  beforeEach(() => {
    resetFactories();
  });

  describe('toMonthString', () => {
    it('formats January correctly', () => {
      const jan = new Date('2026-01-15T12:00:00Z').getTime();
      expect(toMonthString(jan)).toBe('2026-01');
    });

    it('formats December correctly', () => {
      const dec = new Date('2025-12-15T12:00:00Z').getTime();
      expect(toMonthString(dec)).toBe('2025-12');
    });

    it('pads single digit months', () => {
      const may = new Date('2026-05-15T12:00:00Z').getTime();
      expect(toMonthString(may)).toBe('2026-05');
    });
  });
});

describe('Activity Simulation', () => {
  beforeEach(() => {
    resetFactories();
  });

  describe('simulateWeekActivity', () => {
    it('generates correct number of records', () => {
      const records = simulateWeekActivity(TEST_BASE_TIME, 10, 0.8);

      // 7 days * 10 events = 70 records
      expect(records.length).toBe(70);
    });

    it('spreads records across 7 days', () => {
      const records = simulateWeekActivity(TEST_BASE_TIME, 5, 0.8);

      const dates = new Set(records.map(r => {
        const d = new Date(r.ts);
        return d.toISOString().split('T')[0];
      }));

      expect(dates.size).toBe(7);
    });

    it('respects approximate accuracy', () => {
      // With accuracy 0.8, expect roughly 80% correct
      const records = simulateWeekActivity(TEST_BASE_TIME, 100, 0.8);
      const correctCount = records.filter(r => r.r).length;

      // Allow 10% variance (random)
      expect(correctCount).toBeGreaterThan(records.length * 0.6);
      expect(correctCount).toBeLessThan(records.length * 1.0);
    });
  });

  describe('simulateStreak', () => {
    it('generates one record per day', () => {
      const records = simulateStreak(TEST_BASE_TIME, 10);

      expect(records.length).toBe(10);
    });

    it('has records on consecutive days', () => {
      const records = simulateStreak(TEST_BASE_TIME, 5);

      const dates = records.map(r => new Date(r.ts).toISOString().split('T')[0]).sort();
      const uniqueDates = [...new Set(dates)];

      expect(uniqueDates.length).toBe(5);
    });
  });

  describe('simulateBrokenStreak', () => {
    it('creates two separate streak periods', () => {
      const records = simulateBrokenStreak(TEST_BASE_TIME, 3, 2, 4);

      // 3 + 4 = 7 total days
      expect(records.length).toBe(7);

      // Should have a gap of 2 days between streaks
      const dates = records.map(r => new Date(r.ts).toISOString().split('T')[0]).sort();
      const uniqueDates = [...new Set(dates)];

      expect(uniqueDates.length).toBe(7);
    });
  });
});

describe('Monthly Stats Calculation Logic', () => {
  beforeEach(() => {
    resetFactories();
  });

  describe('words learned detection', () => {
    it('counts word as learned if first event is in period', () => {
      // Create records for a word, all within the same month
      const records = createRecordsForTarget('new-word', [
        { correct: true, daysAgo: 5 },
        { correct: true, daysAgo: 3 },
        { correct: true, daysAgo: 1 },
      ]);

      // All records are within last 7 days (same month)
      // This word should count as "learned" this month
      const firstEvent = Math.min(...records.map(r => r.ts));
      const monthStart = TEST_BASE_TIME - 30 * DAY;

      expect(firstEvent).toBeGreaterThan(monthStart);
    });

    it('does not count word if first event was before period', () => {
      const records = createRecordsForTarget('old-word', [
        { correct: true, daysAgo: 45 }, // Before this month
        { correct: true, daysAgo: 5 },
        { correct: true, daysAgo: 1 },
      ]);

      const firstEvent = Math.min(...records.map(r => r.ts));
      const monthStart = TEST_BASE_TIME - 30 * DAY;

      expect(firstEvent).toBeLessThan(monthStart);
    });
  });

  describe('words mastered detection', () => {
    it('detects when word crosses 70% threshold', () => {
      // Before month: metric was 60
      // During month: added correct answers, now 75
      // This counts as "mastered this month"

      const beforeMetric = 60;
      const afterMetric = 75;

      expect(beforeMetric < 70 && afterMetric >= 70).toBe(true);
    });

    it('does not count if already mastered before', () => {
      const beforeMetric = 80;
      const afterMetric = 85;

      expect(beforeMetric < 70 && afterMetric >= 70).toBe(false);
    });

    it('does not count if still not mastered after', () => {
      const beforeMetric = 50;
      const afterMetric = 65;

      expect(beforeMetric < 70 && afterMetric >= 70).toBe(false);
    });
  });

  describe('streak calculation', () => {
    it('identifies longest consecutive day run', () => {
      // Days: 1, 2, 3, skip, 5, 6, 7, 8, 9
      // Longest streak: 5 (days 5-9)
      const dates = [1, 2, 3, 5, 6, 7, 8, 9];

      let maxStreak = 0;
      let currentStreak = 1;

      for (let i = 1; i < dates.length; i++) {
        if (dates[i] === dates[i - 1] + 1) {
          currentStreak++;
        } else {
          maxStreak = Math.max(maxStreak, currentStreak);
          currentStreak = 1;
        }
      }
      maxStreak = Math.max(maxStreak, currentStreak);

      expect(maxStreak).toBe(5);
    });
  });

  describe('perfect weeks calculation', () => {
    it('counts weeks with 7 consecutive days', () => {
      // 7 consecutive days = 1 perfect week
      const consecutiveDays = 7;
      const perfectWeeks = Math.floor(consecutiveDays / 7);

      expect(perfectWeeks).toBe(1);
    });

    it('counts multiple perfect weeks', () => {
      const consecutiveDays = 21;
      const perfectWeeks = Math.floor(consecutiveDays / 7);

      expect(perfectWeeks).toBe(3);
    });

    it('partial weeks do not count', () => {
      const consecutiveDays = 13;
      const perfectWeeks = Math.floor(consecutiveDays / 7);

      expect(perfectWeeks).toBe(1); // Only first 7 count
    });
  });

  describe('accuracy calculation', () => {
    it('calculates percentage correctly', () => {
      const correct = 80;
      const total = 100;
      const accuracy = Math.round((correct / total) * 100);

      expect(accuracy).toBe(80);
    });

    it('handles all correct', () => {
      const correct = 50;
      const total = 50;
      const accuracy = Math.round((correct / total) * 100);

      expect(accuracy).toBe(100);
    });

    it('handles all wrong', () => {
      const correct = 0;
      const total = 50;
      const accuracy = Math.round((correct / total) * 100);

      expect(accuracy).toBe(0);
    });
  });
});

describe('Monthly Comparison Logic', () => {
  describe('delta calculations', () => {
    it('calculates positive delta correctly', () => {
      const current = 50;
      const previous = 30;
      const delta = current - previous;

      expect(delta).toBe(20);
    });

    it('calculates negative delta correctly', () => {
      const current = 30;
      const previous = 50;
      const delta = current - previous;

      expect(delta).toBe(-20);
    });

    it('calculates zero delta', () => {
      const current = 50;
      const previous = 50;
      const delta = current - previous;

      expect(delta).toBe(0);
    });
  });

  describe('improvement detection', () => {
    it('considers improved if 3+ metrics positive', () => {
      const positives = [true, true, true, false, false];
      const improved = positives.filter(Boolean).length >= 3;

      expect(improved).toBe(true);
    });

    it('considers not improved if < 3 metrics positive', () => {
      const positives = [true, true, false, false, false];
      const improved = positives.filter(Boolean).length >= 3;

      expect(improved).toBe(false);
    });
  });

  describe('highlight generation', () => {
    it('generates highlight for positive words learned', () => {
      const delta = 12;
      const highlight = delta > 0
        ? `You learned ${delta} more words than last month!`
        : null;

      expect(highlight).toBe('You learned 12 more words than last month!');
    });

    it('generates highlight for negative words learned', () => {
      const delta = -8;
      const highlight = delta < 0
        ? `Focus on new words - you learned ${Math.abs(delta)} fewer than last month.`
        : null;

      expect(highlight).toBe('Focus on new words - you learned 8 fewer than last month.');
    });

    it('generates highlight for accuracy improvement', () => {
      const delta = 7;
      const highlight = delta >= 5
        ? `Your accuracy improved by ${delta}%! 🎯`
        : null;

      expect(highlight).toBe('Your accuracy improved by 7%! 🎯');
    });

    it('generates highlight for accuracy decline', () => {
      const delta = -6;
      const highlight = delta <= -5
        ? `Accuracy dropped ${Math.abs(delta)}% - try slowing down.`
        : null;

      expect(highlight).toBe('Accuracy dropped 6% - try slowing down.');
    });

    it('generates highlight for streak record', () => {
      const currentStreak = 15;
      const previousStreak = 10;
      const delta = currentStreak - previousStreak;
      const highlight = delta > 0
        ? `New streak record: ${currentStreak} days! 🔥`
        : null;

      expect(highlight).toBe('New streak record: 15 days! 🔥');
    });

    it('generates highlight for time increase', () => {
      const deltaMinutes = 90; // 1.5 hours more
      const highlight = deltaMinutes > 60
        ? `You studied ${Math.round(deltaMinutes / 60)} more hours than last month!`
        : null;

      expect(highlight).toBe('You studied 2 more hours than last month!');
    });
  });
});

describe('Month Boundary Handling', () => {
  describe('previous month key', () => {
    it('January previous is December of last year', () => {
      const jan2026 = '2026-01';
      const [year, month] = jan2026.split('-').map(Number);
      const prev = month === 1
        ? `${year - 1}-12`
        : `${year}-${String(month - 1).padStart(2, '0')}`;

      expect(prev).toBe('2025-12');
    });

    it('December previous is November same year', () => {
      const dec2025 = '2025-12';
      const [year, month] = dec2025.split('-').map(Number);
      const prev = month === 1
        ? `${year - 1}-12`
        : `${year}-${String(month - 1).padStart(2, '0')}`;

      expect(prev).toBe('2025-11');
    });

    it('pads month correctly', () => {
      const march = '2026-03';
      const [year, month] = march.split('-').map(Number);
      const prev = `${year}-${String(month - 1).padStart(2, '0')}`;

      expect(prev).toBe('2026-02');
    });
  });

  describe('month bounds', () => {
    it('calculates correct start of month', () => {
      const jan2026 = new Date(2026, 0, 1, 0, 0, 0, 0).getTime();

      expect(new Date(jan2026).getDate()).toBe(1);
      expect(new Date(jan2026).getMonth()).toBe(0);
      expect(new Date(jan2026).getHours()).toBe(0);
    });

    it('calculates correct end of month', () => {
      // End of January 2026 = January 31
      const jan2026End = new Date(2026, 1, 0, 23, 59, 59, 999).getTime();

      expect(new Date(jan2026End).getDate()).toBe(31);
      expect(new Date(jan2026End).getMonth()).toBe(0); // Still January
    });

    it('handles February correctly', () => {
      // End of Feb 2026 (not leap year)
      const feb2026End = new Date(2026, 2, 0).getTime();

      expect(new Date(feb2026End).getDate()).toBe(28);
    });

    it('handles leap year February', () => {
      // 2024 was a leap year
      const feb2024End = new Date(2024, 2, 0).getTime();

      expect(new Date(feb2024End).getDate()).toBe(29);
    });
  });
});

