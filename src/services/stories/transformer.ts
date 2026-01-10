/**
 * Story Transformer
 * 
 * Transforms StoryBundle into LessonBlock[] for reuse with LessonRenderer.
 */

import type { StoryBundle, StorySentence, StoryQuestion } from './types';
import type {
  LessonBlock,
  HeroBlockContent,
  ReadingBlockContent,
  DialogueBlockContent,
  QuizBlockContent,
  SummaryBlockContent,
} from '../../types/lesson';

// ============================================================================
// MAIN TRANSFORMER
// ============================================================================

export function transformStoryToBlocks(bundle: StoryBundle): LessonBlock[] {
  const blocks: LessonBlock[] = [];

  // 1. Hero block
  blocks.push(createHeroBlock(bundle));

  // 2. Reading block from sentences
  blocks.push(createReadingBlock(bundle));

  // 3. Practice blocks (already in block format from backend!)
  if (bundle.practiceBlocks && bundle.practiceBlocks.length > 0) {
    blocks.push(...bundle.practiceBlocks);
  }

  // 4. Quiz blocks from comprehension questions
  const quizBlocks = bundle.questions.map(q => createQuizBlock(q, bundle.id));
  blocks.push(...quizBlocks);

  // 5. Summary block
  blocks.push(createSummaryBlock(bundle));

  return blocks;
}

// ============================================================================
// BLOCK CREATORS
// ============================================================================

function createHeroBlock(bundle: StoryBundle): HeroBlockContent {
  return {
    id: `${bundle.id}-hero`,
    type: 'hero',
    title: bundle.title,
    subtitle: bundle.subtitle || `HSK ${bundle.hskLevel} • ${bundle.estimatedMinutes} min`,
    theme: 'calm_evening',
  };
}

function createReadingBlock(bundle: StoryBundle): ReadingBlockContent {
  // Combine sentences into full passage
  const fullChinese = bundle.sentences.map(s => s.chinese).join('');
  
  return {
    id: `${bundle.id}-reading`,
    type: 'reading',
    title: bundle.title,
    content: fullChinese,
    segmentedContent: bundle.sentences.map(s => ({
      hanzi: s.chinese,
      pinyin: s.pinyin,
      translation: s.english,
      audioUrl: s.audioUrl || undefined,
    })),
    pinyinMap: buildPinyinMap(bundle),
  };
}

function createQuizBlock(question: StoryQuestion, storyId: string): QuizBlockContent {
  return {
    id: `${storyId}-q-${question.id}`,
    type: 'quiz',
    question: question.question,
    options: question.options,
    correctAnswer: question.correctAnswer,
    explanation: question.explanation,
    testingSkill: 'reading_comprehension',
  };
}

function createSummaryBlock(bundle: StoryBundle): SummaryBlockContent {
  return {
    id: `${bundle.id}-summary`,
    type: 'summary',
    xpEarned: 20 + bundle.questions.length * 5,
    repairedWords: bundle.vocabulary.slice(0, 5).map(v => ({
      hanzi: v.hanzi,
      pinyin: v.pinyin,
    })),
  };
}

// ============================================================================
// HELPERS
// ============================================================================

/**
 * Build pinyin map for tap-to-hear
 */
function buildPinyinMap(bundle: StoryBundle): Record<string, string> {
  const map: Record<string, string> = {};

  // From vocabulary (more accurate)
  for (const vocab of bundle.vocabulary) {
    map[vocab.hanzi] = vocab.pinyin;
  }

  // From sentences (character-level fallback)
  for (const sentence of bundle.sentences) {
    const chars = sentence.chinese.split('');
    const pinyinParts = sentence.pinyin.split(/\s+/);
    
    chars.forEach((char, i) => {
      if (pinyinParts[i] && !map[char] && isHanzi(char)) {
        map[char] = pinyinParts[i];
      }
    });
  }

  return map;
}

function isHanzi(char: string): boolean {
  const code = char.charCodeAt(0);
  return code >= 0x4e00 && code <= 0x9fff;
}

// ============================================================================
// AUDIO URL EXTRACTION
// ============================================================================

/**
 * Extract all audio URLs from a story bundle for preloading
 */
export function extractAudioUrls(bundle: StoryBundle): string[] {
  const urls: string[] = [];

  // Sentence audio
  for (const sentence of bundle.sentences) {
    if (sentence.audioUrl) {
      urls.push(sentence.audioUrl);
    }
  }

  // Practice block audio (if any)
  for (const block of bundle.practiceBlocks || []) {
    if (block.audioUrl) {
      urls.push(block.audioUrl);
    }
    // Handle nested audio in blocks
    if (block.segmentedContent) {
      for (const seg of block.segmentedContent) {
        if (seg.audioUrl) urls.push(seg.audioUrl);
      }
    }
  }

  return urls;
}

/**
 * Get vocabulary IDs for Smart Layer tracking
 */
export function extractVocabIds(bundle: StoryBundle): string[] {
  return bundle.vocabulary.map(v => v.vocabId);
}
