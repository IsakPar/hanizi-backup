/**
 * Engine State - Shared state and guards
 * Single source of truth for all engine modules
 */

import { TargetMeta, UserPosition } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// ENGINE STATE
// ═══════════════════════════════════════════════════════════════════════════

export let initialized = false;
export let enabled = true;
export let debugMode = false;
export let currentUid: string | null = null;

// In-memory caches (refreshed from DB)
export const metricsCache: Map<string, number> = new Map();
export const metasCache: Map<string, TargetMeta> = new Map();
export let positionCache: UserPosition | null = null;

// ═══════════════════════════════════════════════════════════════════════════
// STATE SETTERS (for init/reset modules)
// ═══════════════════════════════════════════════════════════════════════════

export function setInitialized(value: boolean): void {
  initialized = value;
}

export function setEnabled(value: boolean): void {
  enabled = value;
}

export function setDebugMode(value: boolean): void {
  debugMode = value;
}

export function setCurrentUid(uid: string | null): void {
  currentUid = uid;
}

export function setPositionCache(pos: UserPosition | null): void {
  positionCache = pos;
}

export function clearCaches(): void {
  metricsCache.clear();
  metasCache.clear();
}

export function setMetasCache(metas: Map<string, TargetMeta>): void {
  metasCache.clear();
  for (const [k, v] of metas) {
    metasCache.set(k, v);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// DEBUG LOGGING (gated behind __DEV__)
// ═══════════════════════════════════════════════════════════════════════════

export function log(action: string, data?: unknown): void {
  if (!debugMode || !__DEV__) return;
  console.log(`[SmartLayer] ${action}`, data ?? '');
}

export function logError(action: string, error: unknown): void {
  if (__DEV__) {
    console.error(`[SmartLayer] ${action} ERROR:`, error);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// GUARDS
// ═══════════════════════════════════════════════════════════════════════════

export function isReady(): boolean {
  return enabled && initialized;
}

export function ensureInit(): boolean {
  if (!enabled) {
    return false;
  }
  if (!initialized || !currentUid) {
    logError('ensureInit', 'Engine not initialized');
    return false;
  }
  return true;
}
