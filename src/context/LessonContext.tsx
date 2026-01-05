/**
 * LessonContext
 *
 * Provides curriculum data and lesson fetching throughout the app.
 */

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { fetchCurriculum } from '../services/content/releases';
import type { R2Curriculum, R2Lesson, R2Unit } from '../services/content/types';
import type { LessonData, LessonBlock } from '../types/lesson';

interface LessonContextValue {
  // Curriculum state
  curriculum: R2Curriculum | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  loadCurriculum: (hskLevel: number) => Promise<void>;
  getLessonById: (lessonId: string) => LessonData | null;
  getUnitLessons: (unitId: string) => R2Lesson[];

  // Current lesson
  currentLesson: LessonData | null;
  setCurrentLesson: (lesson: LessonData | null) => void;
}

const LessonContext = createContext<LessonContextValue | null>(null);

export function useLessonContext() {
  const context = useContext(LessonContext);
  if (!context) {
    throw new Error('useLessonContext must be used within a LessonProvider');
  }
  return context;
}

interface LessonProviderProps {
  children: ReactNode;
}

export function LessonProvider({ children }: LessonProviderProps) {
  const [curriculum, setCurriculum] = useState<R2Curriculum | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentLesson, setCurrentLesson] = useState<LessonData | null>(null);

  const loadCurriculum = useCallback(async (hskLevel: number) => {
    // Skip if already loaded for this level
    if (curriculum?.hskLevel === hskLevel) {
      console.log('[LessonContext] Curriculum already loaded for HSK', hskLevel);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      console.log('[LessonContext] Loading curriculum for HSK', hskLevel);
      const data = await fetchCurriculum(hskLevel);
      setCurriculum(data);
      console.log('[LessonContext] Curriculum loaded successfully');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load curriculum';
      console.error('[LessonContext] Error loading curriculum:', message);
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [curriculum?.hskLevel]);

  /**
   * Map R2 block format to app LessonBlock format
   */
  const mapBlock = useCallback((r2Block: { type: string; content: Record<string, unknown> }, index: number): LessonBlock => {
    const { type, content } = r2Block;
    const id = `block-${index}`;

    // Map R2 block types to app block types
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
            audioUrl: content.audioUrl as string | undefined,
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
          title: 'Tip',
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
                audioUrl: example.audioUrl as string | undefined,
              };
            }),
          },
        };

      case 'exercise_multiple_choice':
        return {
          id,
          type: 'quiz',
          question: content.question as string,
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
        };

      case 'exercise_drag_sentence':
        return {
          id,
          type: 'drag_sentence',
          english: (content.instruction as string) || '',
          segments: (content.wordPool as string[]) || [],
          correctOrder: (content.correctOrder as string[]) || [],
        };

      case 'exercise_spot_error':
        return {
          id,
          type: 'intruder',
          segments: ((content.words as string[]) || []).map((word, idx) => ({
            text: word,
            isIntruder: idx === (content.incorrectWordIndex as number),
          })),
        };

      case 'exercise_build_sentence':
        return {
          id,
          type: 'build_sentence',
          sentenceParts: (content.sentence as string)?.split('___') || ['', ''],
          options: [
            content.correctAnswer as string,
            ...((content.distractors as string[]) || []),
          ],
          correctAnswer: content.correctAnswer as string,
          english: (content.instruction as string) || '',
        };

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
              audioUrl: exchange.audioUrl as string | undefined,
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
              audioUrl: para.audioUrl as string | undefined,
            };
          }),
        };

      case 'reading_comprehension':
        // This generates multiple quiz blocks - for now return first question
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

      case 'speaking_practice':
        return {
          id,
          type: 'speaking',
          targetSentence: content.target_text as string,
          pinyin: content.target_pinyin as string,
          translation: content.target_english as string,
          audioUrl: content.reference_audio_url as string | undefined,
        };

      case 'speech_practice_v2':
        return {
          id,
          type: 'speech_practice_v2',
          instruction: content.instruction as string,
          text: content.text as string,
          pinyin: content.pinyin as string,
          meaning: content.meaning as string,
          audioUrl: content.audioUrl as string | undefined,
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
        console.warn('[LessonContext] Unknown block type:', type);
        return {
          id,
          type: 'tip',
          title: 'Content',
          content: JSON.stringify(content, null, 2),
        };
    }
  }, []);

  /**
   * Get a lesson by ID and convert to app format
   */
  const getLessonById = useCallback((lessonId: string): LessonData | null => {
    if (!curriculum) return null;

    // Search in units
    for (const unit of curriculum.units) {
      const lesson = unit.lessons.find(l => l.id === lessonId);
      if (lesson) {
        return {
          id: lesson.id,
          title: lesson.title,
          subtitle: lesson.subtitle,
          blocks: lesson.blocks.map((block, index) => mapBlock(block, index)),
        };
      }
    }

    // Search in ungrouped lessons
    const ungrouped = curriculum.ungroupedLessons.find(l => l.id === lessonId);
    if (ungrouped) {
      return {
        id: ungrouped.id,
        title: ungrouped.title,
        subtitle: ungrouped.subtitle,
        blocks: ungrouped.blocks.map((block, index) => mapBlock(block, index)),
      };
    }

    return null;
  }, [curriculum, mapBlock]);

  /**
   * Get all lessons in a unit
   */
  const getUnitLessons = useCallback((unitId: string): R2Lesson[] => {
    if (!curriculum) return [];

    const unit = curriculum.units.find(u => u.id === unitId);
    return unit?.lessons || [];
  }, [curriculum]);

  const value: LessonContextValue = {
    curriculum,
    isLoading,
    error,
    loadCurriculum,
    getLessonById,
    getUnitLessons,
    currentLesson,
    setCurrentLesson,
  };

  return (
    <LessonContext.Provider value={value}>
      {children}
    </LessonContext.Provider>
  );
}
