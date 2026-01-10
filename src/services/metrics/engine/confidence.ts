/**
 * Engine Confidence - Prediction accuracy tracking
 *
 * Tracks how accurate our strength predictions are for each word.
 * Adjusts confidence and decay rates based on prediction outcomes.
 *
 * Key concepts:
 * - False Positive: We predicted weak, but user got it right quickly → word decays slower
 * - False Negative: We predicted strong, but user got it wrong → word decays faster
 * - Confidence: How much to trust the metric (regresses toward 50 when low)
 */

import { ScheduleState, K } from '../types';
import * as Storage from '../storage';
import { currentUid, log, logError } from './state';

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

export interface PredictionOutcome {
  targetId: string;
  /** Metric before this practice event */
  previousMetric: number;
  /** User answered correctly */
  wasCorrect: boolean;
  /** Response time in ms */
  responseMs: number;
}

export interface ConfidenceUpdate {
  /** New confidence factor */
  newConfidence: number;
  /** New decay rate */
  newDecayRate: number;
  /** Was this a false positive? */
  wasFalsePositive: boolean;
  /** Was this a false negative? */
  wasFalseNegative: boolean;
}

// ═══════════════════════════════════════════════════════════════════════════
// PREDICTION CLASSIFICATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Determine if we predicted the word was weak.
 */
export function predictedWeak(metric: number): boolean {
  return metric < K.WT;
}

/**
 * Determine if the user actually demonstrated weakness.
 * Weak = got it wrong, OR got it right but took a long time (> 5s)
 */
export function actuallyWeak(wasCorrect: boolean, responseMs: number): boolean {
  if (!wasCorrect) return true;
  // Slow correct answer suggests they almost forgot
  return responseMs > K.FRT;
}

/**
 * Classify the prediction outcome.
 */
export function classifyPrediction(outcome: PredictionOutcome): {
  wasFalsePositive: boolean;
  wasFalseNegative: boolean;
  wasCorrectPrediction: boolean;
} {
  const predicted = predictedWeak(outcome.previousMetric);
  const actual = actuallyWeak(outcome.wasCorrect, outcome.responseMs);

  const wasFalsePositive = predicted && !actual;
  const wasFalseNegative = !predicted && actual;
  const wasCorrectPrediction = predicted === actual;

  return { wasFalsePositive, wasFalseNegative, wasCorrectPrediction };
}

// ═══════════════════════════════════════════════════════════════════════════
// CONFIDENCE CALCULATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Calculate new confidence and decay rate based on prediction outcome.
 */
export function calculateConfidenceUpdate(
  schedule: ScheduleState,
  outcome: PredictionOutcome
): ConfidenceUpdate {
  const { wasFalsePositive, wasFalseNegative, wasCorrectPrediction } =
    classifyPrediction(outcome);

  let newConfidence = schedule.cf ?? K.CFD;
  let newDecayRate = schedule.dr ?? K.DRD;

  if (wasCorrectPrediction) {
    // Prediction was right → increase confidence
    newConfidence = Math.min(K.CFU, newConfidence + K.CFI);
  } else if (wasFalsePositive) {
    // Predicted weak but was strong → decrease confidence, slow decay
    newConfidence = Math.max(K.CFL, newConfidence - K.CFD_FP);
    newDecayRate = Math.min(K.DRU, newDecayRate * K.DRI_FP);
  } else if (wasFalseNegative) {
    // Predicted strong but was weak → decrease confidence, speed decay
    newConfidence = Math.max(K.CFL, newConfidence - K.CFD_FN);
    newDecayRate = Math.max(K.DRL, newDecayRate * K.DRD_FN);
  }

  return {
    newConfidence,
    newDecayRate,
    wasFalsePositive,
    wasFalseNegative,
  };
}

/**
 * Get effective metric accounting for confidence.
 * Low confidence → regress toward 50 (uncertain)
 * High confidence → trust the raw metric
 */
