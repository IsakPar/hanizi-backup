/**
 * Speaking Block Mappers
 *
 * Maps speaking practice blocks:
 * - speaking_practice → speaking
 * - speech_practice_v2 → speech_practice_v2
 */

import type {
  SpeakingBlockContent,
  SpeechPracticeV2BlockContent,
} from '../../../types/lesson';
import { generateBlockId } from './utils';
import { resolveAudioUrl } from './context';

export function mapSpeakingPracticeToSpeaking(content: Record<string, unknown>): SpeakingBlockContent {
  const rawAudioUrl = content.reference_audio_url || content.referenceAudioUrl || content.audioUrl;
  return {
    id: generateBlockId(),
    type: 'speaking',
    targetSentence: (content.target_text || content.targetText || '') as string,
    pinyin: (content.target_pinyin || content.targetPinyin || '') as string,
    translation: (content.target_english || content.targetEnglish || '') as string,
    audioUrl: rawAudioUrl ? resolveAudioUrl(rawAudioUrl as string) : undefined,
  };
}

export function mapSpeechPracticeV2(content: Record<string, unknown>): SpeechPracticeV2BlockContent {
  const segments = ((content.segments || []) as Record<string, unknown>[]).map((seg) => ({
    word: (seg.word || '') as string,
    pinyin: (seg.pinyin || '') as string,
    writtenTone: (seg.writtenTone ?? 0) as 0 | 1 | 2 | 3 | 4,
    actualTone: (seg.actualTone ?? seg.writtenTone ?? 0) as 0 | 1 | 2 | 3 | 4,
    startMs: (seg.startMs ?? 0) as number,
    endMs: (seg.endMs ?? 0) as number,
  }));

  return {
    id: generateBlockId(),
    type: 'speech_practice_v2',
    instruction: (content.instruction || 'Repeat this phrase') as string,
    text: (content.text || '') as string,
    pinyin: (content.pinyin || '') as string,
    meaning: (content.meaning || '') as string,
    audioUrl: content.audioUrl ? resolveAudioUrl(content.audioUrl as string) : undefined,
    audioDurationMs: content.audioDurationMs as number | undefined,
    segments,
    hint: content.hint as string | undefined,
    isMandatory: content.isMandatory as boolean | undefined,
  };
}

