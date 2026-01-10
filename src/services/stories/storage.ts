/**
 * Stories Storage
 * 
 * Handles offline storage of downloaded stories with 30-day fair use validation.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import { validateStory, downloadStory, getAudioUrl } from './api';
import type {
  StoredStory,
  StoryBundle,
  StoryCatalogCache,
  ShowcaseSection,
  THIRTY_DAYS_MS,
  CATALOG_CACHE_DURATION_MS,
} from './types';

// ============================================================================
// STORAGE KEYS
// ============================================================================

const STORIES_DIR = `${FileSystem.documentDirectory}stories/`;
const CATALOG_CACHE_KEY = '@hanzimaster/stories_catalog';
const DOWNLOADED_INDEX_KEY = '@hanzimaster/downloaded_stories';

// ============================================================================
// INITIALIZATION
// ============================================================================

let isInitialized = false;

async function ensureStorageReady(): Promise<void> {
  if (isInitialized) return;

  const dirInfo = await FileSystem.getInfoAsync(STORIES_DIR);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(STORIES_DIR, { intermediates: true });
  }

  isInitialized = true;
}

// ============================================================================
// CATALOG CACHE
// ============================================================================

export async function getCachedCatalog(hskLevel: number | null): Promise<ShowcaseSection[] | null> {
  try {
    const cached = await AsyncStorage.getItem(CATALOG_CACHE_KEY);
    if (!cached) return null;

    const data: StoryCatalogCache = JSON.parse(cached);
    
    // Check if cache is still fresh (1 hour)
    if (Date.now() - data.cachedAt > 60 * 60 * 1000) {
      return null;
    }

    // Check HSK level match
    if (data.hskLevel !== hskLevel) {
      return null;
    }

    return data.sections;
  } catch {
    return null;
  }
}

export async function setCachedCatalog(sections: ShowcaseSection[], hskLevel: number | null): Promise<void> {
  const cache: StoryCatalogCache = {
    sections,
    cachedAt: Date.now(),
    hskLevel,
  };
  await AsyncStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(cache));
}

// ============================================================================
// DOWNLOADED STORIES INDEX
// ============================================================================

async function getDownloadedIndex(): Promise<Record<string, StoredStory>> {
  try {
    const data = await AsyncStorage.getItem(DOWNLOADED_INDEX_KEY);
    return data ? JSON.parse(data) : {};
  } catch {
    return {};
  }
}

async function setDownloadedIndex(index: Record<string, StoredStory>): Promise<void> {
  await AsyncStorage.setItem(DOWNLOADED_INDEX_KEY, JSON.stringify(index));
}

// ============================================================================
// STORY DOWNLOAD
// ============================================================================

export interface DownloadProgress {
  phase: 'downloading' | 'saving_audio' | 'complete';
  percent: number;
  currentFile?: string;
}

export async function downloadAndStoreStory(
  storyId: string,
  onProgress?: (progress: DownloadProgress) => void
): Promise<StoredStory> {
  await ensureStorageReady();

  // 1. Download bundle
  onProgress?.({ phase: 'downloading', percent: 10 });
  const bundle = await downloadStory(storyId);

  // 2. Create story directory
  const storyDir = `${STORIES_DIR}${storyId}/`;
  await FileSystem.makeDirectoryAsync(storyDir, { intermediates: true });

  // 3. Download audio files
  const audioFiles: string[] = [];
  const sentences = bundle.sentences.filter(s => s.audioUrl);
  let downloaded = 0;

  for (const sentence of sentences) {
    if (!sentence.audioUrl) continue;

    const localPath = `${storyDir}${sentence.id}.mp3`;
    
    try {
      onProgress?.({
        phase: 'saving_audio',
        percent: 10 + (downloaded / sentences.length) * 80,
        currentFile: sentence.id,
      });

      await FileSystem.downloadAsync(sentence.audioUrl, localPath);
      audioFiles.push(localPath);
      
      // Update sentence to use local path
      sentence.audioUrl = localPath;
    } catch (err) {
      // Continue on audio download failure
      if (__DEV__) {
        console.warn(`[Stories] Failed to download audio for ${sentence.id}:`, err);
      }
    }

    downloaded++;
  }

  // 4. Save bundle JSON
  const bundlePath = `${storyDir}bundle.json`;
  await FileSystem.writeAsStringAsync(bundlePath, JSON.stringify(bundle));

  // 5. Create stored story record
  const now = Date.now();
  const storedStory: StoredStory = {
    id: storyId,
    bundle,
    downloadedAt: now,
    lastValidatedAt: now,
    expiresAt: now + 30 * 24 * 60 * 60 * 1000, // 30 days
    audioFiles,
    totalAudioBytes: 0, // Could calculate if needed
  };

  // 6. Update index
  const index = await getDownloadedIndex();
  index[storyId] = storedStory;
  await setDownloadedIndex(index);

  onProgress?.({ phase: 'complete', percent: 100 });

  return storedStory;
}

// ============================================================================
// STORY RETRIEVAL
// ============================================================================

export async function getStoredStory(storyId: string): Promise<StoredStory | null> {
  const index = await getDownloadedIndex();
  return index[storyId] || null;
}

export async function getAllStoredStories(): Promise<StoredStory[]> {
  const index = await getDownloadedIndex();
  return Object.values(index);
}

export async function isStoryDownloaded(storyId: string): Promise<boolean> {
  const index = await getDownloadedIndex();
  return !!index[storyId];
}

// ============================================================================
// 30-DAY VALIDATION
// ============================================================================

export type ValidationResult = 
  | { valid: true; story: StoredStory }
  | { valid: false; reason: 'expired' | 'removed' | 'offline' | 'not_downloaded' };

export async function validateStoredStory(storyId: string): Promise<ValidationResult> {
  const stored = await getStoredStory(storyId);

  if (!stored) {
    return { valid: false, reason: 'not_downloaded' };
  }

  const now = Date.now();

  // Still within validity period?
  if (now < stored.expiresAt) {
    return { valid: true, story: stored };
  }

  // Expired - try to refresh
  try {
    const response = await validateStory(storyId);

    if (response.valid) {
      // Refresh timestamps
      stored.lastValidatedAt = now;
      stored.expiresAt = now + 30 * 24 * 60 * 60 * 1000;
      
      const index = await getDownloadedIndex();
      index[storyId] = stored;
      await setDownloadedIndex(index);

      return { valid: true, story: stored };
    } else {
      // Story removed or unpublished - delete local copy
      await deleteStoredStory(storyId);
      return { valid: false, reason: 'removed' };
    }
  } catch {
    // Offline - can't validate
    return { valid: false, reason: 'offline' };
  }
}

// ============================================================================
// DELETION
// ============================================================================

export async function deleteStoredStory(storyId: string): Promise<void> {
  // Remove from index
  const index = await getDownloadedIndex();
  delete index[storyId];
  await setDownloadedIndex(index);

  // Delete files
  const storyDir = `${STORIES_DIR}${storyId}/`;
  try {
    await FileSystem.deleteAsync(storyDir, { idempotent: true });
  } catch {
    // Ignore deletion errors
  }
}

export async function deleteAllStoredStories(): Promise<void> {
  await AsyncStorage.removeItem(DOWNLOADED_INDEX_KEY);
  
  try {
    await FileSystem.deleteAsync(STORIES_DIR, { idempotent: true });
    await FileSystem.makeDirectoryAsync(STORIES_DIR, { intermediates: true });
  } catch {
    // Ignore
  }
}

// ============================================================================
// STORAGE STATS
// ============================================================================

export async function getStorageStats(): Promise<{
  totalStories: number;
  totalSizeBytes: number;
  oldestDownload: number | null;
  nearestExpiry: number | null;
}> {
  const stories = await getAllStoredStories();

  if (stories.length === 0) {
    return {
      totalStories: 0,
      totalSizeBytes: 0,
      oldestDownload: null,
      nearestExpiry: null,
    };
  }

  return {
    totalStories: stories.length,
    totalSizeBytes: stories.reduce((sum, s) => sum + s.totalAudioBytes, 0),
    oldestDownload: Math.min(...stories.map(s => s.downloadedAt)),
    nearestExpiry: Math.min(...stories.map(s => s.expiresAt)),
  };
}
