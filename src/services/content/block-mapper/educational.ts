/**
 * Educational Block Mappers
 *
 * Maps educational (non-testable) blocks:
 * - intro → hero
 * - hero_hanzi → vocabulary
 * - explain
 * - tip
 * - pattern → grammar
 * - dialogue
 * - reading_passage → reading
 * - celebration → summary
 */

import type {
  HeroBlockContent,
  VocabularyBlockContent,
  GrammarBlockContent,
  ExplainBlockContent,
  TipBlockContent,
  DialogueBlockContent,
  ReadingBlockContent,
  SummaryBlockContent,
} from '../../../types/lesson';
import { generateBlockId } from './utils';
import {
  resolveAudioUrl,
  getVocabAudioUrl,
  getVocabPinyin,
  getVocabEnriched,
} from './context';

export function mapIntroToHero(content: Record<string, unknown>): HeroBlockContent {
  return {
    id: generateBlockId(),
    type: 'hero',
    title: (content.titleEn || content.title || 'Welcome') as string,
    subtitle: (content.introText || content.subtitle || '') as string,
    theme: 'bright_morning',
  };
}

export function mapHeroHanziToVocabulary(content: Record<string, unknown>): VocabularyBlockContent {
  const hanzi = (content.hanzi || '') as string;

  let audioUrl: string | undefined;
  if (content.audioUrl) {
    audioUrl = resolveAudioUrl(content.audioUrl as string);
  }
  if (!audioUrl) {
    audioUrl = getVocabAudioUrl(hanzi);
  }

  return {
    id: generateBlockId(),
    type: 'vocabulary',
    items: [{
      hanzi,
      pinyin: (content.pinyin || '') as string,
      meaning: (content.translation || content.english || '') as string,
      audioUrl,
      highlight: 'new',
    }],
  };
}

export function mapExplain(content: Record<string, unknown>): ExplainBlockContent {
  const examples = ((content.examples || []) as Record<string, unknown>[]).map((ex) => {
    const enriched = getVocabEnriched((ex.hanzi || ex.sentence || '') as string);
    return {
      hanzi: (ex.hanzi || ex.sentence || '') as string,
      pinyin: enriched.pinyin || (ex.pinyin as string | undefined),
      translation: enriched.translation || (ex.translation as string | undefined),
      audioUrl: enriched.audioUrl,
    };
  });

  return {
    id: generateBlockId(),
    type: 'explain',
    title: (content.title || 'Explanation') as string,
    description: (content.markdown || content.content || '') as string,
    examples: examples.length > 0 ? examples : undefined,
  };
}

export function mapTip(content: Record<string, unknown>): TipBlockContent {
  return {
    id: generateBlockId(),
    type: 'tip',
    title: (content.title || 'Tip') as string,
    content: (content.markdown || content.content || '') as string,
    icon: content.icon as string | undefined,
  };
}

export function mapPatternToGrammar(content: Record<string, unknown>): GrammarBlockContent {
  const examples = ((content.examples || []) as Record<string, unknown>[]).map((ex) => ({
    sentence: (ex.hanzi || '') as string,
    pinyin: (ex.pinyin || '') as string,
    translation: (ex.translation || '') as string,
  }));

  return {
    id: generateBlockId(),
    type: 'grammar',
    title: (content.title || 'Pattern') as string,
    description: (content.template || '') as string,
    examples,
  };
}

export function mapDialogue(content: Record<string, unknown>): DialogueBlockContent {
  const exchanges = (content.exchanges || []) as Record<string, unknown>[];

  const mappedExchanges = exchanges.map((ex) => {
    const text = (ex.text || '') as string;
    let hanzi = text;
    let pinyin = (ex.pinyin || '') as string;
    let translation = (ex.translation || '') as string;

    if (text.includes(',')) {
      const words = text.split(',').map((w) => w.trim()).filter(Boolean);
      hanzi = words.join('');

      const pinyinParts: string[] = [];
      for (const word of words) {
        const isPunctuation = /^[，。！？、；：""''（）!?,.\s]+$/.test(word);
        if (!isPunctuation) {
          const enriched = getVocabEnriched(word);
          if (enriched.pinyin) {
            pinyinParts.push(enriched.pinyin);
          }
        }
      }
      if (pinyinParts.length > 0) {
        pinyin = pinyinParts.join(' ');
      }
    } else {
      const enriched = getVocabEnriched(text);
      pinyin = enriched.pinyin || pinyin;
      translation = enriched.translation || translation;
    }

    return {
      speaker: (ex.speaker || 'A') as string,
      hanzi,
      pinyin,
      translation,
      audioUrl: ex.audioUrl ? resolveAudioUrl(ex.audioUrl as string) : undefined,
    };
  });

  return {
    id: generateBlockId(),
    type: 'dialogue',
    title: (content.scenario || 'Dialogue') as string,
    exchanges: mappedExchanges,
    audioUrl: content.audioUrl ? resolveAudioUrl(content.audioUrl as string) : undefined,
  };
}

