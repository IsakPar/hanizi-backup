/**
 * Content Compiler Types
 *
 * Types for compiled lesson content with enriched vocabulary data.
 */

import type { LessonBlock } from '../../types/lesson';
import type { R2Block, R2Vocab } from '../content/types';

// ═══════════════════════════════════════════════════════════════════════════
// ENRICHED WORD TYPES
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Enriched word with full vocabulary data
 */
export interface EnrichedWord {
  hanzi: string;
  pinyin?: string;
  english?: string;
  audioUrl?: string;
}

/**
 * Vocabulary lookup map for O(1) access
 */
export type VocabLookupMap = Map<string, R2Vocab>;

// ═══════════════════════════════════════════════════════════════════════════
// COMPILE INPUT/OUTPUT
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Input for content compilation
 */
export interface CompileInput {
  /** Raw blocks from R2 or AI */
  blocks: R2Block[];
  
  /** Vocabulary for enrichment lookup */
  vocabulary: R2Vocab[];
  
  /** Base URL for audio files (optional, for resolving relative paths) */
  audioBaseUrl?: string;
  
  /** Lesson metadata */
  lessonId?: string;
  lessonTitle?: string;
  lessonSubtitle?: string;
}

/**
 * Options for compilation
 */
export interface CompileOptions {
  /** Skip audio preloading (for testing) */
  skipAudioPreload?: boolean;
  
  /** Timeout for each audio preload (ms) */
  audioTimeoutMs?: number;
  
  /** Batch size for parallel audio preloads */
  audioBatchSize?: number;
  
  /** Progress callback */
  onProgress?: (phase: CompilePhase, progress: number) => void;
}

/**
 * Compilation phases for progress tracking
 */
export type CompilePhase = 'enriching' | 'collecting_audio' | 'preloading_audio' | 'complete';

/**
 * Result of content compilation
 */
export interface CompiledContent {
  /** Lesson ID */
  id: string;
  
  /** Lesson title */
  title: string;
  
  /** Lesson subtitle */
  subtitle?: string;
  
  /** Enriched blocks ready for rendering */
  blocks: LessonBlock[];
  
  /** Audio preload stats */
  audioStats: {
    totalUrls: number;
    preloaded: number;
    failed: number;
    failedUrls: string[];
  };
  
  /** Compile timing */
  compileTimeMs: number;
}

// ═══════════════════════════════════════════════════════════════════════════
// HOOK TYPES
// ═══════════════════════════════════════════════════════════════════════════

/**
 * State returned by useCompiledLesson hook
 */
export interface UseCompiledLessonState {
  /** Compiled lesson ready for rendering */
  lesson: CompiledContent | null;
  
  /** Currently compiling */
  isCompiling: boolean;
  
  /** Error during compilation */
  error: string | null;
  
  /** Current phase */
  phase: CompilePhase | null;
  
  /** Progress 0-100 */
  progress: number;
}

