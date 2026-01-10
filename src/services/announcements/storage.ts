/**
 * Announcements Storage
 * 
 * Manages local storage of dismissed announcements and cache.
 * Uses AsyncStorage for persistence.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Announcement, DismissedAnnouncement, AnnouncementsStorage } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// STORAGE KEYS
// ═══════════════════════════════════════════════════════════════════════════

const STORAGE_KEY = '@hanzimaster/announcements';

// Default storage state
const DEFAULT_STORAGE: AnnouncementsStorage = {
  dismissed: [],
  lastFetchedAt: null,
  cached: [],
};

// ═══════════════════════════════════════════════════════════════════════════
// CORE STORAGE OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get full storage state
 */
async function getStorage(): Promise<AnnouncementsStorage> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEY);
    if (!data) return DEFAULT_STORAGE;
    return JSON.parse(data) as AnnouncementsStorage;
  } catch (error) {
    console.warn('[AnnouncementsStorage] Failed to read:', error);
    return DEFAULT_STORAGE;
  }
}

/**
 * Save storage state
 */
async function saveStorage(storage: AnnouncementsStorage): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(storage));
  } catch (error) {
    console.warn('[AnnouncementsStorage] Failed to save:', error);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// DISMISSED ANNOUNCEMENTS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get list of dismissed announcement IDs
 */
export async function getDismissedIds(): Promise<Set<string>> {
  const storage = await getStorage();
  return new Set(storage.dismissed.map(d => d.id));
}

/**
 * Check if an announcement has been dismissed
 */
export async function isDismissed(announcementId: string): Promise<boolean> {
  const dismissed = await getDismissedIds();
  return dismissed.has(announcementId);
}

/**
 * Mark an announcement as dismissed
 */
export async function markDismissed(
  announcementId: string,
  action: DismissedAnnouncement['action'] = 'dismissed'
): Promise<void> {
  const storage = await getStorage();
  
  // Don't duplicate
  if (storage.dismissed.some(d => d.id === announcementId)) {
    return;
  }
  
  storage.dismissed.push({
    id: announcementId,
    dismissedAt: new Date().toISOString(),
    action,
  });
  
  await saveStorage(storage);
  
  if (__DEV__) {
    console.log('[AnnouncementsStorage] Marked dismissed:', announcementId);
  }
}

/**
 * Filter out dismissed announcements
 */
export async function filterDismissed(
  announcements: Announcement[]
): Promise<Announcement[]> {
  const dismissedIds = await getDismissedIds();
  
  return announcements.filter(announcement => {
    // If showOnce is true and it's been dismissed, filter it out
    if (announcement.showOnce && dismissedIds.has(announcement.id)) {
      return false;
    }
    return true;
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// CACHE OPERATIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get cached announcements
 */
export async function getCachedAnnouncements(): Promise<{
  announcements: Announcement[];
  lastFetchedAt: string | null;
}> {
  const storage = await getStorage();
  return {
    announcements: storage.cached,
    lastFetchedAt: storage.lastFetchedAt,
  };
}

/**
 * Save announcements to cache
 */
export async function cacheAnnouncements(announcements: Announcement[]): Promise<void> {
  const storage = await getStorage();
  storage.cached = announcements;
  storage.lastFetchedAt = new Date().toISOString();
  await saveStorage(storage);
}

/**
 * Check if cache is still valid
 */
export async function isCacheValid(maxAgeMs: number = 5 * 60 * 1000): Promise<boolean> {
  const storage = await getStorage();
  
  if (!storage.lastFetchedAt) return false;
  
  const lastFetched = new Date(storage.lastFetchedAt).getTime();
  const now = Date.now();
  
  return (now - lastFetched) < maxAgeMs;
}

// ═══════════════════════════════════════════════════════════════════════════
// CLEANUP
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Clear old dismissed records (older than 30 days)
 */
export async function cleanupOldDismissed(): Promise<void> {
  const storage = await getStorage();
  const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
  
  storage.dismissed = storage.dismissed.filter(d => {
    const dismissedAt = new Date(d.dismissedAt).getTime();
    return dismissedAt > thirtyDaysAgo;
  });
  
  await saveStorage(storage);
}

/**
 * Clear all announcement data (for testing/reset)
 */
export async function clearAnnouncementsStorage(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}
