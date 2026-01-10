/**
 * Content Enricher
 *
 * Builds vocabulary lookup map and enriches block word arrays
 * with pinyin, english, and audio URLs.
 */

import type { R2Block, R2Vocab } from '../content/types';
import type { LessonBlock } from '../../types/lesson';
import type { VocabLookupMap, EnrichedWord } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// VOCAB LOOKUP MAP
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Build a lookup map from hanzi → vocabulary entry
 * Enables O(1) lookups during enrichment
 */
export function buildVocabLookup(vocabulary: R2Vocab[]): VocabLookupMap {
  const map = new Map<string, R2Vocab>();
  
  for (const vocab of vocabulary) {
    map.set(vocab.hanzi, vocab);
  }
  
  return map;
}

/**
 * Enrich a single hanzi word with vocab data
 */
export function enrichWord(
  hanzi: string,
  vocabMap: VocabLookupMap,
  audioBaseUrl?: string
): EnrichedWord {
  const vocab = vocabMap.get(hanzi);
  
  if (vocab) {
    return {
      hanzi: vocab.hanzi,
      pinyin: vocab.pinyin,
      english: vocab.english,
      audioUrl: vocab.audioFile 
        ? resolveAudioUrl(vocab.audioFile, audioBaseUrl)
        : undefined,
    };
  }
  
  // Word not in vocab, return hanzi only
  return { hanzi };
}

/**
 * Enrich an array of hanzi words
 */
export function enrichWords(
  words: string[],
  vocabMap: VocabLookupMap,
  audioBaseUrl?: string
): EnrichedWord[] {
  return words.map(hanzi => enrichWord(hanzi, vocabMap, audioBaseUrl));
}

// ═══════════════════════════════════════════════════════════════════════════
// AUDIO URL RESOLUTION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Resolve a relative audio path to full URL
 */
function resolveAudioUrl(audioPath: string, baseUrl?: string): string {
  // If already absolute URL, return as-is
  if (audioPath.startsWith('http://') || audioPath.startsWith('https://')) {
    return audioPath;
  }
  
  // If no base URL, return path as-is (might be handled elsewhere)
  if (!baseUrl) {
    return audioPath;
  }
  
  // Combine base URL with path
  const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const cleanPath = audioPath.startsWith('/') ? audioPath.slice(1) : audioPath;
  
  return `${cleanBase}/${cleanPath}`;
}

// ═══════════════════════════════════════════════════════════════════════════
// BLOCK ENRICHMENT
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Map and enrich a single R2 block to app LessonBlock format
 * This is the enriched version of mapBlock from LessonContext
 */
