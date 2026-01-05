/**
 * Engine Recording - Single event recording
 */

import * as Crypto from 'expo-crypto';
import {
  TrackingRecord,
  M,
  AttemptQuality,
  qualityFromAttempts,
  WEIGHT_BY_QUALITY,
  StrengthEvent,
  TARGET_TYPE_MAP,
  SOURCE_TO_MODE,
} from '../types';
import { getEventWeight, isPassiveExposure, MAX_PASSIVE_PER_WORD_PER_DAY } from '../weights';
import { computeMetric, initSchedule, updateSchedule, updateScheduleWithQuality } from '../compute';
import * as Storage from '../storage';
import { currentUid, metricsCache, ensureInit, log } from './state';

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

export type PracticeMode = 'flashcard' | 'quiz' | 'typing' | 'lesson' | 'tutor' | 'story';

const modeMap: Record<PracticeMode, number> = {
  flashcard: M.FC,
  quiz: M.MC,
  typing: M.TP,
  lesson: M.LS,
  tutor: M.TT,
  story: M.ST,
};

export interface RecordInput {
  targetId: string;
  targetType: 'word' | 'grammar';
  mode: PracticeMode;
  correct: boolean;
  durationMs: number;
  weight?: number;
  attempts?: number;
}

// ═══════════════════════════════════════════════════════════════════════════
// RECORD PRACTICE (Legacy API)
// ═══════════════════════════════════════════════════════════════════════════

export async function recordPractice(input: RecordInput): Promise<void> {
  if (!ensureInit()) return;

  log('record', { targetId: input.targetId, mode: input.mode, correct: input.correct, attempts: input.attempts });
  const now = Date.now();

  let quality: AttemptQuality | null = null;
  let weight = input.weight ?? 1.0;
  let correct = input.correct;

  if (input.attempts !== undefined) {
    quality = qualityFromAttempts(input.attempts);
    weight = WEIGHT_BY_QUALITY[quality];
    correct = quality !== 'fail';
  }

  const record: TrackingRecord = {
    id: Crypto.randomUUID(),
    uid: currentUid!,
    tid: input.targetId,
    tt: input.targetType === 'word' ? 0 : 1,
    m: modeMap[input.mode],
    r: correct,
    d: input.durationMs,
    ts: now,
    w: weight,
    s: false,
  };

  // Use transaction for data consistency
  await Storage.withTransaction(async () => {
    await Storage.insertRecord(record);

    let schedule = await Storage.getSchedule(currentUid!, input.targetId);
    if (!schedule) {
      schedule = initSchedule(input.targetId, record.tt, currentUid!, now);
    }

    if (quality !== null) {
      schedule = updateScheduleWithQuality(schedule, quality, input.durationMs, now);
    } else {
      schedule = updateSchedule(schedule, input.correct, input.durationMs, now);
    }
    await Storage.saveSchedule(schedule);
  });

  // Recompute metric for this target
  const records = await Storage.getRecordsForTarget(currentUid!, input.targetId);
  const metric = computeMetric(records, now);
  metricsCache.set(input.targetId, metric);
}

// ═══════════════════════════════════════════════════════════════════════════
// RECORD STRENGTH EVENT (Unified API)
// ═══════════════════════════════════════════════════════════════════════════

export async function recordStrengthEvent(event: StrengthEvent): Promise<void> {
  if (!ensureInit()) return;

  log('recordStrengthEvent', {
    targetId: event.targetId,
    targetType: event.targetType,
    source: event.source,
    correct: event.correct,
  });

  const now = Date.now();

  // Handle passive exposure limits (persisted to SQLite)
  if (isPassiveExposure(event.source)) {
    const count = await Storage.getPassiveCount(currentUid!, event.targetId);
    if (count >= MAX_PASSIVE_PER_WORD_PER_DAY) {
      log('recordStrengthEvent', `Passive limit reached for ${event.targetId}`);
      return;
    }
    await Storage.incrementPassiveCount(currentUid!, event.targetId);
  }

  let weight = getEventWeight(event.source, event.weight);
  let correct = event.correct ?? true;

  let quality: AttemptQuality | null = null;
  if (event.attempts !== undefined) {
    quality = qualityFromAttempts(event.attempts);
    weight = weight * WEIGHT_BY_QUALITY[quality];
    correct = quality !== 'fail';
  }

  const record: TrackingRecord = {
    id: Crypto.randomUUID(),
    uid: currentUid!,
    tid: event.targetId,
    tt: TARGET_TYPE_MAP[event.targetType] as 0 | 1,
    m: SOURCE_TO_MODE[event.source],
    r: correct,
    d: event.durationMs ?? 0,
    ts: now,
    w: weight,
    s: false,
  };

  // Use transaction for data consistency
  await Storage.withTransaction(async () => {
    await Storage.insertRecord(record);

    if (!isPassiveExposure(event.source)) {
      let schedule = await Storage.getSchedule(currentUid!, event.targetId);
      if (!schedule) {
        schedule = initSchedule(event.targetId, record.tt, currentUid!, now);
      }

      if (quality !== null) {
        schedule = updateScheduleWithQuality(schedule, quality, event.durationMs ?? 0, now);
      } else {
        schedule = updateSchedule(schedule, correct, event.durationMs ?? 0, now);
      }
      await Storage.saveSchedule(schedule);
    }
  });

  // Recompute metric
  const records = await Storage.getRecordsForTarget(currentUid!, event.targetId);
  const metric = computeMetric(records, now);
  metricsCache.set(event.targetId, metric);

  log('recordStrengthEvent', { targetId: event.targetId, newMetric: metric });
}
