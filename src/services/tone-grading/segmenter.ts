/**
 * Audio Segmentation
 *
 * Splits audio into syllable-level segments for tone analysis.
 * Uses silence/energy-based detection with fallback to equal division.
 */

import type { AudioSegment, SegmentationResult, SegmentationConfidence } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════

const DEFAULT_CONFIG = {
  /** Frame size for energy computation (ms) */
  frameSizeMs: 10,
  /** Minimum silence duration to consider a boundary (ms) */
  minSilenceDurationMs: 50,
  /** Minimum segment duration (ms) - prevents over-segmentation */
  minSegmentDurationMs: 100,
  /** Energy threshold as fraction of max energy */
  silenceThreshold: 0.1,
  /** Smoothing window for energy envelope */
  smoothingWindow: 5,
};

export interface SegmenterConfig {
  frameSizeMs?: number;
  minSilenceDurationMs?: number;
  minSegmentDurationMs?: number;
  silenceThreshold?: number;
  smoothingWindow?: number;
}

// ═══════════════════════════════════════════════════════════════════════════
// MAIN SEGMENTATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Segment audio into syllables
 *
 * @param samples - Audio samples (Float32Array)
 * @param sampleRate - Sample rate in Hz
 * @param expectedSyllableCount - Number of syllables expected
 * @param config - Optional configuration
 * @returns Segmentation result with segments and confidence
 */
