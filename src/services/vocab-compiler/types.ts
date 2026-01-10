/**
 * Vocab Compiler Types
 *
 * Types for vocabulary practice session compilation.
 */

import type { PracticeWord } from '../../types/practice';

// ═══════════════════════════════════════════════════════════════════════════
// COMPILE INPUT/OUTPUT
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Input for vocab session compilation
 */
export interface VocabCompileInput {
  /** Words to practice */
  words: PracticeWord[];
  
  /** HSK level for audio URL construction */
  hskLevel: number;
  
  /** Curriculum version for audio URL */
  version?: string;
}

/**
 * Options for vocab compilation
 */
export interface VocabCompileOptions {
  /** Skip audio preloading (for testing) */
  skipAudioPreload?: boolean;
  
  /** Timeout for each audio preload (ms) */
  audioTimeoutMs?: number;
  
  /** Batch size for parallel audio preloads */
  audioBatchSize?: number;
  
  /** Progress callback */
  onProgress?: (loaded: number, total: number) => void;
}

/**
 * Compiled vocab session
 */
export interface CompiledVocabSession {
  /** Words ready for practice */
  words: PracticeWord[];
  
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
 * State returned by useCompiledVocabSession hook
 */
export interface UseCompiledVocabSessionState {
  /** Compiled session ready for practice */
  session: CompiledVocabSession | null;
  
  /** Currently compiling */
  isCompiling: boolean;
  
  /** Error during compilation */
  error: string | null;
  
  /** Progress 0-100 */
  progress: number;
}

