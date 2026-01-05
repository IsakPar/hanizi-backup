/**
 * Engine Batch Recording - Efficient multi-event recording
 *
 * AUDIT FIX: Uses batch operations instead of N×DB writes
 */

import * as Crypto from 'expo-crypto';
import {
  TrackingRecord,
  ScheduleState,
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
// BATCH RECORD EVENTS
// ═══════════════════════════════════════════════════════════════════════════

export async function recordStrengthEvents(events: StrengthEvent[]): Promise<void> {
  if (!ensureInit() || events.length === 0) return;

  const now = Date.now();
  const recordsToInsert: TrackingRecord[] = [];
  const schedulesToSave: ScheduleState[] = [];
  const targetIds = new Set<string>();

  // Process all events and prepare batch data
  for (const event of events) {
    // Handle passive exposure limits
    if (isPassiveExposure(event.source)) {
      const count = await Storage.getPassiveCount(currentUid!, event.targetId);
      if (count >= MAX_PASSIVE_PER_WORD_PER_DAY) {
        continue;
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

    recordsToInsert.push(record);
    targetIds.add(event.targetId);

    // Prepare schedule update (skip for passive)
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
      schedulesToSave.push(schedule);
    }
  }

  // Batch insert all records and schedules in one transaction
  await Storage.withTransaction(async () => {
    await Storage.batchInsertRecords(recordsToInsert);
    await Storage.batchSaveSchedules(schedulesToSave);
  });

  // Batch recompute metrics for affected targets
  const targetIdArray = Array.from(targetIds);
  const recordsMap = await Storage.getRecordsForTargets(currentUid!, targetIdArray);

  for (const [tid, records] of recordsMap) {
    metricsCache.set(tid, computeMetric(records, now));
  }

  log('recordStrengthEvents', { eventsProcessed: events.length, targetsUpdated: targetIds.size });
}
