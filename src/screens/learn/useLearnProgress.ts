/**
 * useLearnProgress - Progress calculation hook for Learn screen
 */

import { useMemo } from 'react';
import { useMetrics } from '../../context/MetricsContext';
import type { R2Unit, R2Lesson, R2Curriculum } from '../../services/content/types';

const MASTERY_THRESHOLD = 70;

export type LessonStatus = 'completed' | 'active' | 'locked';

export interface ProcessedLesson extends R2Lesson {
  progress: number;
  status: LessonStatus;
}

export interface ProcessedUnit extends Omit<R2Unit, 'lessons'> {
  progress: number;
  isLocked: boolean;
  lessons: ProcessedLesson[];
}

export interface LevelVocabStats {
  mastered: number;
  inProgress: number;
  total: number;
}

export interface NextLessonInfo {
  lesson: ProcessedLesson;
  unitTitle: string;
}

export function useLearnProgress(curriculum: R2Curriculum | null) {
  const { getStrength, insights } = useMetrics();

  // Calculate lesson progress (% of target vocab mastered)
  const getLessonProgress = (lesson: R2Lesson): number => {
    if (!lesson.targetVocabulary?.length) return 0;

    const masteredCount = lesson.targetVocabulary.filter(hanzi => {
      const strength = getStrength(hanzi);
      return strength >= MASTERY_THRESHOLD;
    }).length;

    return Math.round((masteredCount / lesson.targetVocabulary.length) * 100);
  };

  // Calculate unit progress (average of lesson progress)
  const getUnitProgress = (unit: R2Unit): number => {
    if (!unit.lessons?.length) return 0;

    const total = unit.lessons.reduce((sum, lesson) => sum + getLessonProgress(lesson), 0);
    return Math.round(total / unit.lessons.length);
  };

  // Determine lesson status based on progress and sequence
  const getLessonStatus = (
    lesson: R2Lesson,
    lessonIndex: number,
    allLessons: R2Lesson[]
  ): LessonStatus => {
    const progress = getLessonProgress(lesson);

    if (progress >= 100) return 'completed';
    if (lessonIndex === 0) return 'active';

    const prevLesson = allLessons[lessonIndex - 1];
    const prevProgress = getLessonProgress(prevLesson);

    if (prevProgress >= 100) return 'active';
    return 'locked';
  };

  // Build processed units with progress
  const processedUnits = useMemo((): ProcessedUnit[] => {
    if (!curriculum?.units) return [];

    let previousUnitComplete = true;

    return curriculum.units.map((unit, unitIndex) => {
      const progress = getUnitProgress(unit);
      const isLocked = unitIndex > 0 && !previousUnitComplete;

      previousUnitComplete = progress >= 100;

      const processedLessons: ProcessedLesson[] = unit.lessons.map((lesson, lessonIndex) => ({
        ...lesson,
        progress: getLessonProgress(lesson),
        status: isLocked ? 'locked' : getLessonStatus(lesson, lessonIndex, unit.lessons),
      }));

      return {
        ...unit,
        progress,
        isLocked,
        lessons: processedLessons,
      };
    });
  }, [curriculum, getStrength]);

  // Calculate overall course progress
  const overallProgress = useMemo(() => {
    if (!curriculum?.vocabulary?.length) return 0;

    const masteredCount = curriculum.vocabulary.filter(v => {
      const strength = getStrength(v.hanzi);
      return strength >= MASTERY_THRESHOLD;
    }).length;

    return Math.round((masteredCount / curriculum.vocabulary.length) * 100);
  }, [curriculum, getStrength]);

  // Count completed/total lessons
  const lessonCounts = useMemo(() => {
    if (!processedUnits.length) return { completed: 0, total: 0 };

    const completed = processedUnits.reduce((count, unit) => {
      return count + unit.lessons.filter(l => l.status === 'completed').length;
    }, 0);

    const total = processedUnits.reduce((count, unit) => count + unit.lessons.length, 0);

    return { completed, total };
  }, [processedUnits]);

  // Level-specific vocabulary metrics
  const levelVocabStats = useMemo((): LevelVocabStats => {
    if (!curriculum?.vocabulary?.length) {
      return { mastered: 0, inProgress: 0, total: 0 };
    }

    let mastered = 0;
    let inProgress = 0;

    for (const vocab of curriculum.vocabulary) {
      const strength = getStrength(vocab.hanzi);
      if (strength >= MASTERY_THRESHOLD) {
        mastered++;
      } else if (strength > 0) {
        inProgress++;
      }
    }

    return { mastered, inProgress, total: curriculum.vocabulary.length };
  }, [curriculum, getStrength]);

  // Find the next lesson to work on
  const nextLesson = useMemo((): NextLessonInfo | null => {
    for (const unit of processedUnits) {
      for (const lesson of unit.lessons) {
        if (lesson.status === 'active') {
          return { lesson, unitTitle: unit.title };
        }
      }
    }
    return null;
  }, [processedUnits]);

  return {
    processedUnits,
    overallProgress,
    lessonCounts,
    levelVocabStats,
    nextLesson,
    recentAccuracy: insights.recentAccuracy,
  };
}
