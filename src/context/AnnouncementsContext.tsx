/**
 * AnnouncementsContext
 * 
 * Manages remote announcements lifecycle:
 * - Fetches announcements on app start
 * - Filters by version, platform, dismissed status
 * - Queues and displays announcements one at a time
 * - Tracks dismissed announcements
 * 
 * Usage:
 *   // In App.tsx, wrap with provider
 *   <AnnouncementsProvider>
 *     <AppContent />
 *   </AnnouncementsProvider>
 *   
 *   // The modal is included in the provider, no need to add it manually
 */

import React, {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useState,
  useMemo,
  type ReactNode,
} from 'react';
import { Linking, Platform } from 'react-native';
import {
  fetchAnnouncements,
  sortByPriority,
  getMockAnnouncements,
} from '../services/announcements/api';
import {
  filterDismissed,
  markDismissed,
  cleanupOldDismissed,
} from '../services/announcements/storage';
import type {
  Announcement,
  AnnouncementAction,
  AnnouncementsState,
} from '../services/announcements/types';
import { AnnouncementModal } from '../components/announcements';
import { getAppVersion, getFullVersionString } from '../utils/appVersion';

// ═══════════════════════════════════════════════════════════════════════════
// CONTEXT TYPE
// ═══════════════════════════════════════════════════════════════════════════

interface AnnouncementsContextType {
  /** Current announcement being shown */
  current: Announcement | null;
  /** Number of pending announcements */
  pendingCount: number;
  /** Is loading announcements */
  isLoading: boolean;
  /** Last error */
  error: string | null;
  /** App version info */
  appVersion: string;
  /** Manually dismiss current announcement */
  dismiss: () => void;
  /** Skip to next announcement */
  next: () => void;
  /** Refresh announcements from server */
  refresh: () => Promise<void>;
  /** Clear all announcements */
  clearAll: () => void;
}

const AnnouncementsContext = createContext<AnnouncementsContextType | null>(null);

// ═══════════════════════════════════════════════════════════════════════════
// HOOK
// ═══════════════════════════════════════════════════════════════════════════

export function useAnnouncements(): AnnouncementsContextType {
  const context = useContext(AnnouncementsContext);
  if (!context) {
    throw new Error('useAnnouncements must be used within AnnouncementsProvider');
  }
  return context;
}

// ═══════════════════════════════════════════════════════════════════════════
// ACTION HANDLER
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Handle announcement action
 */
