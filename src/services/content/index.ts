/**
 * Content Services
 *
 * Barrel export for all content-related services:
 * - Cache: SQLite storage for offline vocabulary/lessons
 * - Downloader: Fetch and store HSK level content
 * - Resolver: Convert Smart Layer queue items to PracticeWord
 * - BlockMapper: Transform R2 blocks to app format
 */

// Types
export * from './types';

// Cache (SQLite storage)
export {
  storeHskLevel,
  getVocabById,
  getVocabByHanzi,
  getVocabByIds,
  getVocabByHanzis,
  getVocabByLevel,
  getVocabForLesson,
  getLessonsByLevel,
  getLesson,
  getDownloadMeta,
  getDownloadedLevels,
  isLevelDownloaded,
  clearLevel,
  clearAll,
  getCacheStats,
} from './cache';

// Downloader
export {
  initDownloader,
  checkForUpdates,
  downloadHskLevel,
  ensureHskLevelDownloaded,
  syncHskLevel,
  type DownloadProgress,
} from './downloader';

// Resolver
export {
  createWordResolver,
  clearResolverCache,
  preloadLevel,
  type ResolverOptions,
} from './resolver';

// Block Mapper (modular)
export {
  setBlockMapperContext,
  clearBlockMapperContext,
  mapR2BlockToAppBlocks,
  mapR2LessonToAppLesson,
  mapR2LessonsToAppLessons,
  type BlockMapperContext,
} from './block-mapper/index';

// Releases (existing)
export * from './releases';