export function mapReadingPassageToReading(content: Record<string, unknown>): ReadingBlockContent {
  const paragraphs = (content.paragraphs || []) as Record<string, unknown>[];

  const contentText = paragraphs.map((p) => {
    const hanzi = (p.hanzi || '') as string;
    if (hanzi.includes(',')) {
      return hanzi.split(',').map((s) => s.trim()).join('');
    }
    return hanzi;
  }).join('\n\n');

  const segmentedContent: { hanzi: string; pinyin?: string; translation?: string; audioUrl?: string }[] = [];

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
    const paragraph = paragraphs[pIdx];
    if (paragraph.hanzi) {
      const hanziText = paragraph.hanzi as string;

      if (hanziText.includes(',')) {
        const words = hanziText.split(',').map((w) => w.trim()).filter(Boolean);
        for (const word of words) {
          const isPunctuation = /^[，。！？、；：""''（）!?,.\s]+$/.test(word);
          if (isPunctuation) {
            segmentedContent.push({ hanzi: word });
          } else {
            const enriched = getVocabEnriched(word);
            segmentedContent.push({
              hanzi: word,
              pinyin: enriched.pinyin,
              translation: enriched.translation,
              audioUrl: enriched.audioUrl,
            });
          }
        }
      } else {
        const chars = hanziText.split('');
        const pinyinParts = ((paragraph.pinyin || '') as string).split(/\s+/).filter(Boolean);
        let pinyinIndex = 0;

        for (const char of chars) {
          const isPunctuation = /[，。！？、；：""''（）\s\n!?,.]/.test(char);
          if (isPunctuation) {
            segmentedContent.push({ hanzi: char });
          } else {
            const enriched = getVocabEnriched(char);
            segmentedContent.push({
              hanzi: char,
              pinyin: enriched.pinyin || pinyinParts[pinyinIndex] || undefined,
              translation: enriched.translation,
              audioUrl: enriched.audioUrl,
            });
            pinyinIndex++;
          }
        }
      }
    }

    if (pIdx < paragraphs.length - 1) {
      segmentedContent.push({ hanzi: '\n' });
    }
  }

  // Build sentence audios
  const sentenceAudios: { audioUrl: string; startIndex: number; endIndex: number }[] = [];
  let currentIndex = 0;

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
    const paragraph = paragraphs[pIdx];
    const audioUrl = paragraph.audioUrl ? resolveAudioUrl(paragraph.audioUrl as string) : null;

    let segmentCount = 0;
    if (paragraph.hanzi) {
      const hanziText = paragraph.hanzi as string;
      if (hanziText.includes(',')) {
        segmentCount = hanziText.split(',').map((w) => w.trim()).filter(Boolean).length;
      } else {
        segmentCount = hanziText.split('').length;
      }
    }

    if (audioUrl && segmentCount > 0) {
      sentenceAudios.push({
        audioUrl,
        startIndex: currentIndex,
        endIndex: currentIndex + segmentCount - 1,
      });
    }

    currentIndex += segmentCount;
    if (pIdx < paragraphs.length - 1) {
      currentIndex++;
    }
  }

  return {
    id: generateBlockId(),
    type: 'reading',
    title: (content.instruction || 'Reading') as string,
    content: contentText,
    segmentedContent: segmentedContent.length > 0 ? segmentedContent : undefined,
    audioUrl: paragraphs[0]?.audioUrl ? resolveAudioUrl(paragraphs[0].audioUrl as string) : undefined,
    sentenceAudios: sentenceAudios.length > 0 ? sentenceAudios : undefined,
  };
}

export function mapCelebrationToSummary(content: Record<string, unknown>): SummaryBlockContent {
  return {
    id: generateBlockId(),
    type: 'summary',
    xpEarned: (content.xpEarned || 100) as number,
    repairedWords: (content.repairedWords || []) as { hanzi: string; pinyin: string }[],
  };
}

