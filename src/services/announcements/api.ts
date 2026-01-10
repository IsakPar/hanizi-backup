/**
 * Announcements API Service
 * 
 * Fetches remote announcements from the backend.
 * Filters by version, platform, and time window.
 */

import { Platform } from 'react-native';
import type { Announcement, AnnouncementsResponse } from './types';
import { getAppVersion, isVersionInRange } from '../../utils/appVersion';

// ═══════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════

const API_URL = __DEV__
  ? 'http://localhost:8787'
  : 'https://hanzimaster-backend-v2.isak-parild.workers.dev';

// Cache duration in milliseconds (5 minutes)
const CACHE_DURATION = 5 * 60 * 1000;

// ═══════════════════════════════════════════════════════════════════════════
// API CLIENT
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Fetch announcements from the backend
 */
export async function fetchAnnouncements(): Promise<Announcement[]> {
  try {
    const appVersion = getAppVersion();
    const platform = Platform.OS;
    
    const response = await fetch(
      `${API_URL}/api/mobile/announcements?version=${appVersion}&platform=${platform}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      // Fail silently for announcements - not critical
      console.warn('[Announcements] Failed to fetch:', response.status);
      return [];
    }

    const data: AnnouncementsResponse = await response.json();
    
    // Filter locally as well (in case backend doesn't filter)
    return filterAnnouncements(data.announcements);
  } catch (error) {
    console.warn('[Announcements] Fetch error:', error);
    return [];
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// FILTERING
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Filter announcements by version, platform, and time
 */
export function filterAnnouncements(announcements: Announcement[]): Announcement[] {
  const now = new Date();
  const platform = Platform.OS as 'ios' | 'android';
  
  return announcements.filter(announcement => {
    // Check version range
    if (!isVersionInRange(announcement.minVersion, announcement.maxVersion)) {
      return false;
    }
    
    // Check platform
    if (announcement.platforms && !announcement.platforms.includes(platform)) {
      return false;
    }
    
    // Check time window
    if (announcement.startsAt) {
      const startsAt = new Date(announcement.startsAt);
      if (now < startsAt) return false;
    }
    
    if (announcement.expiresAt) {
      const expiresAt = new Date(announcement.expiresAt);
      if (now > expiresAt) return false;
    }
    
    return true;
  });
}

/**
 * Sort announcements by priority (highest first)
 */
export function sortByPriority(announcements: Announcement[]): Announcement[] {
  return [...announcements].sort((a, b) => {
    // Urgent always first
    if (a.type === 'urgent' && b.type !== 'urgent') return -1;
    if (b.type === 'urgent' && a.type !== 'urgent') return 1;
    
    // Then by priority
    return b.priority - a.priority;
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// MOCK DATA (for development/testing)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Mock announcements for development
 * Remove or disable in production
 */
export function getMockAnnouncements(): Announcement[] {
  if (!__DEV__) return [];
  
  return [
    // Uncomment to test different announcement types:
    
    // {
    //   id: 'xmas-2026',
    //   type: 'message',
    //   title: '🎄 Happy Holidays!',
    //   body: 'Thank you for learning Chinese with HanziMaster. Wishing you success in your language journey!',
    //   icon: '🎄',
    //   dismissible: true,
    //   minVersion: null,
    //   maxVersion: null,
    //   priority: 50,
    //   startsAt: null,
    //   expiresAt: null,
    //   showOnce: true,
    //   createdAt: new Date().toISOString(),
    // },
    
    // {
    //   id: 'update-2.0',
    //   type: 'update',
    //   title: 'Update Available',
    //   body: 'Version 2.0 is here with exciting new features! Update now to get:\n\n• Improved AI Tutor\n• New story content\n• Performance improvements',
    //   icon: '🚀',
    //   primaryButtonText: 'Update Now',
    //   primaryAction: { type: 'store' },
    //   secondaryButtonText: 'Later',
    //   secondaryAction: { type: 'dismiss' },
    //   dismissible: true,
    //   minVersion: null,
    //   maxVersion: '1.9.9',
    //   priority: 100,
    //   startsAt: null,
    //   expiresAt: null,
    //   showOnce: false,
    //   createdAt: new Date().toISOString(),
    // },
    
    // {
    //   id: 'maintenance-jan',
    //   type: 'maintenance',
    //   title: 'Scheduled Maintenance',
    //   body: 'We will be performing server maintenance on January 15th from 2:00 AM - 4:00 AM UTC. The app may be unavailable during this time.',
    //   icon: '🔧',
    //   dismissible: true,
    //   minVersion: null,
    //   maxVersion: null,
    //   priority: 80,
    //   startsAt: null,
    //   expiresAt: '2026-01-16T00:00:00Z',
    //   showOnce: true,
    //   createdAt: new Date().toISOString(),
    // },
  ];
}