export function enrichBlock(
  r2Block: R2Block,
  index: number,
  vocabMap: VocabLookupMap,
  audioBaseUrl?: string
): LessonBlock {
  const { type, content } = r2Block;
  const id = `block-${index}`;

  switch (type) {
    case 'intro':
      return {
        id,
        type: 'hero',
        title: (content.titleEn as string) || 'Lesson',
        subtitle: (content.introText as string) || '',
      };

    case 'hero_hanzi':
      return {
        id,
        type: 'vocabulary',
        items: [{
          hanzi: content.hanzi as string,
          pinyin: content.pinyin as string,
          meaning: content.translation as string,
          audioUrl: content.audioUrl 
            ? resolveAudioUrl(content.audioUrl as string, audioBaseUrl)
            : undefined,
        }],
      };

    case 'explain':
      return {
        id,
        type: 'explain',
        title: (content.title as string) || 'Explanation',
        description: (content.markdown as string) || '',
      };

    case 'tip':
      return {
        id,
        type: 'tip',
        title: (content.title as string) || 'Tip',
        content: (content.markdown as string) || '',
        icon: content.icon as string | undefined,
      };

    case 'pattern':
      return {
        id,
        type: 'pattern',
        content: {
          title: (content.title as string) || 'Pattern',
          template: (content.template as string) || '',
          examples: ((content.examples as unknown[]) || []).map((ex: unknown) => {
            const example = ex as Record<string, unknown>;
            return {
              hanzi: example.hanzi as string,
              pinyin: example.pinyin as string,
              translation: example.translation as string,
              audioUrl: example.audioUrl 
                ? resolveAudioUrl(example.audioUrl as string, audioBaseUrl)
                : undefined,
            };
          }),
        },
      };

    case 'exercise_multiple_choice':
      return {
        id,
        type: 'quiz',
        question: content.question as string,
        questionPinyin: content.questionPinyin as string | undefined,
        options: ((content.options as unknown[]) || []).map((opt: unknown) => {
          const option = opt as Record<string, unknown>;
          return option.text as string;
        }),
        correctAnswer: (() => {
          const options = (content.options as unknown[]) || [];
          const correct = options.find((opt: unknown) => {
            const option = opt as Record<string, unknown>;
            return option.isCorrect === true;
          }) as Record<string, unknown> | undefined;
          return (correct?.text as string) || '';
        })(),
        explanation: content.explanation as string | undefined,
        audioUrl: content.questionAudioUrl 
          ? resolveAudioUrl(content.questionAudioUrl as string, audioBaseUrl)
          : undefined,
      };

    case 'exercise_drag_sentence': {
      const wordPool = (content.wordPool as string[]) || [];
      const enrichedSegments = enrichWords(wordPool, vocabMap, audioBaseUrl);
      
      return {
        id,
        type: 'drag_sentence',
        english: (content.instruction as string) || '',
        segments: wordPool,
        segmentsEnriched: enrichedSegments,
        correctOrder: (content.correctOrder as string[]) || [],
        audioUrl: content.audioUrl 
          ? resolveAudioUrl(content.audioUrl as string, audioBaseUrl)
          : undefined,
      };
    }

    case 'exercise_spot_error': {
      const words = (content.words as string[]) || [];
      const incorrectIndex = content.incorrectWordIndex as number;
      
      return {
        id,
        type: 'intruder',
        segments: words.map((word, idx) => ({
          text: word,
          isIntruder: idx === incorrectIndex,
        })),
        segmentsEnriched: words.map((hanzi, idx) => ({
          ...enrichWord(hanzi, vocabMap, audioBaseUrl),
          isIntruder: idx === incorrectIndex,
        })),
      };
    }

    case 'exercise_build_sentence': {
      // Handle new slot-based format
      const slots = content.slots as { content: string | null; isFixed: boolean }[] | undefined;
      const phrasePool = (content.phrasePool as string[]) || [];
      const correctSentence = (content.correctSentence as string[]) || [];
      
      // Build sentence parts from slots or fall back to old format
      let sentenceParts: string[];
      if (slots) {
        sentenceParts = slots.map(s => s.content || '___');
      } else {
        sentenceParts = (content.sentence as string)?.split('___') || ['', ''];
      }
      
      // Get correct answer
      const correctAnswer = slots 
        ? correctSentence.find((_, i) => slots[i] && !slots[i].isFixed) || ''
        : (content.correctAnswer as string) || '';
      
      // Build options from phrasePool or old format
      const options = phrasePool.length > 0 
        ? phrasePool 
        : [correctAnswer, ...((content.distractors as string[]) || [])];
      
      return {
        id,
        type: 'build_sentence',
        sentenceParts,
        sentencePartsEnriched: enrichWords(
          sentenceParts.filter(p => p !== '___'),
          vocabMap,
          audioBaseUrl
        ),
        options,
        optionsEnriched: enrichWords(options, vocabMap, audioBaseUrl),
        correctAnswer,
        english: (content.instruction as string) || '',
      };
    }

    case 'dialogue':
      return {
        id,
        type: 'dialogue',
        title: (content.scenario as string) || 'Dialogue',
        exchanges: ((content.exchanges as unknown[]) || []).map((ex: unknown) => {
          const exchange = ex as Record<string, unknown>;
          return {
            speaker: exchange.speaker as string,
            hanzi: exchange.text as string,
            pinyin: exchange.pinyin as string | undefined,
            translation: exchange.translation as string | undefined,
            audioUrl: exchange.audioUrl 
              ? resolveAudioUrl(exchange.audioUrl as string, audioBaseUrl)
              : undefined,
          };
        }),
      };

    case 'reading_passage':
      return {
        id,
        type: 'reading',
        title: 'Reading',
        content: ((content.paragraphs as unknown[]) || []).map((p: unknown) => {
          const para = p as Record<string, unknown>;
          return para.hanzi as string;
        }).join('\n\n'),
        segmentedContent: ((content.paragraphs as unknown[]) || []).map((p: unknown) => {
          const para = p as Record<string, unknown>;
          return {
            hanzi: para.hanzi as string,
            pinyin: para.pinyin as string | undefined,
            translation: para.translation as string | undefined,
            audioUrl: para.audioUrl 
              ? resolveAudioUrl(para.audioUrl as string, audioBaseUrl)
              : undefined,
          };
        }),
      };

    case 'reading_comprehension': {
      const questions = (content.questions as unknown[]) || [];
      const firstQ = questions[0] as Record<string, unknown> | undefined;
      
      if (!firstQ) {
        return {
          id,
          type: 'quiz',
          question: 'Question',
          options: [],
          correctAnswer: '',
        };
      }
      
      return {
        id,
        type: 'quiz',
        question: firstQ.question as string,
        options: ((firstQ.choices as unknown[]) || []).map((c: unknown) => {
          const choice = c as Record<string, unknown>;
          return choice.text as string;
        }),
        correctAnswer: (() => {
          const choices = (firstQ.choices as unknown[]) || [];
          const correct = choices.find((c: unknown) => {
            const choice = c as Record<string, unknown>;
            return choice.isCorrect === true;
          }) as Record<string, unknown> | undefined;
          return (correct?.text as string) || '';
        })(),
        explanation: content.explanation as string | undefined,
      };
    }

    case 'speaking_practice':
      return {
        id,
        type: 'speaking',
        targetSentence: content.target_text as string,
        pinyin: content.target_pinyin as string,
        translation: content.target_english as string,
        audioUrl: content.reference_audio_url 
          ? resolveAudioUrl(content.reference_audio_url as string, audioBaseUrl)
          : undefined,
      };

    case 'speech_practice_v2':
      return {
        id,
        type: 'speech_practice_v2',
        instruction: content.instruction as string,
        text: content.text as string,
        pinyin: content.pinyin as string,
        meaning: content.meaning as string,
        audioUrl: content.audioUrl 
          ? resolveAudioUrl(content.audioUrl as string, audioBaseUrl)
          : undefined,
        audioDurationMs: content.audioDurationMs as number | undefined,
        segments: ((content.segments as unknown[]) || []).map((s: unknown) => {
          const seg = s as Record<string, unknown>;
          return {
            word: seg.word as string,
            pinyin: seg.pinyin as string,
            writtenTone: (seg.writtenTone as 0 | 1 | 2 | 3 | 4) || 0,
            actualTone: (seg.actualTone as 0 | 1 | 2 | 3 | 4) || 0,
            startMs: (seg.startMs as number) || 0,
            endMs: (seg.endMs as number) || 0,
          };
        }),
        hint: content.hint as string | undefined,
        isMandatory: content.isMandatory as boolean | undefined,
      };

    case 'celebration':
      return {
        id,
        type: 'summary',
        xpEarned: 50,
        repairedWords: [],
      };

    default:
      // Fallback for unknown block types
      if (__DEV__) {
        console.warn('[Enricher] Unknown block type:', type);
      }
      return {
        id,
        type: 'tip',
        title: 'Content',
        content: JSON.stringify(content, null, 2),
      };
  }
}

/**
 * Enrich all blocks in a lesson
 */
export function enrichBlocks(
  blocks: R2Block[],
  vocabMap: VocabLookupMap,
  audioBaseUrl?: string
): LessonBlock[] {
  return blocks.map((block, index) => 
    enrichBlock(block, index, vocabMap, audioBaseUrl)
  );
}

