/**
 * AITutorContext - Manages AI lesson generation state
 */

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  compileAITutorLesson,
  type CompiledAITutorLesson,
  type AITutorMetrics,
  type CompilePhase,
  DEFAULT_AI_TUTOR_METRICS,
  STARTERS_REQUIRED,
} from '../services/ai-tutor';

export type GenerationStatus = 'idle' | 'generating' | 'ready' | 'error';

export interface GenerationProgress {
  stage: string;
  phase: CompilePhase;
  percent: number;
}

export interface GenerationParams {
  focusWords: string[];
  hskLevel: number;
  userLessonPosition: number;
}

interface AITutorContextValue {
  status: GenerationStatus;
  progress: GenerationProgress | null;
  compiledLesson: CompiledAITutorLesson | null;
  error: string | null;
  focusWords: string[];
  metrics: AITutorMetrics;
  isAIUnlocked: boolean;
  startersRemaining: number;
  startGeneration: (params: GenerationParams) => void;
  cancelGeneration: () => void;
  markLessonCompleted: (accuracy: number, durationMs: number) => void;
  clearError: () => void;
  resetLesson: () => void;
}

const METRICS_STORAGE_KEY = '@hanzimaster/ai_tutor_metrics';

async function loadMetrics(): Promise<AITutorMetrics> {
  try {
    const stored = await AsyncStorage.getItem(METRICS_STORAGE_KEY);
    if (stored) {
      return { ...DEFAULT_AI_TUTOR_METRICS, ...JSON.parse(stored) };
    }
  } catch (err) {
    console.warn('[AITutor] Failed to load metrics:', err);
  }
  return DEFAULT_AI_TUTOR_METRICS;
}

async function saveMetrics(metrics: AITutorMetrics): Promise<void> {
  try {
    await AsyncStorage.setItem(METRICS_STORAGE_KEY, JSON.stringify(metrics));
  } catch (err) {
    console.warn('[AITutor] Failed to save metrics:', err);
  }
}

const PHASE_LABELS: Record<CompilePhase, string> = {
  determining_source: 'Preparing...',
  fetching_lesson: 'Generating lesson...',
  transforming: 'Building exercises...',
  enriching: 'Adding vocabulary...',
  preloading_audio: 'Loading audio...',
  complete: 'Ready!',
  error: 'Error',
};

const AITutorContext = createContext<AITutorContextValue | null>(null);

export function useAITutor() {
  const ctx = useContext(AITutorContext);
  if (!ctx) {
    throw new Error('useAITutor must be used within AITutorProvider');
  }
  return ctx;
}

interface AITutorProviderProps {
  children: React.ReactNode;
}

export function AITutorProvider({ children }: AITutorProviderProps) {
  const [status, setStatus] = useState<GenerationStatus>('idle');
  const [progress, setProgress] = useState<GenerationProgress | null>(null);
  const [compiledLesson, setCompiledLesson] = useState<CompiledAITutorLesson | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [focusWords, setFocusWords] = useState<string[]>([]);
  const [metrics, setMetrics] = useState<AITutorMetrics>(DEFAULT_AI_TUTOR_METRICS);
  const [isMetricsLoaded, setIsMetricsLoaded] = useState(false);
  const abortRef = useRef<boolean>(false);

  const isAIUnlocked = metrics.starterLessonsCompleted >= STARTERS_REQUIRED;
  const startersRemaining = Math.max(0, STARTERS_REQUIRED - metrics.starterLessonsCompleted);

  useEffect(() => {
    loadMetrics().then(loaded => {
      setMetrics(loaded);
      setIsMetricsLoaded(true);
    });
  }, []);

  const startGeneration = useCallback(
    async (params: GenerationParams) => {
      if (!isMetricsLoaded) return;

      abortRef.current = false;
      setStatus('generating');
      setError(null);
      setFocusWords(params.focusWords);
      setCompiledLesson(null);
      setProgress({
        stage: PHASE_LABELS.determining_source,
        phase: 'determining_source',
        percent: 0,
      });

      try {
        const result = await compileAITutorLesson({
          hskLevel: params.hskLevel,
          focusWords: params.focusWords,
          userLessonPosition: params.userLessonPosition,
          metrics,
          onProgress: (phase, percent) => {
            if (abortRef.current) return;
            setProgress({ stage: PHASE_LABELS[phase], phase, percent: percent / 100 });
          },
        });

        if (abortRef.current) return;

        if (result.success && result.lesson) {
          setCompiledLesson(result.lesson);
          setStatus('ready');

          if (result.source === 'starter' && result.lesson.id) {
            const newMetrics: AITutorMetrics = {
              ...metrics,
              starterLessonsSeen: [...new Set([...metrics.starterLessonsSeen, result.lesson.id])],
            };
            setMetrics(newMetrics);
            await saveMetrics(newMetrics);
          }
        } else {
          setError(result.error || 'Failed to generate lesson');
          setStatus('error');
        }
      } catch (err) {
        if (abortRef.current) return;
        setError(err instanceof Error ? err.message : 'Unknown error');
        setStatus('error');
      }
    },
    [metrics, isMetricsLoaded]
  );

  const cancelGeneration = useCallback(() => {
    abortRef.current = true;
    setStatus('idle');
    setProgress(null);
    setFocusWords([]);
    setCompiledLesson(null);
  }, []);

  const markLessonCompleted = useCallback(
    async (accuracy: number, durationMs: number) => {
      if (!compiledLesson) return;

      const wasStarter = compiledLesson.meta.source === 'starter';
      const newMetrics: AITutorMetrics = {
        ...metrics,
        totalLessonsCompleted: metrics.totalLessonsCompleted + 1,
        lastLessonAt: new Date().toISOString(),
        totalTimeSpentMs: metrics.totalTimeSpentMs + durationMs,
        wordsExposedInAI: [...new Set([...metrics.wordsExposedInAI, ...compiledLesson.meta.focusWords])],
        overallAccuracy:
          metrics.totalLessonsCompleted === 0
            ? accuracy
            : (metrics.overallAccuracy * metrics.totalLessonsCompleted + accuracy) / (metrics.totalLessonsCompleted + 1),
      };

      if (wasStarter) {
        newMetrics.starterLessonsCompleted = metrics.starterLessonsCompleted + 1;
        newMetrics.isAIUnlocked = newMetrics.starterLessonsCompleted >= STARTERS_REQUIRED;
      } else {
        newMetrics.aiLessonsCompleted = metrics.aiLessonsCompleted + 1;
      }

      setMetrics(newMetrics);
      await saveMetrics(newMetrics);
      setStatus('idle');
      setProgress(null);
      setCompiledLesson(null);
      setFocusWords([]);
    },
    [compiledLesson, metrics]
  );

  const clearError = useCallback(() => {
    setError(null);
    setStatus('idle');
  }, []);

  const resetLesson = useCallback(() => {
    setStatus('idle');
    setProgress(null);
    setCompiledLesson(null);
    setFocusWords([]);
  }, []);

  const value: AITutorContextValue = {
    status,
    progress,
    compiledLesson,
    error,
    focusWords,
    metrics,
    isAIUnlocked,
    startersRemaining,
    startGeneration,
    cancelGeneration,
    markLessonCompleted,
    clearError,
    resetLesson,
  };

  return <AITutorContext.Provider value={value}>{children}</AITutorContext.Provider>;
}

/** @deprecated Use compiledLesson instead */
export interface GeneratedLesson {
  id: string;
  title: string;
  focusWords: string[];
  createdAt: Date;
}