export function segmentAudio(
  samples: Float32Array,
  sampleRate: number,
  expectedSyllableCount: number,
  config: SegmenterConfig = {}
): SegmentationResult {
  const cfg = { ...DEFAULT_CONFIG, ...config };

  // Try silence-based segmentation first
  const silenceSegments = silenceBasedSegmentation(samples, sampleRate, cfg);

  // Check if segment count matches expected
  const diff = Math.abs(silenceSegments.length - expectedSyllableCount);

  if (diff === 0) {
    // Perfect match
    return {
      segments: silenceSegments,
      confidence: 'high',
    };
  }

  if (diff === 1 && silenceSegments.length > expectedSyllableCount) {
    // One extra segment - likely a breath or noise, merge shortest
    const merged = mergeShortestSegment(silenceSegments, expectedSyllableCount);
    return {
      segments: merged,
      confidence: 'medium',
      warning: 'Merged extra segment (possible breath detection)',
    };
  }

  if (diff <= 2) {
    // Close enough - fall back to equal division
    const equalSegments = equalDivision(samples, sampleRate, expectedSyllableCount);
    return {
      segments: equalSegments,
      confidence: 'medium',
      warning: `Silence detection found ${silenceSegments.length} segments, expected ${expectedSyllableCount}. Using equal division.`,
    };
  }

  // Way off - still use equal division but flag low confidence
  const equalSegments = equalDivision(samples, sampleRate, expectedSyllableCount);
  return {
    segments: equalSegments,
    confidence: 'low',
    warning: `Audio segmentation was uncertain (found ${silenceSegments.length}, expected ${expectedSyllableCount}). Results may be less accurate.`,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// SILENCE-BASED SEGMENTATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Segment audio based on silence/energy detection
 */
function silenceBasedSegmentation(
  samples: Float32Array,
  sampleRate: number,
  config: typeof DEFAULT_CONFIG
): AudioSegment[] {
  // Compute energy envelope
  const frameSamples = Math.round((config.frameSizeMs / 1000) * sampleRate);
  const energyEnvelope = computeEnergyEnvelope(samples, frameSamples);

  // Smooth the envelope
  const smoothed = smoothEnvelope(energyEnvelope, config.smoothingWindow);

  // Find max energy for threshold
  const maxEnergy = Math.max(...smoothed);
  const threshold = maxEnergy * config.silenceThreshold;

  // Find voiced regions (above threshold)
  const voicedRegions = findVoicedRegions(
    smoothed,
    threshold,
    frameSamples,
    sampleRate,
    config.minSilenceDurationMs,
    config.minSegmentDurationMs
  );

  // Convert regions to segments
  return voicedRegions.map(region => ({
    startMs: region.startMs,
    endMs: region.endMs,
    samples: samples.slice(
      Math.round((region.startMs / 1000) * sampleRate),
      Math.round((region.endMs / 1000) * sampleRate)
    ),
    sampleRate,
  }));
}

/**
 * Compute RMS energy envelope
 */
function computeEnergyEnvelope(
  samples: Float32Array,
  frameSize: number
): number[] {
  const envelope: number[] = [];
  const numFrames = Math.floor(samples.length / frameSize);

  for (let i = 0; i < numFrames; i++) {
    const start = i * frameSize;
    const end = start + frameSize;

    let sum = 0;
    for (let j = start; j < end; j++) {
      sum += samples[j] * samples[j];
    }

    envelope.push(Math.sqrt(sum / frameSize));
  }

  return envelope;
}

/**
 * Smooth envelope using moving average
 */
function smoothEnvelope(envelope: number[], windowSize: number): number[] {
  if (envelope.length < windowSize) return [...envelope];

  const result: number[] = [];
  const halfWindow = Math.floor(windowSize / 2);

  for (let i = 0; i < envelope.length; i++) {
    const start = Math.max(0, i - halfWindow);
    const end = Math.min(envelope.length, i + halfWindow + 1);
    const sum = envelope.slice(start, end).reduce((a, b) => a + b, 0);
    result.push(sum / (end - start));
  }

  return result;
}

/**
 * Find voiced regions based on energy threshold
 */
function findVoicedRegions(
  envelope: number[],
  threshold: number,
  frameSamples: number,
  sampleRate: number,
  minSilenceDurationMs: number,
  minSegmentDurationMs: number
): { startMs: number; endMs: number }[] {
  const regions: { startMs: number; endMs: number }[] = [];
  const msPerFrame = (frameSamples / sampleRate) * 1000;
  const minSilenceFrames = Math.ceil(minSilenceDurationMs / msPerFrame);
  const minSegmentFrames = Math.ceil(minSegmentDurationMs / msPerFrame);

  let inVoiced = false;
  let startFrame = 0;
  let silenceCount = 0;

  for (let i = 0; i < envelope.length; i++) {
    const isVoiced = envelope[i] > threshold;

    if (isVoiced) {
      if (!inVoiced) {
        // Start of voiced region
        inVoiced = true;
        startFrame = i;
      }
      silenceCount = 0;
    } else {
      if (inVoiced) {
        silenceCount++;

        // Check if silence is long enough to end region
        if (silenceCount >= minSilenceFrames) {
          const endFrame = i - silenceCount;
          const duration = endFrame - startFrame;

          // Only add if segment is long enough
          if (duration >= minSegmentFrames) {
            regions.push({
              startMs: startFrame * msPerFrame,
              endMs: endFrame * msPerFrame,
            });
          }

          inVoiced = false;
          silenceCount = 0;
        }
      }
    }
  }

  // Handle final region
  if (inVoiced) {
    const endFrame = envelope.length - silenceCount;
    const duration = endFrame - startFrame;

    if (duration >= minSegmentFrames) {
      regions.push({
        startMs: startFrame * msPerFrame,
        endMs: endFrame * msPerFrame,
      });
    }
  }

  return regions;
}

// ═══════════════════════════════════════════════════════════════════════════
// FALLBACK SEGMENTATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Divide audio into equal segments
 * Fallback when silence detection doesn't work well
 */
function equalDivision(
  samples: Float32Array,
  sampleRate: number,
  numSegments: number
): AudioSegment[] {
  if (numSegments <= 0) return [];

  const totalMs = (samples.length / sampleRate) * 1000;
  const segmentMs = totalMs / numSegments;
  const segments: AudioSegment[] = [];

  for (let i = 0; i < numSegments; i++) {
    const startMs = i * segmentMs;
    const endMs = (i + 1) * segmentMs;
    const startSample = Math.round((startMs / 1000) * sampleRate);
    const endSample = Math.round((endMs / 1000) * sampleRate);

    segments.push({
      startMs,
      endMs,
      samples: samples.slice(startSample, endSample),
      sampleRate,
    });
  }

  return segments;
}

/**
 * Merge the shortest segment with its neighbor
 * Used when we have one extra segment (likely a breath)
 */
function mergeShortestSegment(
  segments: AudioSegment[],
  targetCount: number
): AudioSegment[] {
  if (segments.length <= targetCount) return segments;

  const result = [...segments];

  while (result.length > targetCount) {
    // Find shortest segment
    let shortestIdx = 0;
    let shortestDuration = Infinity;

    for (let i = 0; i < result.length; i++) {
      const duration = result[i].endMs - result[i].startMs;
      if (duration < shortestDuration) {
        shortestDuration = duration;
        shortestIdx = i;
      }
    }

    // Merge with neighbor (prefer merging with previous if not first)
    if (shortestIdx > 0) {
      // Merge with previous
      const prev = result[shortestIdx - 1];
      const curr = result[shortestIdx];

      result[shortestIdx - 1] = {
        startMs: prev.startMs,
        endMs: curr.endMs,
        samples: concatenateSamples(prev.samples, curr.samples),
        sampleRate: prev.sampleRate,
      };

      result.splice(shortestIdx, 1);
    } else if (shortestIdx < result.length - 1) {
      // Merge with next
      const curr = result[shortestIdx];
      const next = result[shortestIdx + 1];

      result[shortestIdx] = {
        startMs: curr.startMs,
        endMs: next.endMs,
        samples: concatenateSamples(curr.samples, next.samples),
        sampleRate: curr.sampleRate,
      };

      result.splice(shortestIdx + 1, 1);
    }
  }

  return result;
}

/**
 * Concatenate two Float32Arrays
 */
function concatenateSamples(a: Float32Array, b: Float32Array): Float32Array {
  const result = new Float32Array(a.length + b.length);
  result.set(a);
  result.set(b, a.length);
  return result;
}

// ═══════════════════════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Trim silence from start and end of audio
 */
export function trimSilence(
  samples: Float32Array,
  sampleRate: number,
  threshold: number = 0.01
): { samples: Float32Array; trimmedStartMs: number; trimmedEndMs: number } {
  // Find first sample above threshold
  let start = 0;
  for (let i = 0; i < samples.length; i++) {
    if (Math.abs(samples[i]) > threshold) {
      start = Math.max(0, i - Math.round(0.01 * sampleRate)); // 10ms buffer
      break;
    }
  }

  // Find last sample above threshold
  let end = samples.length;
  for (let i = samples.length - 1; i >= 0; i--) {
    if (Math.abs(samples[i]) > threshold) {
      end = Math.min(samples.length, i + Math.round(0.01 * sampleRate)); // 10ms buffer
      break;
    }
  }

  return {
    samples: samples.slice(start, end),
    trimmedStartMs: (start / sampleRate) * 1000,
    trimmedEndMs: ((samples.length - end) / sampleRate) * 1000,
  };
}

/**
 * Get audio duration in milliseconds
 */
export function getAudioDurationMs(samples: Float32Array, sampleRate: number): number {
  return (samples.length / sampleRate) * 1000;
}
