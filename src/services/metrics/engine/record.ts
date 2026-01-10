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
import { applyConfidenceUpdate } from './confidence';
import { recordConfusion } from './confusion';
import { checkAndMarkGap, maybeAutoClearGap } from './mastery';
import { K } from '../types';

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

  // Capture previous metric BEFORE recording (for confidence tracking)
  const previousMetric = metricsCache.get(input.targetId) ?? 0;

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

  // Get schedule for decay rate (used in metric computation)
  let schedule = await Storage.getSchedule(currentUid!, input.targetId);
  const decayRate = schedule?.dr ?? 1.0;

  // Use transaction for data consistency
  await Storage.withTransaction(async () => {
    await Storage.insertRecord(record);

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

  // Recompute metric for this target with personalized decay rate
  const records = await Storage.getRecordsForTarget(currentUid!, input.targetId);
  const metric = computeMetric(records, now, decayRate);
  metricsCache.set(input.targetId, metric);

  // Update confidence tracking
  await applyConfidenceUpdate(input.targetId, {
    targetId: input.targetId,
    previousMetric,
    wasCorrect: correct,
    responseMs: input.durationMs,
  });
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

  // Capture previous metric BEFORE recording (for confidence tracking)
  const previousMetric = metricsCache.get(event.targetId) ?? 0;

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

  // Get schedule for decay rate (used in metric computation)
  let schedule = await Storage.getSchedule(currentUid!, event.targetId);
  const decayRate = schedule?.dr ?? 1.0;

  // Use transaction for data consistency
  await Storage.withTransaction(async () => {
    await Storage.insertRecord(record);

    if (!isPassiveExposure(event.source)) {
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

  // Recompute metric with personalized decay rate
  const records = await Storage.getRecordsForTarget(currentUid!, event.targetId);
  const metric = computeMetric(records, now, decayRate);
  metricsCache.set(event.targetId, metric);

  // Track confusion if wrong MCQ answer was selected
  if (!correct && event.selectedOption) {
    await recordConfusion(event.targetId, event.selectedOption);
  }

  // Update confidence tracking (non-passive events only)
  if (!isPassiveExposure(event.source)) {
    await applyConfidenceUpdate(event.targetId, {
      targetId: event.targetId,
      previousMetric,
      wasCorrect: correct,
      responseMs: event.durationMs ?? 0,
    });

    // Gap detection: check if we need to mark/clear gaps
    const meta = await Storage.getMeta(event.targetId);
    if (meta) {
      const userLevel = (await Storage.getPosition(currentUid!))?.cl ?? 1;

      if (!correct) {
        // Check if this failure should mark a gap
        await checkAndMarkGap(event.targetId, meta.lv, userLevel, false);
      } else {
        // Maybe auto-clear gap if performance is strong
        const wasQuick = (event.durationMs ?? 0) < K.ST;
        await maybeAutoClearGap(event.targetId, metric, correct, wasQuick);
      }
    }
  }

  log('recordStrengthEvent', { targetId: event.targetId, newMetric: metric });
}
