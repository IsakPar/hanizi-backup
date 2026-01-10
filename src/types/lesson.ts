/**
 * Lesson Block Types
 *
 * All 19 block types for grammar lessons.
 * Copied from hanzimaster-app-v2 for consistency.
 */

export type BlockType =
  | 'hero'
  | 'vocabulary'
  | 'grammar'
  | 'pattern'
  | 'listening'
  | 'speaking'
  | 'speech_practice_v2'
  | 'reading'
  | 'match'
  | 'fill_blank'
  | 'translation'
  | 'summary'
  | 'scramble'
  | 'intruder'
  | 'quiz'
  | 'dialogue'
  | 'drag_sentence'
  | 'build_sentence'
  | 'explain'
  | 'tip';

export interface BaseBlock {
  id: string;
  type: BlockType;
}

// Testing skill - what knowledge is being assessed by a block
export type TestingSkill =
  | 'vocab'
  | 'grammar'
  | 'reading_comprehension'
  | 'listening_comprehension'
  | 'translation';

// ═══════════════════════════════════════════════════════════════════
// EDUCATIONAL BLOCKS (Non-Testable)
// ═══════════════════════════════════════════════════════════════════

// 1. Hero - Lesson intro screen
export interface HeroBlockContent extends BaseBlock {
  type: 'hero';
  title: string;
  subtitle: string;
  imageUrl?: string;
  theme?: 'dark_mystery' | 'bright_morning' | 'calm_evening';
}

// 2. Vocabulary - Single or multiple vocab items
export interface VocabularyItem {
  hanzi: string;
  pinyin: string;
  meaning: string;
  audioUrl?: string;
  highlight?: 'weak' | 'new' | 'mastered';
}

export interface VocabularyBlockContent extends BaseBlock {
  type: 'vocabulary';
  items: VocabularyItem[];
}

// 3. Grammar - Grammar rule explanation
export interface GrammarBlockContent extends BaseBlock {
  type: 'grammar';
  title: string;
  description: string;
  examples: {
    sentence: string;
    pinyin: string;
    translation: string;
  }[];
}

// 4. Pattern - Grammar pattern with template
export interface PatternBlockContent extends BaseBlock {
  type: 'pattern';
  content: {
    title: string;
    template: string;
    examples: {
      hanzi: string;
      pinyin: string;
      translation: string;
      audioUrl?: string;
    }[];
  };
}

// 5. Explain - Educational content with markdown
export interface ExplainBlockContent extends BaseBlock {
  type: 'explain';
  title: string;
  description: string;
  examples?: {
    hanzi: string;
    pinyin?: string;
    translation?: string;
    audioUrl?: string;
  }[];
}

// 6. Tip - Tips and hints
export interface TipBlockContent extends BaseBlock {
  type: 'tip';
  title: string;
  content: string;
  icon?: string;
}

// 7. Dialogue - Multi-speaker conversation
export interface DialogueExchange {
  speaker: string;
  hanzi: string;
  pinyin?: string;
  translation?: string;
  audioUrl?: string;
}

export interface DialogueBlockContent extends BaseBlock {
  type: 'dialogue';
  title: string;
  exchanges: DialogueExchange[];
  audioUrl?: string;
}

// 8. Reading - Passage with optional per-sentence audio
export interface ReadingBlockContent extends BaseBlock {
  type: 'reading';
  title: string;
  content: string;
  segmentedContent?: {
    hanzi: string;
    pinyin?: string;
    translation?: string;
    audioUrl?: string;
  }[];
  pinyinMap?: Record<string, string>;
  weakWords?: string[];
  audioUrl?: string;
  sentenceAudios?: {
    audioUrl: string;
    startIndex: number;
    endIndex: number;
  }[];
}

// 9. Summary - End-of-lesson summary
export interface SummaryBlockContent extends BaseBlock {
  type: 'summary';
  xpEarned: number;
  repairedWords: { hanzi: string; pinyin: string }[];
}

// 10. Speaking - Basic speaking practice
export interface SpeakingBlockContent extends BaseBlock {
  type: 'speaking';
  targetSentence: string;
  pinyin: string;
  translation: string;
  audioUrl?: string;
  referenceText?: string;
  referencePinyin?: string;
  referenceMeaning?: string;
}

// 11. Speech Practice V2 - Advanced with tone scoring
export interface SpeechSegment {
  word: string;
  pinyin: string;
  writtenTone: 0 | 1 | 2 | 3 | 4;
  actualTone: 0 | 1 | 2 | 3 | 4;
  startMs: number;
  endMs: number;
}

export interface SpeechPracticeV2BlockContent extends BaseBlock {
  type: 'speech_practice_v2';
  instruction: string;
  text: string;
  pinyin: string;
  meaning: string;
  audioUrl?: string;
  audioDurationMs?: number;
  segments: SpeechSegment[];
  hint?: string;
  isMandatory?: boolean;
}

