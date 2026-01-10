/**
 * useCompiledLesson Hook
 *
 * React hook that compiles a lesson with vocabulary enrichment and audio preloading.
 * Shows loading state while compiling, then returns fully ready lesson.
 */

import { useState, useEffect, useCallback } from 'react';
import { useLessonContext } from '../../context/LessonContext';
import { compileLessonFromCurriculum } from './compiler';
import { getAudioBaseUrl } from '../content/releases';
import type { CompiledContent, CompilePhase, UseCompiledLessonState } from './types';

interface UseCompiledLessonOptions {
  /** HSK level for audio URL construction */
  hskLevel?: number;
  /** Skip audio preloading (for testing) */
  skipAudioPreload?: boolean;
}

/**
 * Hook to compile a lesson with full enrichment and audio preloading
 */
export function useCompiledLesson(
  lessonId: string | null,
  options?: UseCompiledLessonOptions
): UseCompiledLessonState {
  const { hskLevel = 1, skipAudioPreload = false } = options || {};
  
  const { curriculum, isLoading: isCurriculumLoading, loadCurriculum } = useLessonContext();
  
  const [lesson, setLesson] = useState<CompiledContent | null>(null);
  const [isCompiling, setIsCompiling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<CompilePhase | null>(null);
  const [progress, setProgress] = useState(0);

  // Ensure curriculum is loaded
  useEffect(() => {
    if (!curriculum || curriculum.hskLevel !== hskLevel) {
      loadCurriculum(hskLevel);
    }
  }, [curriculum, hskLevel, loadCurriculum]);

  // Compile lesson when curriculum is ready and lessonId changes
  useEffect(() => {
    if (!lessonId || !curriculum || isCurriculumLoading) {
      return;
    }

    let cancelled = false;

    const compile = async () => {
      setIsCompiling(true);
      setError(null);
      setPhase('enriching');
      setProgress(0);

      try {
        // Get audio base URL for this release
        const audioBaseUrl = getAudioBaseUrl(hskLevel, curriculum.version);

        const compiled = await compileLessonFromCurriculum(
          lessonId,
          curriculum,
          audioBaseUrl,
          {
            skipAudioPreload,
            onProgress: (p, prog) => {
              if (!cancelled) {
                setPhase(p);
                setProgress(prog);
              }
            },
          }
        );

        if (cancelled) return;

        if (compiled) {
          setLesson(compiled);
          setPhase('complete');
          setProgress(100);
          
          if (__DEV__) {
            console.log('[useCompiledLesson] Lesson ready:', {
              id: compiled.id,
              title: compiled.title,
              blocks: compiled.blocks.length,
              audioPreloaded: compiled.audioStats.preloaded,
              compileTimeMs: compiled.compileTimeMs,
            });
          }
        } else {
          setError(`Lesson not found: ${lessonId}`);
        }
      } catch (err) {
        if (cancelled) return;
        
        const message = err instanceof Error ? err.message : 'Failed to compile lesson';
        console.error('[useCompiledLesson] Compile error:', err);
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
  }, [lessonId, curriculum, isCurriculumLoading, hskLevel, skipAudioPreload]);

  // Reset when lessonId changes
  useEffect(() => {
    setLesson(null);
    setError(null);
    setPhase(null);
    setProgress(0);
  }, [lessonId]);

  return {
    lesson,
    isCompiling: isCompiling || isCurriculumLoading,
    error,
    phase,
    progress,
  };
}

