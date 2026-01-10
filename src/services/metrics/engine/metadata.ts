/**
 * Engine Metadata - Target metadata sync
 */

import { TargetMeta } from '../types';
import * as Storage from '../storage';
import { setMetasCache } from './state';

// ═══════════════════════════════════════════════════════════════════════════
// METADATA SYNC
// ═══════════════════════════════════════════════════════════════════════════

export interface MetaInput {
  targetId: string;
  targetType: 'word' | 'grammar';
  hskLevel: number;
  lessonIndex: number;
  isCritical?: boolean;
}

/**
 * Sync target metadata from backend
 */
export async function syncMetas(metas: MetaInput[]): Promise<void> {
  const now = Date.now();

  const converted: TargetMeta[] = metas.map(m => ({
    tid: m.targetId,
    tt: m.targetType === 'word' ? 0 : 1,
    lv: m.hskLevel,
    pi: m.lessonIndex,
    cr: m.isCritical ?? false,
    // Gap detection defaults
    gap: false,
    gc: 0,
  }));

  await Storage.bulkSaveMeta(converted, now);
  const allMetas = await Storage.getAllMetas();
  setMetasCache(allMetas);
}
