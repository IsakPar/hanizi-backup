/**
 * PracticeScreen - Entry point for vocabulary practice
 *
 * Routes to PracticeSession with the selected mode and type.
 */

import React from 'react';
import { PracticeSession } from '../components/vocabulary/PracticeSession';
import type { QueueMode } from '../hooks/usePracticeQueue';

export type PracticeType = 'flashcards' | 'quiz' | 'typing';

interface PracticeScreenProps {
  // Route params (would come from navigation in real app)
  mode?: string;
  queueMode?: QueueMode;
  type?: PracticeType;
  hskLevel?: number;
  lessonNumber?: number;
  currentLessonIndex?: number;
  onClose?: () => void;
}

export default function PracticeScreen({
  mode = 'learn',
  queueMode = 'learn',
  type = 'flashcards',
  hskLevel = 1,
  lessonNumber,
  currentLessonIndex = 0,
  onClose,
}: PracticeScreenProps) {
  const handleClose = () => {
    if (onClose) {
      onClose();
    } else {
      // In real app, would call navigation.goBack()
      console.log('[PracticeScreen] Close pressed');
    }
  };

  return (
    <PracticeSession
      mode={mode}
      queueMode={queueMode}
      practiceType={type}
      hskLevel={hskLevel}
      lessonNumber={lessonNumber}
      currentLessonIndex={currentLessonIndex}
      onClose={handleClose}
    />
  );
}
