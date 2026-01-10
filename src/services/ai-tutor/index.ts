/**
 * AI Tutor Service
 *
 * Exports for AI-generated lesson functionality.
 */

// Types
export type {
  TutorLesson,
  TutorLessonInput,
  TutorExercise,
  ReadingContent,
  ReadingSentence,
  MultipleChoiceExercise,
  DragSentenceExercise,
  SpotErrorExercise,
  BuildSentenceExercise,
  ReadCompExercise,
  GenerationMetadata,
  StarterLessonManifest,
  StarterLessonInfo,
  AITutorLessonSource,
  AITutorLessonMeta,
  CompiledAITutorLesson,
  GenerateLessonRequest,
  GenerateLessonResponse,
  StarterLessonResponse,
  AITutorMetrics,
} from './types';

export { DEFAULT_AI_TUTOR_METRICS, STARTERS_REQUIRED } from './types';

// API
export {
  generateLesson,
  getStarterLesson,
  checkHealth,
  AITutorAPIError,
  withRetry,
} from './api';

// Transformer
export {
  transformTutorLesson,
  extractAllHanzi,
  extractAllWords,
} from './transformer';

// Compiler
export {
  compileAITutorLesson,
  type CompileAITutorLessonOptions,
  type CompilePhase,
  type CompileResult,
} from './compiler';
