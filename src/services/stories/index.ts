/**
 * Stories Service
 * 
 * Exports for offline-first story system with 30-day fair use.
 */

// Types
export type {
  StoryCatalogItem,
  ShowcaseSection,
  ShowcaseResponse,
  StorySentence,
  StoryVocabItem,
  StoryQuestion,
  StoryBundle,
  StoredStory,
  StoryCatalogCache,
  ValidateResponse,
  DownloadResponse,
} from './types';

export { THIRTY_DAYS_MS, CATALOG_CACHE_DURATION_MS } from './types';

// API
export {
  getShowcase,
  getCatalog,
  downloadStory,
  validateStory,
  trackListen,
  trackComplete,
  getAudioUrl,
  getCoverUrl,
  StoriesAPIError,
} from './api';

// Storage
export {
  getCachedCatalog,
  setCachedCatalog,
  downloadAndStoreStory,
  getStoredStory,
  getAllStoredStories,
  isStoryDownloaded,
  validateStoredStory,
  deleteStoredStory,
  deleteAllStoredStories,
  getStorageStats,
  type DownloadProgress,
  type ValidationResult,
} from './storage';

// Transformer
export {
  transformStoryToBlocks,
  extractAudioUrls,
  extractVocabIds,
} from './transformer';