// 12. Listening - Audio comprehension (enhanced with multiple variants)
export interface ListeningBlockContent extends BaseBlock {
  type: 'listening';
  audioUrl: string;
  
  // The actual transcript
  transcript?: string;
  transcriptPinyin?: string;
  transcriptEnglish?: string;
  
  // Variant determines UI
  mode: 'select_meaning' | 'select_hanzi' | 'player_only' | 'drag_drop' | 'fill_gap' | 'comprehension';
  
  // For MCQ variants (select_meaning, select_hanzi)
  options?: string[];
  correctOption?: string;
  
  // For drag_drop variant - arrange words heard
  segments?: string[];
  distractorSegments?: string[];
  correctOrder?: string[];
  
  // For fill_gap variant - fill missing word
  sentenceWithGap?: string;
  gapOptions?: string[];
  correctGapAnswer?: string;
  
  // For comprehension variant - answer questions about dialogue
  question?: string;
  questionOptions?: { text: string; isCorrect: boolean }[];
  
  // Playback settings
  maxPlays?: number;
  showTranscriptAfter?: boolean;
  
  testingSkill?: TestingSkill;
}

// ═══════════════════════════════════════════════════════════════════
// EXERCISE BLOCKS (Testable)
// ═══════════════════════════════════════════════════════════════════

// 13. Quiz - Multiple choice
export interface QuizBlockContent extends BaseBlock {
  type: 'quiz';
  question: string;
  questionPinyin?: string;
  options: string[];
  correctAnswer: string;
  explanation?: string;
  audioUrl?: string;
  testingSkill?: TestingSkill;
}

// 14. Fill Blank - Fill in the blank
export interface FillBlankBlockContent extends BaseBlock {
  type: 'fill_blank';
  sentenceParts: string[];
  correctOption: string;
  options: string[];
  audioUrl?: string;
  testingSkill?: TestingSkill;
}

// 15. Translation - Translate sentence
export interface TranslationBlockContent extends BaseBlock {
  type: 'translation';
  sourceSentence: string;
  audioUrl?: string;
  correctTarget: string;
  correctAnswer?: string;
  options: string[];
  testingSkill?: TestingSkill;
}

// 16. Match - Match pairs
export interface MatchPair {
  left: string;
  right: string;
  id: string;
}

export interface MatchBlockContent extends BaseBlock {
  type: 'match';
  pairs: MatchPair[];
  testingSkill?: TestingSkill;
}

// 17. Scramble - Reorder words
export interface ScrambleWord {
  hanzi: string;
  pinyin?: string;
}

export interface ScrambleBlockContent extends BaseBlock {
  type: 'scramble';
  english: string;
  segments: string[];
  segmentsEnriched?: ScrambleWord[];
  correctOrder: string[];
  audioUrl?: string;
}

// 18. Intruder - Find the wrong word
export interface IntruderSegment {
  hanzi: string;
  pinyin?: string;
  isIntruder: boolean;
}

export interface IntruderBlockContent extends BaseBlock {
  type: 'intruder';
  sentence?: string;
  intruderIndex?: number;
  segments: { text: string; isIntruder: boolean }[];
  segmentsEnriched?: IntruderSegment[];
  audioUrl?: string;
}

// 19. Drag Sentence - Drag words to build sentence
export interface DragSentenceBlockContent extends BaseBlock {
  type: 'drag_sentence';
  english: string;
  segments: string[];
  segmentsEnriched?: { hanzi: string; pinyin?: string }[];
  correctOrder: string[];
  audioUrl?: string;
}

// 20. Build Sentence - Choose word for blank
export interface BuildSentenceBlockContent extends BaseBlock {
  type: 'build_sentence';
  sentenceParts: string[];
  sentencePartsEnriched?: { hanzi: string; pinyin?: string }[];
  options: string[];
  optionsEnriched?: { hanzi: string; pinyin?: string }[];
  correctAnswer: string;
  english: string;
  audioUrl?: string;
}

// ═══════════════════════════════════════════════════════════════════
// UNION TYPES
// ═══════════════════════════════════════════════════════════════════

export type LessonBlock =
  | HeroBlockContent
  | VocabularyBlockContent
  | GrammarBlockContent
  | PatternBlockContent
  | ListeningBlockContent
  | SpeakingBlockContent
  | SpeechPracticeV2BlockContent
  | ReadingBlockContent
  | MatchBlockContent
  | FillBlankBlockContent
  | TranslationBlockContent
  | SummaryBlockContent
  | ScrambleBlockContent
  | IntruderBlockContent
  | QuizBlockContent
  | DialogueBlockContent
  | DragSentenceBlockContent
  | BuildSentenceBlockContent
  | ExplainBlockContent
  | TipBlockContent;

export interface LessonData {
  id: string;
  title: string;
  subtitle?: string;
  blocks: LessonBlock[];
}

// Block result for tracking
export interface BlockResult {
  correct: boolean;
  durationMs: number;
  attempts?: number;
  targetVocabId?: string;
  targetGrammarId?: string;
}