export function getEffectiveMetric(rawMetric: number, confidence: number): number {
  const NEUTRAL = 50;
  const cf = Math.max(K.CFL, Math.min(K.CFU, confidence));
  return rawMetric * cf + NEUTRAL * (1 - cf);
}

// ═══════════════════════════════════════════════════════════════════════════
// SCHEDULE UPDATES
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Update a schedule's confidence and decay rate based on prediction outcome.
 * Returns the updated schedule (does NOT save to storage).
 */
export function updateScheduleConfidence(
  schedule: ScheduleState,
  outcome: PredictionOutcome
): ScheduleState {
  const { newConfidence, newDecayRate, wasFalsePositive, wasFalseNegative } =
    calculateConfidenceUpdate(schedule, outcome);

  return {
    ...schedule,
    cf: newConfidence,
    dr: newDecayRate,
    fp: wasFalsePositive ? (schedule.fp ?? 0) + 1 : (schedule.fp ?? 0),
    fn: wasFalseNegative ? (schedule.fn ?? 0) + 1 : (schedule.fn ?? 0),
  };
}

/**
 * Apply confidence update to a schedule and save to storage.
 */
export async function applyConfidenceUpdate(
  targetId: string,
  outcome: PredictionOutcome
): Promise<void> {
  if (!currentUid) return;

  try {
    const schedule = await Storage.getSchedule(currentUid, targetId);
    if (!schedule) {
      // No schedule yet, nothing to update
      return;
    }

    const updated = updateScheduleConfidence(schedule, outcome);

    // Only save if something changed
    if (
      updated.cf !== schedule.cf ||
      updated.dr !== schedule.dr ||
      updated.fp !== schedule.fp ||
      updated.fn !== schedule.fn
    ) {
      await Storage.saveSchedule(updated);

      log('applyConfidenceUpdate', {
        targetId,
        previousMetric: outcome.previousMetric,
        wasCorrect: outcome.wasCorrect,
        responseMs: outcome.responseMs,
        newConfidence: updated.cf,
        newDecayRate: updated.dr,
        fp: updated.fp,
        fn: updated.fn,
      });
    }
  } catch (err) {
    logError('applyConfidenceUpdate', err);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// STATISTICS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get confidence stats for debugging/analytics.
 */
export async function getConfidenceStats(): Promise<{
  totalSchedules: number;
  averageConfidence: number;
  averageDecayRate: number;
  totalFalsePositives: number;
  totalFalseNegatives: number;
}> {
  if (!currentUid) {
    return {
      totalSchedules: 0,
      averageConfidence: 0,
      averageDecayRate: 0,
      totalFalsePositives: 0,
      totalFalseNegatives: 0,
    };
  }

  try {
    const schedules = await Storage.getAllSchedules(currentUid);

    if (schedules.length === 0) {
      return {
        totalSchedules: 0,
        averageConfidence: K.CFD,
        averageDecayRate: K.DRD,
        totalFalsePositives: 0,
        totalFalseNegatives: 0,
      };
    }

    let totalCf = 0;
    let totalDr = 0;
    let totalFp = 0;
    let totalFn = 0;

    for (const s of schedules) {
      totalCf += s.cf ?? K.CFD;
      totalDr += s.dr ?? K.DRD;
      totalFp += s.fp ?? 0;
      totalFn += s.fn ?? 0;
    }

    return {
      totalSchedules: schedules.length,
      averageConfidence: totalCf / schedules.length,
      averageDecayRate: totalDr / schedules.length,
      totalFalsePositives: totalFp,
      totalFalseNegatives: totalFn,
    };
  } catch (err) {
    logError('getConfidenceStats', err);
    return {
      totalSchedules: 0,
      averageConfidence: K.CFD,
      averageDecayRate: K.DRD,
      totalFalsePositives: 0,
      totalFalseNegatives: 0,
    };
  }
}

