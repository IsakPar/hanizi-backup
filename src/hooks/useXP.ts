/**
 * useXP - Global XP Counter Hook
 *
 * Tracks total XP earned across all lessons, stories, and AI tutor sessions.
 * Persists to AsyncStorage for offline support.
 * 
 * XP is calculated from weighted scores:
 *   XP = Math.round(weightedScore × XP_MULTIPLIER)
 * 
 * Where weightedScore comes from Smart Layer tracking.
 */

import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ═══════════════════════════════════════════════════════════════════════════
// XP CONVERSION
// ═══════════════════════════════════════════════════════════════════════════

/** Multiplier to convert weighted score to XP */
export const XP_MULTIPLIER = 10;

/** Minimum XP for any completed session */
export const XP_MINIMUM = 10;

/**
 * Convert a weighted score to XP for display
 * @param weightedScore - Sum of (weight × result) from Smart Layer
 * @returns XP value (minimum 10 for any positive score)
 */
export function weightedScoreToXP(weightedScore: number): number {
  if (weightedScore <= 0) return 0;
  return Math.max(XP_MINIMUM, Math.round(weightedScore * XP_MULTIPLIER));
}

// ═══════════════════════════════════════════════════════════════════════════
// STORAGE
// ═══════════════════════════════════════════════════════════════════════════

const XP_STORAGE_KEY = '@hanzimaster/total_xp';

interface XPState {
  totalXP: number;
  isLoaded: boolean;
}

interface UseXPResult {
  totalXP: number;
  isLoaded: boolean;
  addXP: (amount: number) => Promise<void>;
  resetXP: () => Promise<void>;
}

// In-memory cache for fast reads
let cachedXP: number | null = null;
let listeners: Set<(xp: number) => void> = new Set();

/**
 * Load XP from storage (called once on first hook mount)
 */
async function loadXP(): Promise<number> {
  if (cachedXP !== null) return cachedXP;
  
  try {
    const stored = await AsyncStorage.getItem(XP_STORAGE_KEY);
    cachedXP = stored ? parseInt(stored, 10) : 0;
    return cachedXP;
  } catch (err) {
    console.warn('[useXP] Failed to load XP:', err);
    cachedXP = 0;
    return 0;
  }
}

/**
 * Save XP to storage and notify listeners
 */
async function saveXP(xp: number): Promise<void> {
  cachedXP = xp;
  
  // Notify all listeners
  listeners.forEach(listener => listener(xp));
  
  try {
    await AsyncStorage.setItem(XP_STORAGE_KEY, xp.toString());
  } catch (err) {
    console.warn('[useXP] Failed to save XP:', err);
  }
}

/**
 * Hook to access and modify global XP
 */
export function useXP(): UseXPResult {
  const [state, setState] = useState<XPState>({
    totalXP: cachedXP ?? 0,
    isLoaded: cachedXP !== null,
  });

  // Load XP on mount
  useEffect(() => {
    let mounted = true;

    const init = async () => {
      const xp = await loadXP();
      if (mounted) {
        setState({ totalXP: xp, isLoaded: true });
      }
    };

    if (!state.isLoaded) {
      init();
    }

    // Subscribe to changes from other hook instances
    const listener = (xp: number) => {
      if (mounted) {
        setState(prev => ({ ...prev, totalXP: xp }));
      }
    };
    listeners.add(listener);

    return () => {
      mounted = false;
      listeners.delete(listener);
    };
  }, [state.isLoaded]);

  /**
   * Add XP to the total
   */
  const addXP = useCallback(async (amount: number) => {
    if (amount <= 0) return;
    
    const currentXP = cachedXP ?? 0;
    const newXP = currentXP + amount;
    
    await saveXP(newXP);
    
    if (__DEV__) {
      console.log(`[useXP] +${amount} XP → Total: ${newXP}`);
    }
  }, []);

  /**
   * Reset XP to zero (for testing or account reset)
   */
  const resetXP = useCallback(async () => {
    await saveXP(0);
  }, []);

  return {
    totalXP: state.totalXP,
    isLoaded: state.isLoaded,
    addXP,
    resetXP,
  };
}

/**
 * Get current XP synchronously (for non-hook contexts)
 * Returns 0 if not yet loaded
 */
export function getCurrentXP(): number {
  return cachedXP ?? 0;
}

/**
 * Add XP from non-hook contexts (e.g., lesson completion handlers)
 */
export async function addXPDirectly(amount: number): Promise<void> {
  if (amount <= 0) return;
  
  // Ensure cache is loaded
  if (cachedXP === null) {
    await loadXP();
  }
  
  const newXP = (cachedXP ?? 0) + amount;
  await saveXP(newXP);
}