async function handleAction(action: AnnouncementAction): Promise<void> {
  switch (action.type) {
    case 'dismiss':
      // Just dismiss, handled by caller
      break;
      
    case 'link':
      try {
        await Linking.openURL(action.url);
      } catch (error) {
        console.warn('[Announcements] Failed to open link:', error);
      }
      break;
      
    case 'store':
      // Open app store page
      const storeUrl = Platform.select({
        ios: 'https://apps.apple.com/app/hanzimaster/id123456789', // TODO: Replace with real ID
        android: 'https://play.google.com/store/apps/details?id=com.polymasterlabs.hanzimaster',
      });
      if (storeUrl) {
        try {
          await Linking.openURL(storeUrl);
        } catch (error) {
          console.warn('[Announcements] Failed to open store:', error);
        }
      }
      break;
      
    case 'deeplink':
      // Handle in-app navigation
      // Could integrate with navigation here
      console.log('[Announcements] Deeplink:', action.path);
      break;
      
    case 'custom':
      // Custom handler
      console.log('[Announcements] Custom handler:', action.handler);
      break;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// PROVIDER
// ═══════════════════════════════════════════════════════════════════════════

interface AnnouncementsProviderProps {
  children: ReactNode;
  /** Delay before showing first announcement (ms) */
  initialDelay?: number;
  /** Skip fetching (for testing) */
  skipFetch?: boolean;
}

export function AnnouncementsProvider({
  children,
  initialDelay = 2000,
  skipFetch = false,
}: AnnouncementsProviderProps) {
  const [state, setState] = useState<AnnouncementsState>({
    current: null,
    queue: [],
    isLoading: false,
    error: null,
  });
  const [modalVisible, setModalVisible] = useState(false);

  const appVersion = useMemo(() => getAppVersion(), []);

  // ─────────────────────────────────────────────────────────────────────────
  // FETCH & INITIALIZE
  // ─────────────────────────────────────────────────────────────────────────

  const fetchAndProcess = useCallback(async () => {
    setState(s => ({ ...s, isLoading: true, error: null }));
    
    try {
      // Fetch from API
      let announcements = await fetchAnnouncements();
      
      // In dev, optionally add mock announcements for testing
      if (__DEV__) {
        const mocks = getMockAnnouncements();
        announcements = [...announcements, ...mocks];
      }
      
      // Filter out dismissed ones (for showOnce announcements)
      announcements = await filterDismissed(announcements);
      
      // Sort by priority
      announcements = sortByPriority(announcements);
      
      if (announcements.length > 0) {
        // Queue up announcements, show first one
        setState({
          current: announcements[0],
          queue: announcements.slice(1),
          isLoading: false,
          error: null,
        });
        
        // Show modal after delay
        setTimeout(() => {
          setModalVisible(true);
        }, initialDelay);
      } else {
        setState({
          current: null,
          queue: [],
          isLoading: false,
          error: null,
        });
      }
      
      // Cleanup old dismissed records
      await cleanupOldDismissed();
      
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load announcements';
      setState(s => ({ ...s, isLoading: false, error: message }));
    }
  }, [initialDelay]);

  // Fetch on mount
  useEffect(() => {
    if (!skipFetch) {
      fetchAndProcess();
    }
  }, [fetchAndProcess, skipFetch]);

  // ─────────────────────────────────────────────────────────────────────────
  // ACTIONS
  // ─────────────────────────────────────────────────────────────────────────

  const dismiss = useCallback(() => {
    const { current, queue } = state;
    
    if (current) {
      // Mark as dismissed if showOnce
      if (current.showOnce) {
        markDismissed(current.id, 'dismissed');
      }
    }
    
    setModalVisible(false);
    
    // Show next announcement after a short delay
    setTimeout(() => {
      if (queue.length > 0) {
        setState(s => ({
          ...s,
          current: queue[0],
          queue: queue.slice(1),
        }));
        setModalVisible(true);
      } else {
        setState(s => ({ ...s, current: null }));
      }
    }, 300);
  }, [state]);

  const next = useCallback(() => {
    dismiss();
  }, [dismiss]);

  const refresh = useCallback(async () => {
    await fetchAndProcess();
  }, [fetchAndProcess]);

  const clearAll = useCallback(() => {
    setModalVisible(false);
    setState({
      current: null,
      queue: [],
      isLoading: false,
      error: null,
    });
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // MODAL ACTION HANDLER
  // ─────────────────────────────────────────────────────────────────────────

  const onAction = useCallback(async (action: AnnouncementAction) => {
    const { current } = state;
    
    // Mark as dismissed with action type
    if (current?.showOnce) {
      markDismissed(current.id, action.type === 'dismiss' ? 'dismissed' : 'primary');
    }
    
    // Handle the action
    await handleAction(action);
    
    // Move to next
    dismiss();
  }, [state, dismiss]);

  // ─────────────────────────────────────────────────────────────────────────
  // CONTEXT VALUE
  // ─────────────────────────────────────────────────────────────────────────

  const value = useMemo<AnnouncementsContextType>(() => ({
    current: state.current,
    pendingCount: state.queue.length,
    isLoading: state.isLoading,
    error: state.error,
    appVersion,
    dismiss,
    next,
    refresh,
    clearAll,
  }), [state, appVersion, dismiss, next, refresh, clearAll]);

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <AnnouncementsContext.Provider value={value}>
      {children}
      
      {/* The announcement modal is rendered here so it's always available */}
      <AnnouncementModal
        announcement={state.current}
        visible={modalVisible}
        onDismiss={dismiss}
        onAction={onAction}
      />
    </AnnouncementsContext.Provider>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════════════

export { AnnouncementsContext };
