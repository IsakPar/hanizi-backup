/**
 * Insights Module Tests
 *
 * Tests for trends, word insights, session patterns, milestones,
 * personal records, journey, and word difficulty analysis.
 */

import {
  TrendData,
  WordInsight,
  SessionPattern,
  Milestone,
  PersonalRecords,
  JourneyMilestone,
  WordDifficulty,
} from '../../engine/insights/types';

// Mock storage for tests
jest.mock('../../storage', () => ({
  getAllRecordsForUser: jest.fn(),
  getActivityHistory: jest.fn(),
}));

import * as Storage from '../../storage';
import * as State from '../../engine/state';

// Import insights functions from modular structure
import {
  getLearningSpeedTrend,
  getRetentionTrend,
  getResponseTimeTrend,
  getAccuracyTrend,
} from '../../engine/insights/trends';
import {
  getFastestRecallWords,
  getSlowestRecallWords,
  getMostPracticedWords,
  getMostImprovedWords,
  getNeedsAttentionWords,
} from '../../engine/insights/words';
import { getSessionPatterns } from '../../engine/insights/patterns';
import { getMilestones } from '../../engine/insights/milestones';
import { getPersonalRecords } from '../../engine/insights/records';
import { getLearningJourney } from '../../engine/insights/journey';
import { getWordDifficulty } from '../../engine/insights/difficulty';
import { getAllInsights } from '../../engine/insights/index';

// ═══════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.now();

