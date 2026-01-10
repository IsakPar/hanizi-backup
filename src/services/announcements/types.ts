/**
 * Announcements Types
 * 
 * Type definitions for the remote announcements system.
 * Supports version-targeted messages, updates, and maintenance notices.
 */

// ═══════════════════════════════════════════════════════════════════════════
// ANNOUNCEMENT TYPES
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Announcement type determines styling and behavior
 */
export type AnnouncementType = 
  | 'message'      // General message (holiday greetings, tips, etc.)
  | 'update'       // App update available
  | 'maintenance'  // Scheduled maintenance warning
  | 'feature'      // New feature announcement
  | 'urgent';      // Critical/urgent notice

/**
 * Action type for the announcement CTA
 */
export type AnnouncementAction = 
  | { type: 'dismiss' }                          // Just dismiss
  | { type: 'link'; url: string }                // Open external URL
  | { type: 'store' }                            // Open app store
  | { type: 'deeplink'; path: string }           // Navigate in-app
  | { type: 'custom'; handler: string };         // Custom handler key

/**
 * Remote announcement from backend
 */
export interface Announcement {
  /** Unique identifier */
  id: string;
  
  /** Type determines styling */
  type: AnnouncementType;
  
  /** Title text */
  title: string;
  
  /** Body/description text (supports basic markdown) */
  body: string;
  
  /** Optional emoji/icon */
  icon?: string;
  
  /** Optional image URL */
  imageUrl?: string;
  
  /** Primary action button text */
  primaryButtonText?: string;
  
  /** Primary action */
  primaryAction?: AnnouncementAction;
  
  /** Secondary action button text */
  secondaryButtonText?: string;
  
  /** Secondary action */
  secondaryAction?: AnnouncementAction;
  
  /** Can user dismiss without action? */
  dismissible: boolean;
  
  /** Minimum app version to show (inclusive, null = no min) */
  minVersion: string | null;
  
  /** Maximum app version to show (inclusive, null = no max) */
  maxVersion: string | null;
  
  /** Only show on specific platforms */
  platforms?: ('ios' | 'android')[];
  
  /** Priority (higher = shown first) */
  priority: number;
  
  /** When to start showing */
  startsAt: string | null;
  
  /** When to stop showing */
  expiresAt: string | null;
  
  /** Only show once per user */
  showOnce: boolean;
  
  /** Created timestamp */
  createdAt: string;
}

/**
 * API response format
 */
export interface AnnouncementsResponse {
  announcements: Announcement[];
  /** Server timestamp for caching */
  timestamp: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// LOCAL STORAGE
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Record of dismissed/seen announcements
 */
export interface DismissedAnnouncement {
  /** Announcement ID */
  id: string;
  /** When it was dismissed */
  dismissedAt: string;
  /** How it was dismissed */
  action: 'dismissed' | 'primary' | 'secondary';
}

/**
 * Local storage schema
 */
export interface AnnouncementsStorage {
  /** Dismissed announcement records */
  dismissed: DismissedAnnouncement[];
  /** Last fetch timestamp */
  lastFetchedAt: string | null;
  /** Cached announcements */
  cached: Announcement[];
}

// ═══════════════════════════════════════════════════════════════════════════
// CONTEXT STATE
// ═══════════════════════════════════════════════════════════════════════════

export interface AnnouncementsState {
  /** Currently visible announcement (if any) */
  current: Announcement | null;
  /** Queue of pending announcements */
  queue: Announcement[];
  /** Is loading from API */
  isLoading: boolean;
  /** Last error */
  error: string | null;
}
