/**
 * Educational Block Mapper Tests
 *
 * Tests for mapping educational blocks:
 * - intro → hero
 * - hero_hanzi → vocabulary
 * - explain
 * - tip
 * - pattern → grammar
 * - dialogue
 * - reading_passage → reading
 * - celebration → summary
 */

import {
  mapIntroToHero,
  mapHeroHanziToVocabulary,
  mapExplain,
  mapTip,
  mapPatternToGrammar,
  mapDialogue,
  mapReadingPassageToReading,
  mapCelebrationToSummary,
} from '../../block-mapper/educational';
import { setBlockMapperContext, clearBlockMapperContext } from '../../block-mapper/context';
import { resetBlockCounter } from '../../block-mapper/utils';
import type { R2Vocab } from '../../types';

// -----------------------------------------------------------------------------
// Setup & Teardown
// -----------------------------------------------------------------------------

beforeEach(() => {
  resetBlockCounter();
  // Set up context with test vocabulary
  const vocabByHanzi = new Map<string, R2Vocab>();
  vocabByHanzi.set('你好', {
    id: 'v1',
    hanzi: '你好',
    pinyin: 'nǐ hǎo',
    english: 'hello',
    audioFile: 'audio/nihao.mp3',
  });
  vocabByHanzi.set('老师', {
    id: 'v2',
    hanzi: '老师',
    pinyin: 'lǎo shī',
    english: 'teacher',
    audioFile: 'audio/laoshi.mp3',
  });
  vocabByHanzi.set('学生', {
    id: 'v3',
    hanzi: '学生',
    pinyin: 'xué shēng',
    english: 'student',
  });

  setBlockMapperContext({
    hskLevel: 1,
    version: 'v1.0.0',
    vocabByHanzi,
  });
});

afterEach(() => {
  clearBlockMapperContext();
});

// -----------------------------------------------------------------------------
// mapIntroToHero
// -----------------------------------------------------------------------------

describe('mapIntroToHero', () => {
  it('maps basic intro block to hero', () => {
    const result = mapIntroToHero({
      titleEn: 'Welcome to Lesson 1',
      introText: 'Learn basic greetings',
    });

    expect(result.type).toBe('hero');
    expect(result.title).toBe('Welcome to Lesson 1');
    expect(result.subtitle).toBe('Learn basic greetings');
    expect(result.theme).toBe('bright_morning');
    expect(result.id).toMatch(/^block_\d+_\d+$/);
  });

  it('falls back to title if titleEn missing', () => {
    const result = mapIntroToHero({
      title: 'Fallback Title',
    });

    expect(result.title).toBe('Fallback Title');
  });

  it('uses defaults for missing fields', () => {
    const result = mapIntroToHero({});

    expect(result.title).toBe('Welcome');
    expect(result.subtitle).toBe('');
  });

  it('prefers titleEn over title', () => {
    const result = mapIntroToHero({
      titleEn: 'English Title',
      title: 'Other Title',
    });

    expect(result.title).toBe('English Title');
  });
});

// -----------------------------------------------------------------------------
// mapHeroHanziToVocabulary
// -----------------------------------------------------------------------------

describe('mapHeroHanziToVocabulary', () => {
  it('maps hero_hanzi to vocabulary block', () => {
    const result = mapHeroHanziToVocabulary({
      hanzi: '你好',
      pinyin: 'nǐ hǎo',
      translation: 'hello',
    });

    expect(result.type).toBe('vocabulary');
    expect(result.items).toHaveLength(1);
    expect(result.items[0].hanzi).toBe('你好');
    expect(result.items[0].pinyin).toBe('nǐ hǎo');
    expect(result.items[0].meaning).toBe('hello');
    expect(result.items[0].highlight).toBe('new');
  });

  it('enriches audio from vocab context', () => {
    const result = mapHeroHanziToVocabulary({
      hanzi: '你好',
      pinyin: 'nǐ hǎo',
      translation: 'hello',
      // No audioUrl provided - should be enriched
    });

    expect(result.items[0].audioUrl).toContain('audio/nihao.mp3');
  });

  it('uses provided audioUrl if available', () => {
    const result = mapHeroHanziToVocabulary({
      hanzi: '你好',
      pinyin: 'nǐ hǎo',
      translation: 'hello',
      audioUrl: 'https://cdn.example.com/custom.mp3',
    });

    expect(result.items[0].audioUrl).toBe('https://cdn.example.com/custom.mp3');
  });

  it('falls back to english if translation missing', () => {
    const result = mapHeroHanziToVocabulary({
      hanzi: '你好',
      pinyin: 'nǐ hǎo',
      english: 'hello from english field',
    });

    expect(result.items[0].meaning).toBe('hello from english field');
  });

  it('handles missing vocab gracefully', () => {
    const result = mapHeroHanziToVocabulary({
      hanzi: '未知词', // Not in our test vocab
      pinyin: 'wèi zhī cí',
      translation: 'unknown word',
    });

    expect(result.items[0].hanzi).toBe('未知词');
    expect(result.items[0].audioUrl).toBeUndefined();
  });
});

