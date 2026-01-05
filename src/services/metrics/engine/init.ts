/**
 * Engine Initialization - Lifecycle management
 */

import {
  initialized,
  enabled,
  currentUid,
  metricsCache,
  metasCache,
  positionCache,
  setInitialized,
  setEnabled,
  setDebugMode,
  setCurrentUid,
  setPositionCache,
  setMetasCache,
  clearCaches,
  log,
} from './state';
import { computeMetric } from '../compute';
import * as Storage from '../storage';

// ═══════════════════════════════════════════════════════════════════════════
// INITIALIZATION
// ═══════════════════════════════════════════════════════════════════════════

export interface InitOptions {
  enabled?: boolean;
  debug?: boolean;
}

export async function initialize(uid: string, options: InitOptions = {}): Promise<void> {
  setEnabled(options.enabled ?? true);
  setDebugMode(options.debug ?? false);

  log('initialize', { uid, enabled: options.enabled, debug: options.debug });

  if (!enabled) {
    log('initialize', 'DISABLED - noop mode');
    setInitialized(true);
    setCurrentUid(uid);
    return;
  }

  await Storage.initStorage();
  setCurrentUid(uid);

  // Clean up old passive counts
  await Storage.cleanupPassiveCounts();

  // Load metas
  const metas = await Storage.getAllMetas();
  setMetasCache(metas);
  log('initialize', { metasLoaded: metas.size });

  // Load position (or create default)
  let pos = await Storage.getPosition(uid);
  if (!pos) {
    pos = { uid, cl: 1, cp: 0, ut: Date.now() };
    await Storage.savePosition(pos);
  }
  setPositionCache(pos);
  log('initialize', { position: pos });

  // Pre-compute metrics for all targets with records
  const allRecords = await Storage.getAllRecordsForUser(uid);
  const now = Date.now();

  for (const [tid, records] of allRecords) {
    metricsCache.set(tid, computeMetric(records, now));
  }
  log('initialize', { metricsComputed: metricsCache.size });

  setInitialized(true);
  log('initialize', 'COMPLETE');
}

/**
 * Reset engine state (call on logout)
 */
export async function reset(): Promise<void> {
  log('reset', 'clearing state');

  setInitialized(false);
  setCurrentUid(null);
  clearCaches();
  setPositionCache(null);

  log('reset', 'COMPLETE');
}
