/**
 * Content Compiler - Public API
 *
 * Compiles lesson content with vocabulary enrichment and audio preloading.
 */

// Main compiler functions
export { compileContent, compileLessonFromCurriculum } from './compiler';

// React hook for lessons
export { useCompiledLesson } from './useCompiledLesson';

// Enrichment utilities (for direct use if needed)
export { buildVocabLookup, enrichWord, enrichWords, enrichBlock, enrichBlocks } from './enricher';

// Audio collection
export { collectAudioUrls, estimateAudioCount } from './audio-collector';

// Types
export type {
  CompileInput,
  CompileOptions,
  CompiledContent,
  CompilePhase,
  EnrichedWord,
  VocabLookupMap,
  UseCompiledLessonState,
} from './types';