function createRecord(opts: {
  ts?: number;
  correct?: boolean;
  responseMs?: number;
}) {
  return {
    ts: opts.ts ?? NOW,
    r: opts.correct ?? true,
    d: opts.responseMs ?? 1500,
    w: 1,
    m: 0,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// TREND TESTS
// ═══════════════════════════════════════════════════════════════════════════

describe('Trend Calculations', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Mock currentUid
    (State as any).currentUid = 'test-user';
  });

  afterEach(() => {
    (State as any).currentUid = null;
  });

  describe('getLearningSpeedTrend', () => {
    it('returns empty trend when no user', async () => {
      (State as any).currentUid = null;
      const trend = await getLearningSpeedTrend();

      expect(trend.current).toBe(0);
      expect(trend.previous).toBe(0);
      expect(trend.delta).toBe(0);
    });

    it('calculates new words per week', async () => {
      const thisWeekStart = NOW - 7 * DAY;
      const lastWeekStart = NOW - 14 * DAY;

      (Storage.getAllRecordsForUser as jest.Mock).mockResolvedValue(
        new Map([
          // Word learned this week
          ['word1', [createRecord({ ts: NOW - 1 * DAY })]],
          ['word2', [createRecord({ ts: NOW - 2 * DAY })]],
          // Word learned last week
          ['word3', [createRecord({ ts: NOW - 10 * DAY })]],
        ])
      );

      const trend = await getLearningSpeedTrend();

      expect(trend.current).toBe(2);
      expect(trend.previous).toBe(1);
      expect(trend.delta).toBe(1);
      expect(trend.improving).toBe(true);
    });
  });

  describe('getResponseTimeTrend', () => {
    it('calculates average response time', async () => {
      (Storage.getAllRecordsForUser as jest.Mock).mockResolvedValue(
        new Map([
          [
            'word1',
            [
              // This week - faster (1s avg)
              createRecord({ ts: NOW - 1 * DAY, responseMs: 1000, correct: true }),
              createRecord({ ts: NOW - 2 * DAY, responseMs: 1000, correct: true }),
              // Last week - slower (2s avg)
              createRecord({ ts: NOW - 10 * DAY, responseMs: 2000, correct: true }),
              createRecord({ ts: NOW - 11 * DAY, responseMs: 2000, correct: true }),
            ],
          ],
        ])
      );

      const trend = await getResponseTimeTrend();

      expect(trend.current).toBe(1000);
      expect(trend.previous).toBe(2000);
      expect(trend.delta).toBe(-1000);
      expect(trend.improving).toBe(true); // Lower is better for response time
    });
  });

  describe('getAccuracyTrend', () => {
    it('calculates accuracy improvement', async () => {
      (Storage.getAllRecordsForUser as jest.Mock).mockResolvedValue(
        new Map([
          [
            'word1',
            [
              // This month - 100% accuracy
              createRecord({ ts: NOW - 1 * DAY, correct: true }),
              createRecord({ ts: NOW - 2 * DAY, correct: true }),
              // Last month - 50% accuracy
              createRecord({ ts: NOW - 40 * DAY, correct: true }),
              createRecord({ ts: NOW - 41 * DAY, correct: false }),
            ],
          ],
        ])
      );

      const trend = await getAccuracyTrend();

      expect(trend.current).toBe(100);
      expect(trend.previous).toBe(50);
      expect(trend.improving).toBe(true);
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// WORD INSIGHTS TESTS
// ═══════════════════════════════════════════════════════════════════════════

describe('Word Insights', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (State as any).currentUid = 'test-user';
  });

  afterEach(() => {
    (State as any).currentUid = null;
  });

  describe('getFastestRecallWords', () => {
    it('returns words sorted by fastest recall', async () => {
      (Storage.getAllRecordsForUser as jest.Mock).mockResolvedValue(
        new Map([
          [
            'fast_word',
            [
              createRecord({ responseMs: 500, correct: true }),
              createRecord({ responseMs: 600, correct: true }),
              createRecord({ responseMs: 550, correct: true }),
            ],
          ],
          [
            'slow_word',
            [
              createRecord({ responseMs: 3000, correct: true }),
              createRecord({ responseMs: 3500, correct: true }),
              createRecord({ responseMs: 3200, correct: true }),
            ],
          ],
          [
            'medium_word',
            [
              createRecord({ responseMs: 1500, correct: true }),
              createRecord({ responseMs: 1600, correct: true }),
              createRecord({ responseMs: 1550, correct: true }),
            ],
          ],
        ])
      );

      const fastest = await getFastestRecallWords(3);

      expect(fastest.length).toBe(3);
      expect(fastest[0].targetId).toBe('fast_word');
      expect(fastest[1].targetId).toBe('medium_word');
      expect(fastest[2].targetId).toBe('slow_word');
    });
  });

  describe('getMostPracticedWords', () => {
    it('returns words by practice count', async () => {
      (Storage.getAllRecordsForUser as jest.Mock).mockResolvedValue(
        new Map([
          [
            'practiced_a_lot',
            [
              createRecord({}),
              createRecord({}),
              createRecord({}),
              createRecord({}),
              createRecord({}),
            ],
          ],
          ['practiced_less', [createRecord({}), createRecord({})]],
        ])
      );

      const mostPracticed = await getMostPracticedWords(2);

      expect(mostPracticed.length).toBe(2);
      expect(mostPracticed[0].targetId).toBe('practiced_a_lot');
      expect(mostPracticed[0].value).toBe(5);
      expect(mostPracticed[1].targetId).toBe('practiced_less');
      expect(mostPracticed[1].value).toBe(2);
    });
  });

  describe('getNeedsAttentionWords', () => {
    it('finds words with low accuracy', async () => {
      (Storage.getAllRecordsForUser as jest.Mock).mockResolvedValue(
        new Map([
          [
            'struggling_word',
            [
              createRecord({ correct: false }),
              createRecord({ correct: false }),
              createRecord({ correct: false }),
              createRecord({ correct: true }),
              createRecord({ correct: false }),
            ],
          ],
          [
            'easy_word',
            [
              createRecord({ correct: true }),
              createRecord({ correct: true }),
              createRecord({ correct: true }),
              createRecord({ correct: true }),
              createRecord({ correct: true }),
            ],
          ],
        ])
      );

      const needsAttention = await getNeedsAttentionWords(5);

      expect(needsAttention.length).toBe(1);
      expect(needsAttention[0].targetId).toBe('struggling_word');
      expect(needsAttention[0].value).toBe(20); // 1/5 = 20%
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// SESSION PATTERNS TESTS
// ═══════════════════════════════════════════════════════════════════════════

describe('Session Patterns', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (State as any).currentUid = 'test-user';
  });

  afterEach(() => {
    (State as any).currentUid = null;
  });

  it('identifies best hour for learning', async () => {
    // Mock records with hour-specific accuracy
    const morningTs = new Date('2025-01-06T09:00:00').getTime();
    const eveningTs = new Date('2025-01-06T21:00:00').getTime();

    const morningRecords = Array(20)
      .fill(null)
      .map(() => createRecord({ ts: morningTs, correct: true }));
    const eveningRecords = Array(20)
      .fill(null)
      .map((_, i) => createRecord({ ts: eveningTs, correct: i < 10 })); // 50% accuracy

    (Storage.getAllRecordsForUser as jest.Mock).mockResolvedValue(
      new Map([
        ['word1', morningRecords],
        ['word2', eveningRecords],
      ])
    );

    const patterns = await getSessionPatterns();

    expect(patterns.bestHour).toBe(9); // Morning is better
    expect(patterns.bestHourAccuracy).toBe(100);
  });

  it('returns defaults when no data', async () => {
    (State as any).currentUid = null;

    const patterns = await getSessionPatterns();

    expect(patterns.bestHour).toBe(9);
    expect(patterns.avgSessionMinutes).toBe(0);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// MILESTONES TESTS
// ═══════════════════════════════════════════════════════════════════════════

describe('Milestones', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (State as any).currentUid = 'test-user';
  });

  afterEach(() => {
    (State as any).currentUid = null;
  });

  it('tracks word count milestones', async () => {
    // Create 150 words
    const words = new Map();
    for (let i = 0; i < 150; i++) {
      words.set(`word${i}`, [createRecord({})]);
    }

    (Storage.getAllRecordsForUser as jest.Mock).mockResolvedValue(words);
    (Storage.getActivityHistory as jest.Mock).mockResolvedValue([]);

    const milestones = await getMilestones();

    const words100 = milestones.find(m => m.id === 'words_100');
    const words500 = milestones.find(m => m.id === 'words_500');

    expect(words100?.achieved).toBe(true);
    expect(words100?.progress).toBe(100);

    expect(words500?.achieved).toBe(false);
    expect(words500?.progress).toBe(30); // 150/500 * 100 = 30
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// PERSONAL RECORDS TESTS
// ═══════════════════════════════════════════════════════════════════════════

describe('Personal Records', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (State as any).currentUid = 'test-user';
  });

  afterEach(() => {
    (State as any).currentUid = null;
  });

  it('tracks fastest recall', async () => {
    (Storage.getAllRecordsForUser as jest.Mock).mockResolvedValue(
      new Map([
        [
          'fast_word',
          [
            createRecord({ responseMs: 200, correct: true }),
            createRecord({ responseMs: 500, correct: true }),
          ],
        ],
        [
          'slow_word',
          [
            createRecord({ responseMs: 1000, correct: true }),
          ],
        ],
      ])
    );
    (Storage.getActivityHistory as jest.Mock).mockResolvedValue([]);

    const records = await getPersonalRecords();

    expect(records.fastestRecall.targetId).toBe('fast_word');
    expect(records.fastestRecall.ms).toBe(200);
  });

  it('tracks most words in a day', async () => {
    const today = new Date().toISOString().split('T')[0];
    const todayTs = new Date(today).getTime() + 12 * 60 * 60 * 1000; // Noon

    (Storage.getAllRecordsForUser as jest.Mock).mockResolvedValue(
      new Map([
        [
          'word1',
          Array(50)
            .fill(null)
            .map(() => createRecord({ ts: todayTs })),
        ],
      ])
    );
    (Storage.getActivityHistory as jest.Mock).mockResolvedValue([]);

    const records = await getPersonalRecords();

    expect(records.mostWordsInDay.count).toBe(50);
    expect(records.mostWordsInDay.date).toBe(today);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// LEARNING JOURNEY TESTS
// ═══════════════════════════════════════════════════════════════════════════

describe('Learning Journey', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (State as any).currentUid = 'test-user';
  });

  afterEach(() => {
    (State as any).currentUid = null;
  });

  it('captures first word milestone', async () => {
    const firstDay = NOW - 30 * DAY;

    (Storage.getAllRecordsForUser as jest.Mock).mockResolvedValue(
      new Map([['first_word', [createRecord({ ts: firstDay })]]])
    );

    const journey = await getLearningJourney();

    expect(journey.length).toBeGreaterThanOrEqual(1);
    expect(journey[0].type).toBe('first_word');
    expect(journey[0].description).toContain('Started learning');
  });

  it('tracks word count milestones in journey', async () => {
    // Create 15 words learned over time
    const words = new Map();
    for (let i = 0; i < 15; i++) {
      words.set(`word${i}`, [createRecord({ ts: NOW - (15 - i) * DAY })]);
    }

    (Storage.getAllRecordsForUser as jest.Mock).mockResolvedValue(words);

    const journey = await getLearningJourney();

    // Should have first_word + words_10 milestones
    expect(journey.length).toBe(2);
    expect(journey[0].type).toBe('first_word');
    expect(journey[1].type).toBe('words_10');
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// WORD DIFFICULTY TESTS
// ═══════════════════════════════════════════════════════════════════════════

describe('Word Difficulty', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (State as any).currentUid = 'test-user';
  });

  afterEach(() => {
    (State as any).currentUid = null;
  });

  it('identifies hard words', async () => {
    (Storage.getAllRecordsForUser as jest.Mock).mockResolvedValue(
      new Map([
        [
          // Make this truly very_hard: 0% accuracy, slow response
          'hard_word',
          [
            createRecord({ correct: false, responseMs: 5000 }),
            createRecord({ correct: false, responseMs: 5500 }),
            createRecord({ correct: false, responseMs: 6000 }),
          ],
        ],
        [
          'easy_word',
          [
            createRecord({ correct: true, responseMs: 500 }),
            createRecord({ correct: true, responseMs: 600 }),
            createRecord({ correct: true, responseMs: 550 }),
          ],
        ],
      ])
    );

    const difficulty = await getWordDifficulty(2);

    // Find each word in results
    const hardWord = difficulty.find(d => d.targetId === 'hard_word');
    const easyWord = difficulty.find(d => d.targetId === 'easy_word');

    expect(hardWord).toBeDefined();
    // 0% accuracy = 100 difficulty from accuracy (weighted 0.7)
    // No correct responses means we use fallback (3000ms -> 60% speed)
    // Total: 100*0.7 + 60*0.3 = 70 + 18 = 88 -> very_hard
    expect(hardWord?.difficulty).toBe('very_hard');
    expect(hardWord?.score).toBeGreaterThan(75);

    expect(easyWord).toBeDefined();
    expect(easyWord?.difficulty).toBe('easy');
    expect(easyWord?.score).toBeLessThan(25);

    // Hard word should come first (sorted by difficulty)
    expect(difficulty[0].targetId).toBe('hard_word');
  });

  it('calculates difficulty score based on accuracy and speed', async () => {
    (Storage.getAllRecordsForUser as jest.Mock).mockResolvedValue(
      new Map([
        [
          'word',
          [
            createRecord({ correct: false, responseMs: 2000 }),
            createRecord({ correct: true, responseMs: 2000 }),
            createRecord({ correct: true, responseMs: 2000 }),
          ],
        ],
      ])
    );

    const difficulty = await getWordDifficulty(1);

    // 67% accuracy -> 33% accuracy difficulty
    // 2000ms response -> 40% speed difficulty
    // Combined: 33*0.7 + 40*0.3 = 23.1 + 12 = 35.1 -> "medium"
    expect(difficulty[0].difficulty).toBe('medium');
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// getAllInsights AGGREGATION
// ═══════════════════════════════════════════════════════════════════════════

describe('getAllInsights', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (State as any).currentUid = 'test-user';
  });

  afterEach(() => {
    (State as any).currentUid = null;
  });

  it('returns all insights in one call', async () => {
    (Storage.getAllRecordsForUser as jest.Mock).mockResolvedValue(
      new Map([
        [
          'word1',
          [
            createRecord({ ts: NOW - DAY }),
            createRecord({ ts: NOW - 2 * DAY }),
            createRecord({ ts: NOW - 3 * DAY }),
          ],
        ],
      ])
    );
    (Storage.getActivityHistory as jest.Mock).mockResolvedValue([
      { date: new Date().toISOString().split('T')[0], eventCount: 10, durationMs: 600000 },
    ]);

    const insights = await getAllInsights();

    expect(insights.trends).toBeDefined();
    expect(insights.trends.learningSpeed).toBeDefined();
    expect(insights.trends.retention).toBeDefined();
    expect(insights.trends.responseTime).toBeDefined();
    expect(insights.trends.accuracy).toBeDefined();

    expect(insights.wordInsights).toBeDefined();
    expect(insights.sessionPatterns).toBeDefined();
    expect(insights.milestones).toBeDefined();
    expect(insights.records).toBeDefined();
    expect(insights.journey).toBeDefined();
    expect(insights.wordDifficulty).toBeDefined();
  });
});

