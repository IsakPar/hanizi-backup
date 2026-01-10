/**
 * Progress Metrics Engine - Core Computations
 * Internal scoring and scheduling algorithms
 */

import { 
  TrackingRecord, 
  ScheduleState, 
  TargetMeta, 
  UserPosition,
  QueueItem,
  K,
  AttemptQuality,
  qualityFromAttempts,
  SRS_MULTIPLIER,
  EASE_DELTA,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// METRIC COMPUTATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Compute behavioral metric for a target (0-100)
 * Higher = stronger retention
 *
 * @param records - Practice records for this target
 * @param t - Current timestamp
 * @param decayRate - Personalized decay rate multiplier (default 1.0)
 *                    Higher = slower decay (word sticks better)
 *                    Lower = faster decay (word fades faster)
 */
export function computeMetric(
  records: TrackingRecord[],
  t: number,
  decayRate: number = 1.0
): number {
  if (!records.length) return 0;

  // Sort by recency, cap at limit
  const sorted = [...records].sort((a, b) => b.ts - a.ts).slice(0, K.ME);

  // Personalized lambda: higher decayRate = slower decay
  // e.g., decayRate=2.0 → effective half-life is 14 days instead of 7
  const personalizedLambda = K.L / Math.max(0.5, Math.min(2.5, decayRate));

  let ws = 0,
    tw = 0;

  for (const rec of sorted) {
    const age = t - rec.ts;
    const tw1 = Math.exp(-personalizedLambda * age);
    // Use nullish coalescing - 0 weight should mean "doesn't count"
    const tw2 = rec.w ?? 1;
    // Skip events with zero weight
    if (tw2 === 0) continue;
    const cw = tw1 * tw2;

    ws += (rec.r ? 1 : 0) * cw;
    tw += cw;
  }

  return tw > 0 ? (ws / tw) * 100 : 0;
}

// ═══════════════════════════════════════════════════════════════════════════
// SCHEDULE STATE MANAGEMENT
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Create initial schedule state for new target
 */
export function initSchedule(
  tid: string,
  tt: 0 | 1,
  uid: string,
  t: number
): ScheduleState {
  return {
    tid,
    tt,
    uid,
    iv: K.IL,
    ef: K.ED,
    nd: t,
    cs: 0,
    ut: t,
    // Confidence tracking defaults
    cf: K.CFD,
    fp: 0,
    fn: 0,
    dr: K.DRD,
  };
}

/**
 * Update schedule state after practice (binary correct/incorrect)
 * @deprecated Use updateScheduleWithQuality for MCQ
 */
export function updateSchedule(
  state: ScheduleState,
  result: boolean,
  duration: number,
  t: number
): ScheduleState {
  // Convert binary to quality for backwards compatibility
  const quality: AttemptQuality = result ? 'easy' : 'fail';
  return updateScheduleWithQuality(state, quality, duration, t);
}

/**
 * Update schedule state with graduated quality (MCQ support)
 */
export function updateScheduleWithQuality(
  state: ScheduleState,
  quality: AttemptQuality,
  duration: number,
  t: number
): ScheduleState {
  if (quality === 'fail') {
    // Reset interval, reduce ease significantly
    return {
      ...state,
      iv: K.IL,
      ef: Math.max(state.ef + EASE_DELTA.fail, K.EL),
      nd: t + K.D,
      cs: 0,
      ut: t,
    };
  }
  
  // Success (easy/good/hard)
  const speedBonus = duration < K.ST ? K.SB : 1;
  const qualityMult = SRS_MULTIPLIER[quality];
  const easeDelta = EASE_DELTA[quality];
  
  // Calculate new interval
  const baseInterval = state.iv === 0 ? 1 : state.iv;
  const newInterval = Math.max(
    K.IL,
    Math.min(
      Math.round(baseInterval * state.ef * qualityMult * speedBonus),
      K.IU
    )
  );
  
  // Update ease factor
  const newEase = Math.max(
    K.EL,
    Math.min(state.ef + easeDelta, K.EU)
  );
  
  return {
    ...state,
    iv: newInterval,
    ef: newEase,
    nd: t + (newInterval * K.D),
    cs: state.cs + 1, // Streak continues (fail case handled above)
    ut: t,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// PRIORITY COMPUTATION
// ═══════════════════════════════════════════════════════════════════════════

/** Configuration for mastery assumptions */
const MASTERY = {
  /** Level difference for full mastery assumption */
  fullyMasteredLevelDiff: 2,
  /** Boost for near-mastered words */
  nearMasteredBoost: 0.75,
  /** Review threshold for normal words */
  reviewThreshold: 70,
  /** Review threshold for near-mastered words */
  nearMasteredReviewThreshold: 80,
} as const;

/**
 * Compute priority score for queue ordering
 * Returns null if target should be excluded (gated or mastered)
 *
 * @param metric - Raw metric for the target
 * @param meta - Target metadata (includes gap flag)
 * @param pos - User's curriculum position
 * @param schedule - Schedule state (for confidence/decay rate)
 */
export function computePriority(
  metric: number,
  meta: TargetMeta,
  pos: UserPosition,
  schedule?: ScheduleState
): number | null {
  // Gate: future curriculum position
  if (meta.pi > pos.cp) return null;

  // Gate: beyond I+1 level (can't learn ahead)
  const ld = meta.lv - pos.cl;
  if (ld > 1) return null;

  // === HSK MASTERY ASSUMPTIONS ===

  // If word has a gap, always include (gap override)
  const hasGap = meta.gap ?? false;

  if (!hasGap) {
    // 2+ levels below: Fully mastered, exclude from queue
    if (pos.cl - meta.lv >= MASTERY.fullyMasteredLevelDiff) {
      return null;
    }

    // 1 level below: Near mastered, apply boost and higher threshold
    if (pos.cl - meta.lv === 1) {
      const boostedMetric = Math.min(
        100,
        metric + (100 - metric) * MASTERY.nearMasteredBoost
      );
      // Only include if still below near-mastered threshold
      if (boostedMetric >= MASTERY.nearMasteredReviewThreshold) {
        return null;
      }
      // Use boosted metric for priority calculation
      metric = boostedMetric;
    }
  }

  // Apply confidence adjustment if schedule provided
  if (schedule) {
    const confidence = schedule.cf ?? K.CFD;
    const NEUTRAL = 50;
    metric = metric * confidence + NEUTRAL * (1 - confidence);
  }

  // Base: inverse of metric
  const base = 100 - metric;

  // Level weight (lookup with offset)
  const lIdx = Math.max(0, Math.min(ld + 2, K.LW.length - 1));
  const lw = K.LW[lIdx];

  // Freshness weight
  const pa = pos.cp - meta.pi;
  let fw: number;
  if (pa < 0) {
    fw = K.FW[0];
  } else if (pa <= 3) {
    fw = K.FW[1];
  } else if (pa <= 10) {
    fw = K.FW[2];
  } else {
    fw = K.FW[3];
  }

  let score = base * lw * fw;

  // Critical floor
  if (meta.cr) {
    score = Math.max(score, K.CF);
  }

  // Gap words get priority boost
  if (hasGap) {
    score = Math.max(score, K.CF * 2);
  }

  return score;
}

// ═══════════════════════════════════════════════════════════════════════════
// QUEUE SELECTION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Build study queue from eligible items
 * Now respects HSK mastery assumptions and gap detection.
 */
export function buildQueue(
  schedules: ScheduleState[],
  metrics: Map<string, number>,
  metas: Map<string, TargetMeta>,
  pos: UserPosition,
  t: number,
  max: number = 20
): QueueItem[] {
  // Build schedule lookup for confidence data
  const scheduleMap = new Map(schedules.map(s => [s.tid, s]));

  const dueQueue: QueueItem[] = [];
  const gapQueue: QueueItem[] = [];
  const seen = new Set<string>();

  // Primary: due items (separate gap words for priority)
  for (const sch of schedules) {
    if (t < sch.nd) continue;

    const m = metrics.get(sch.tid) ?? 100;
    const meta = metas.get(sch.tid);
    if (!meta) continue;

    const sc = computePriority(m, meta, pos, sch);
    if (sc === null) continue;

    // Gap words go to separate priority queue
    if (meta.gap) {
      gapQueue.push({ tid: sch.tid, sc });
    } else {
      dueQueue.push({ tid: sch.tid, sc });
    }
    seen.add(sch.tid);
  }

  // Also check for gap words that might not be due yet
  for (const [tid, meta] of metas) {
    if (!meta.gap) continue;
    if (seen.has(tid)) continue;

    const sch = scheduleMap.get(tid);
    const m = metrics.get(tid) ?? 0;
    const sc = computePriority(m, meta, pos, sch);
    if (sc === null) continue;

    gapQueue.push({ tid, sc });
    seen.add(tid);
  }

  // Sort queues by score desc
  gapQueue.sort((a, b) => b.sc - a.sc);
  dueQueue.sort((a, b) => b.sc - a.sc);

  // Rescue: almost due + weak
  const rescue: QueueItem[] = [];

  for (const sch of schedules) {
    if (rescue.length >= K.RM) break;

    const daysUntil = (sch.nd - t) / K.D;
    if (daysUntil <= 0 || daysUntil > K.RD) continue;

    const m = metrics.get(sch.tid) ?? 100;
    if (m >= K.RT) continue;

    if (seen.has(sch.tid)) continue;

    const meta = metas.get(sch.tid);
    if (!meta) continue;

    const sc = computePriority(m, meta, pos, sch);
    if (sc === null) continue;

    rescue.push({ tid: sch.tid, sc });
  }

  rescue.sort((a, b) => b.sc - a.sc);

  // Combine: gaps first, then due, then rescue
  return [...gapQueue, ...dueQueue, ...rescue].slice(0, max);
}

// ═══════════════════════════════════════════════════════════════════════════
// SESSION DERIVATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Derive session ID from timestamp (deterministic)
 */
export function deriveSessionId(uid: string, ts: number): string {
  const rnd = Math.floor(ts / 60000) * 60000;
  return `${uid}-${rnd}`;
}

/**
 * Get time period from timestamp (0=morning, 1=afternoon, 2=evening, 3=night)
 */
export function getTimePeriod(ts: number): number {
  const h = new Date(ts).getHours();
  if (h >= 5 && h < 12) return 0;
  if (h >= 12 && h < 17) return 1;
  if (h >= 17 && h < 21) return 2;
  return 3;
}