// -----------------------------------------------------------------------------
// mapExplain
// -----------------------------------------------------------------------------

describe('mapExplain', () => {
  it('maps explain block with markdown', () => {
    const result = mapExplain({
      title: 'Grammar Point',
      markdown: '**Subject + Verb** is a common pattern.',
    });

    expect(result.type).toBe('explain');
    expect(result.title).toBe('Grammar Point');
    expect(result.description).toBe('**Subject + Verb** is a common pattern.');
  });

  it('enriches examples with vocab data', () => {
    const result = mapExplain({
      title: 'Greeting',
      markdown: 'How to say hello',
      examples: [
        { hanzi: '你好', pinyin: 'nǐ hǎo', translation: 'hello' },
      ],
    });

    expect(result.examples).toHaveLength(1);
    expect(result.examples![0].hanzi).toBe('你好');
    expect(result.examples![0].audioUrl).toContain('audio/nihao.mp3');
  });

  it('handles examples with sentence field instead of hanzi', () => {
    const result = mapExplain({
      title: 'Test',
      content: 'Content here',
      examples: [
        { sentence: '老师好', translation: 'Hello teacher' },
      ],
    });

    expect(result.examples![0].hanzi).toBe('老师好');
  });

  it('returns undefined examples if none provided', () => {
    const result = mapExplain({
      title: 'No Examples',
      markdown: 'Just text',
    });

    expect(result.examples).toBeUndefined();
  });

  it('falls back to content if markdown missing', () => {
    const result = mapExplain({
      title: 'Test',
      content: 'Fallback content',
    });

    expect(result.description).toBe('Fallback content');
  });
});

// -----------------------------------------------------------------------------
// mapTip
// -----------------------------------------------------------------------------

describe('mapTip', () => {
  it('maps tip block', () => {
    const result = mapTip({
      title: 'Pro Tip',
      markdown: 'Practice every day!',
      icon: '💡',
    });

    expect(result.type).toBe('tip');
    expect(result.title).toBe('Pro Tip');
    expect(result.content).toBe('Practice every day!');
    expect(result.icon).toBe('💡');
  });

  it('uses defaults for missing fields', () => {
    const result = mapTip({});

    expect(result.title).toBe('Tip');
    expect(result.content).toBe('');
  });
});

// -----------------------------------------------------------------------------
// mapPatternToGrammar
// -----------------------------------------------------------------------------

describe('mapPatternToGrammar', () => {
  it('maps pattern block to grammar', () => {
    const result = mapPatternToGrammar({
      title: 'Subject + Verb + Object',
      template: 'S + V + O',
      examples: [
        { hanzi: '我喝水', pinyin: 'wǒ hē shuǐ', translation: 'I drink water' },
      ],
    });

    expect(result.type).toBe('grammar');
    expect(result.title).toBe('Subject + Verb + Object');
    expect(result.description).toBe('S + V + O');
    expect(result.examples).toHaveLength(1);
    expect(result.examples[0].sentence).toBe('我喝水');
  });

  it('handles empty examples', () => {
    const result = mapPatternToGrammar({
      title: 'Pattern',
      template: 'A + B',
    });

    expect(result.examples).toEqual([]);
  });
});

// -----------------------------------------------------------------------------
// mapDialogue
// -----------------------------------------------------------------------------

