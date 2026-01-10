/**
 * useCompiledVocabSession Hook
 *
 * React hook that compiles a vocab practice session with audio preloading.
 */

import { useState, useEffect, useCallback } from 'react';
import { compileVocabSession } from './compiler';
import type {
  VocabCompileInput,
  CompiledVocabSession,
  UseCompiledVocabSessionState,
} from './types';
import type { PracticeWord } from '../../types/practice';

interface UseCompiledVocabSessionOptions {
  /** HSK level for audio URL construction */
  hskLevel: number;
  
  /** Curriculum version */
  version?: string;
  
  /** Skip audio preloading (for testing) */
  skipAudioPreload?: boolean;
}

/**
 * Hook to compile a vocab practice session with audio preloading
 */
export function useCompiledVocabSession(
  words: PracticeWord[] | null,
  options: UseCompiledVocabSessionOptions
): UseCompiledVocabSessionState {
  const { hskLevel, version = '0.6.2', skipAudioPreload = false } = options;
  
  const [session, setSession] = useState<CompiledVocabSession | null>(null);
  const [isCompiling, setIsCompiling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  // Compile when words change
  useEffect(() => {
    if (!words || words.length === 0) {
      setSession(null);
      return;
    }

    let cancelled = false;

    const compile = async () => {
      setIsCompiling(true);
      setError(null);
      setProgress(0);

      try {
        const compiled = await compileVocabSession(
          {
            words,
            hskLevel,
            version,
          },
          {
            skipAudioPreload,
            onProgress: (loaded, total) => {
              if (!cancelled) {
                setProgress(Math.floor((loaded / total) * 100));
              }
            },
          }
        );

        if (cancelled) return;

        setSession(compiled);
        setProgress(100);

        if (__DEV__) {
          console.log('[useCompiledVocabSession] Session ready:', {
            words: compiled.words.length,
            audioPreloaded: compiled.audioStats.preloaded,
            compileTimeMs: compiled.compileTimeMs,
          });
        }
      } catch (err) {
        if (cancelled) return;
        
        const message = err instanceof Error ? err.message : 'Failed to compile vocab session';
        console.error('[useCompiledVocabSession] Compile error:', err);
        setError(message);
      } finally {
        if (!cancelled) {
          setIsCompiling(false);
        }
      }
    };

    compile();

    return () => {
      cancelled = true;
    };
  }, [words, hskLevel, version, skipAudioPreload]);

  return {
    session,
    isCompiling,
    error,
    progress,
  };
}

