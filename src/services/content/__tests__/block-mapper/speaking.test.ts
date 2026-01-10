/**
 * Speaking Block Mapper Tests
 *
 * Tests for mapping speaking practice blocks:
 * - speaking_practice → speaking
 * - speech_practice_v2 → speech_practice_v2
 */

import {
  mapSpeakingPracticeToSpeaking,
  mapSpeechPracticeV2,
} from '../../block-mapper/speaking';
import { setBlockMapperContext, clearBlockMapperContext } from '../../block-mapper/context';
import { resetBlockCounter } from '../../block-mapper/utils';

// -----------------------------------------------------------------------------
// Setup & Teardown
// -----------------------------------------------------------------------------

beforeEach(() => {
  resetBlockCounter();
  setBlockMapperContext({
    hskLevel: 1,
    version: 'v1.0.0',
    vocabByHanzi: new Map(),
  });
});

afterEach(() => {
  clearBlockMapperContext();
});

// -----------------------------------------------------------------------------
// mapSpeakingPracticeToSpeaking
// -----------------------------------------------------------------------------

describe('mapSpeakingPracticeToSpeaking', () => {
  it('maps speaking practice block', () => {
    const result = mapSpeakingPracticeToSpeaking({
      target_text: '你好',
      target_pinyin: 'nǐ hǎo',
      target_english: 'Hello',
    });

    expect(result.type).toBe('speaking');
    expect(result.targetSentence).toBe('你好');
    expect(result.pinyin).toBe('nǐ hǎo');
    expect(result.translation).toBe('Hello');
  });

  it('handles camelCase field names', () => {
    const result = mapSpeakingPracticeToSpeaking({
      targetText: '你好',
      targetPinyin: 'nǐ hǎo',
      targetEnglish: 'Hello',
    });

    expect(result.targetSentence).toBe('你好');
    expect(result.pinyin).toBe('nǐ hǎo');
    expect(result.translation).toBe('Hello');
  });

  it('resolves reference_audio_url', () => {
    const result = mapSpeakingPracticeToSpeaking({
      target_text: '你好',
      reference_audio_url: 'audio/nihao.mp3',
    });

    expect(result.audioUrl).toContain('audio/nihao.mp3');
  });

  it('resolves referenceAudioUrl', () => {
    const result = mapSpeakingPracticeToSpeaking({
      target_text: '你好',
      referenceAudioUrl: 'audio/nihao.mp3',
    });

    expect(result.audioUrl).toContain('audio/nihao.mp3');
  });

  it('resolves audioUrl as fallback', () => {
    const result = mapSpeakingPracticeToSpeaking({
      target_text: '你好',
      audioUrl: 'audio/nihao.mp3',
    });

    expect(result.audioUrl).toContain('audio/nihao.mp3');
  });

  it('uses defaults for missing fields', () => {
    const result = mapSpeakingPracticeToSpeaking({});

    expect(result.targetSentence).toBe('');
    expect(result.pinyin).toBe('');
    expect(result.translation).toBe('');
    expect(result.audioUrl).toBeUndefined();
  });

  it('preserves absolute audio URLs', () => {
    const result = mapSpeakingPracticeToSpeaking({
      target_text: '你好',
      audioUrl: 'https://cdn.example.com/audio.mp3',
    });

    expect(result.audioUrl).toBe('https://cdn.example.com/audio.mp3');
  });
});

// -----------------------------------------------------------------------------
// mapSpeechPracticeV2
// -----------------------------------------------------------------------------

describe('mapSpeechPracticeV2', () => {
  it('maps speech practice v2 block', () => {
    const result = mapSpeechPracticeV2({
      instruction: 'Repeat after me',
      text: '你好',
      pinyin: 'nǐ hǎo',
      meaning: 'Hello',
      segments: [
        { word: '你', pinyin: 'nǐ', writtenTone: 3, actualTone: 3, startMs: 0, endMs: 500 },
        { word: '好', pinyin: 'hǎo', writtenTone: 3, actualTone: 3, startMs: 500, endMs: 1000 },
      ],
    });

    expect(result.type).toBe('speech_practice_v2');
    expect(result.instruction).toBe('Repeat after me');
    expect(result.text).toBe('你好');
    expect(result.pinyin).toBe('nǐ hǎo');
    expect(result.meaning).toBe('Hello');
    expect(result.segments).toHaveLength(2);
  });

  it('maps segment data correctly', () => {
    const result = mapSpeechPracticeV2({
      text: '你',
      segments: [
        { word: '你', pinyin: 'nǐ', writtenTone: 3, actualTone: 2, startMs: 100, endMs: 500 },
      ],
    });

    const segment = result.segments[0];
    expect(segment.word).toBe('你');
    expect(segment.pinyin).toBe('nǐ');
    expect(segment.writtenTone).toBe(3);
    expect(segment.actualTone).toBe(2);
    expect(segment.startMs).toBe(100);
    expect(segment.endMs).toBe(500);
  });

  it('handles missing tone values with defaults', () => {
    const result = mapSpeechPracticeV2({
      text: '你',
      segments: [
        { word: '你', pinyin: 'nǐ' },
      ],
    });

    const segment = result.segments[0];
    expect(segment.writtenTone).toBe(0);
    expect(segment.actualTone).toBe(0);
    expect(segment.startMs).toBe(0);
    expect(segment.endMs).toBe(0);
  });

  it('uses writtenTone for actualTone if not provided', () => {
    const result = mapSpeechPracticeV2({
      text: '你',
      segments: [
        { word: '你', pinyin: 'nǐ', writtenTone: 3 },
      ],
    });

    expect(result.segments[0].actualTone).toBe(3);
  });

  it('resolves audio URLs', () => {
    const result = mapSpeechPracticeV2({
      text: '你好',
      audioUrl: 'audio/nihao.mp3',
      segments: [],
    });

    expect(result.audioUrl).toContain('audio/nihao.mp3');
  });

  it('includes optional fields', () => {
    const result = mapSpeechPracticeV2({
      text: '你好',
      audioDurationMs: 1500,
      hint: 'Focus on the third tone',
      isMandatory: true,
      segments: [],
    });

    expect(result.audioDurationMs).toBe(1500);
    expect(result.hint).toBe('Focus on the third tone');
    expect(result.isMandatory).toBe(true);
  });

  it('uses default instruction if missing', () => {
    const result = mapSpeechPracticeV2({
      text: '你好',
      segments: [],
    });

    expect(result.instruction).toBe('Repeat this phrase');
  });

  it('handles empty segments array', () => {
    const result = mapSpeechPracticeV2({
      text: '你好',
    });

    expect(result.segments).toEqual([]);
  });
});