describe('mapDialogue', () => {
  it('maps dialogue block with exchanges', () => {
    const result = mapDialogue({
      scenario: 'At the coffee shop',
      exchanges: [
        { speaker: 'A', text: '你好', translation: 'Hello' },
        { speaker: 'B', text: '你好！', translation: 'Hello!' },
      ],
    });

    expect(result.type).toBe('dialogue');
    expect(result.title).toBe('At the coffee shop');
    expect(result.exchanges).toHaveLength(2);
    expect(result.exchanges[0].speaker).toBe('A');
    expect(result.exchanges[0].hanzi).toBe('你好');
  });

  it('enriches pinyin from vocab for comma-delimited text', () => {
    const result = mapDialogue({
      scenario: 'Test',
      exchanges: [
        { speaker: 'A', text: '你好,老师' }, // Comma-delimited
      ],
    });

    // Should join without commas and enrich pinyin
    expect(result.exchanges[0].hanzi).toBe('你好老师');
    expect(result.exchanges[0].pinyin).toContain('nǐ hǎo');
    expect(result.exchanges[0].pinyin).toContain('lǎo shī');
  });

  it('resolves audio URLs for exchanges', () => {
    const result = mapDialogue({
      scenario: 'Test',
      exchanges: [
        { speaker: 'A', text: '你好', audioUrl: 'audio/dialogue1.mp3' },
      ],
    });

    expect(result.exchanges[0].audioUrl).toContain('audio/dialogue1.mp3');
  });

  it('defaults speaker to A if missing', () => {
    const result = mapDialogue({
      scenario: 'Test',
      exchanges: [
        { text: '你好' },
      ],
    });

    expect(result.exchanges[0].speaker).toBe('A');
  });
});

// -----------------------------------------------------------------------------
// mapReadingPassageToReading
// -----------------------------------------------------------------------------

describe('mapReadingPassageToReading', () => {
  it('maps reading passage with paragraphs', () => {
    const result = mapReadingPassageToReading({
      instruction: 'Read the passage',
      paragraphs: [
        { hanzi: '你好！', pinyin: 'nǐ hǎo' },
        { hanzi: '老师好。', pinyin: 'lǎo shī hǎo' },
      ],
    });

    expect(result.type).toBe('reading');
    expect(result.title).toBe('Read the passage');
    expect(result.content).toContain('你好！');
    expect(result.content).toContain('老师好。');
  });

  it('handles comma-delimited format for perfect word-level alignment', () => {
    const result = mapReadingPassageToReading({
      instruction: 'Read',
      paragraphs: [
        { hanzi: '你好,！,老师,。' },
      ],
    });

    // Content should have commas stripped
    expect(result.content).toBe('你好！老师。');

    // Should have 4 segments (2 words + 2 punctuation)
    expect(result.segmentedContent).toBeDefined();
    expect(result.segmentedContent!.length).toBe(4);

    // Words should have pinyin, punctuation should not
    const nihaoSegment = result.segmentedContent!.find(s => s.hanzi === '你好');
    expect(nihaoSegment?.pinyin).toBe('nǐ hǎo');

    const punctSegment = result.segmentedContent!.find(s => s.hanzi === '！');
    expect(punctSegment?.pinyin).toBeUndefined();
  });

  it('builds sentenceAudios array for highlighting', () => {
    const result = mapReadingPassageToReading({
      instruction: 'Read',
      paragraphs: [
        { hanzi: '你好', audioUrl: 'audio/p1.mp3' },
        { hanzi: '老师', audioUrl: 'audio/p2.mp3' },
      ],
    });

    expect(result.sentenceAudios).toBeDefined();
    expect(result.sentenceAudios!.length).toBe(2);
    expect(result.sentenceAudios![0].startIndex).toBe(0);
    expect(result.sentenceAudios![0].endIndex).toBe(1); // 你 and 好
  });

  it('handles empty paragraphs', () => {
    const result = mapReadingPassageToReading({
      instruction: 'Read',
      paragraphs: [],
    });

    expect(result.content).toBe('');
    expect(result.segmentedContent).toBeUndefined();
  });
});

// -----------------------------------------------------------------------------
// mapCelebrationToSummary
// -----------------------------------------------------------------------------

describe('mapCelebrationToSummary', () => {
  it('maps celebration block to summary', () => {
    const result = mapCelebrationToSummary({
      xpEarned: 150,
      repairedWords: [
        { hanzi: '你好', pinyin: 'nǐ hǎo' },
      ],
    });

    expect(result.type).toBe('summary');
    expect(result.xpEarned).toBe(150);
    expect(result.repairedWords).toHaveLength(1);
  });

  it('uses defaults for missing fields', () => {
    const result = mapCelebrationToSummary({});

    expect(result.xpEarned).toBe(100);
    expect(result.repairedWords).toEqual([]);
  });
});

