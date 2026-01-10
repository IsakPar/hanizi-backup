/**
 * YIN Pitch Detection Algorithm
 *
 * Extracts fundamental frequency (F0) from audio samples.
 * Based on "YIN, a fundamental frequency estimator for speech and music"
 * by Alain de Cheveigné and Hideki Kawahara (2002)
 *
 * 100% JavaScript implementation - no native dependencies
 */

import type { PitchFrame, PitchContour } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════

const DEFAULT_CONFIG = {
  /** Minimum detectable frequency (Hz) - lowest expected human speech */
  minFrequency: 60,
  /** Maximum detectable frequency (Hz) - highest expected for tones */
  maxFrequency: 500,
  /** YIN threshold for pitch detection confidence */
  threshold: 0.15,
  /** Frame size in milliseconds */
  frameSizeMs: 20,
  /** Hop size in milliseconds (overlap) */
  hopSizeMs: 10,
};

export interface PitchExtractorConfig {
  minFrequency?: number;
  maxFrequency?: number;
  threshold?: number;
  frameSizeMs?: number;
  hopSizeMs?: number;
}

// ═══════════════════════════════════════════════════════════════════════════
// YIN ALGORITHM
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Extract pitch frames from audio samples
 *
 * @param samples - Audio samples (Float32Array, normalized -1 to 1)
 * @param sampleRate - Sample rate in Hz
 * @param config - Optional configuration overrides
 * @returns Array of pitch frames with frequency and confidence
 */
export function extractPitch(
  samples: Float32Array,
  sampleRate: number,
  config: PitchExtractorConfig = {}
): PitchFrame[] {
  const cfg = { ...DEFAULT_CONFIG, ...config };

  // Convert time-based config to samples
  const frameSize = Math.round((cfg.frameSizeMs / 1000) * sampleRate);
  const hopSize = Math.round((cfg.hopSizeMs / 1000) * sampleRate);

  // Lag bounds based on frequency range
  const minLag = Math.floor(sampleRate / cfg.maxFrequency);
  const maxLag = Math.ceil(sampleRate / cfg.minFrequency);

  const frames: PitchFrame[] = [];
  let frameStart = 0;
  let frameIndex = 0;

  while (frameStart + frameSize <= samples.length) {
    const frame = samples.slice(frameStart, frameStart + frameSize);
    const result = yinPitchDetect(frame, sampleRate, minLag, maxLag, cfg.threshold);

    frames.push({
      timeMs: (frameStart / sampleRate) * 1000,
      frequency: result.frequency,
      confidence: result.confidence,
    });

    frameStart += hopSize;
    frameIndex++;
  }

  return frames;
}

/**
 * YIN pitch detection for a single frame
 */
function yinPitchDetect(
  frame: Float32Array,
  sampleRate: number,
  minLag: number,
  maxLag: number,
  threshold: number
): { frequency: number | null; confidence: number } {
  const n = frame.length;

  // Ensure we have enough samples for the max lag
  if (n < maxLag * 2) {
    return { frequency: null, confidence: 0 };
  }

  // Step 1 & 2: Compute difference function
  const diff = computeDifferenceFunction(frame, maxLag);

  // Step 3: Cumulative mean normalized difference function
  const cmndf = computeCMNDF(diff);

  // Step 4: Absolute threshold
  let lag = findBestLag(cmndf, minLag, maxLag, threshold);

  if (lag === -1) {
    return { frequency: null, confidence: 0 };
  }

  // Step 5: Parabolic interpolation for sub-sample accuracy
  lag = parabolicInterpolation(cmndf, lag);

  // Convert lag to frequency
  const frequency = sampleRate / lag;
  const confidence = 1 - (cmndf[Math.round(lag)] ?? 1);

  return { frequency, confidence };
}

/**
 * Step 1 & 2: Compute the difference function
 * d_t(τ) = Σ (x_j - x_{j+τ})²
 */
function computeDifferenceFunction(frame: Float32Array, maxLag: number): Float32Array {
  const n = frame.length;
  const diff = new Float32Array(maxLag + 1);

  for (let tau = 0; tau <= maxLag; tau++) {
    let sum = 0;
    for (let j = 0; j < n - maxLag; j++) {
      const delta = frame[j] - frame[j + tau];
      sum += delta * delta;
    }
    diff[tau] = sum;
  }

  return diff;
}

/**
 * Step 3: Cumulative Mean Normalized Difference Function
 * d'_t(τ) = d_t(τ) / [(1/τ) * Σ d_t(j)]
 */
function computeCMNDF(diff: Float32Array): Float32Array {
  const cmndf = new Float32Array(diff.length);
  cmndf[0] = 1;

  let runningSum = 0;
  for (let tau = 1; tau < diff.length; tau++) {
    runningSum += diff[tau];
    cmndf[tau] = diff[tau] * tau / runningSum;
  }

  return cmndf;
}

/**
 * Step 4: Find the best lag (first dip below threshold)
 */
function findBestLag(
  cmndf: Float32Array,
  minLag: number,
  maxLag: number,
  threshold: number
): number {
  let bestLag = -1;
  let bestValue = Infinity;

  // Find first local minimum below threshold
  for (let tau = minLag; tau < maxLag && tau < cmndf.length - 1; tau++) {
    if (cmndf[tau] < threshold) {
      // Look for local minimum
      if (cmndf[tau] < cmndf[tau - 1] && cmndf[tau] <= cmndf[tau + 1]) {
        if (cmndf[tau] < bestValue) {
          bestValue = cmndf[tau];
          bestLag = tau;
        }
        // Return first good minimum (YIN strategy)
        return tau;
      }
    }
  }

  // If no threshold crossing, find global minimum
  if (bestLag === -1) {
    for (let tau = minLag; tau < maxLag && tau < cmndf.length; tau++) {
      if (cmndf[tau] < bestValue) {
        bestValue = cmndf[tau];
        bestLag = tau;
      }
    }
  }

  // Only return if confidence is reasonable
  return bestValue < 0.5 ? bestLag : -1;
}

/**
 * Step 5: Parabolic interpolation for sub-sample accuracy
 */
function parabolicInterpolation(cmndf: Float32Array, lag: number): number {
  if (lag <= 0 || lag >= cmndf.length - 1) {
    return lag;
  }

  const s0 = cmndf[lag - 1];
  const s1 = cmndf[lag];
  const s2 = cmndf[lag + 1];

  // Vertex of parabola through three points
  const adjustment = (s0 - s2) / (2 * (s0 - 2 * s1 + s2));

  // Clamp adjustment to reasonable range
  if (Math.abs(adjustment) > 1) {
    return lag;
  }

  return lag + adjustment;
}

// ═══════════════════════════════════════════════════════════════════════════
// CONTOUR EXTRACTION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Extract a complete pitch contour from audio
 * Includes normalization to semitones
 *
 * @param samples - Audio samples
 * @param sampleRate - Sample rate in Hz
 * @param config - Optional configuration
 * @returns Pitch contour with normalized semitone values
 */
export function extractPitchContour(
  samples: Float32Array,
  sampleRate: number,
  config: PitchExtractorConfig = {}
): PitchContour {
  const frames = extractPitch(samples, sampleRate, config);

  // Filter out unvoiced frames and low confidence
  const voicedFrames = frames.filter(
    f => f.frequency !== null && f.confidence > 0.5
  );

  if (voicedFrames.length === 0) {
    return {
      frames,
      meanPitch: 0,
      normalizedSemitones: [],
    };
  }

  // Calculate mean pitch for normalization
  const frequencies = voicedFrames.map(f => f.frequency!);
  const meanPitch = frequencies.reduce((a, b) => a + b, 0) / frequencies.length;

  // Convert to semitones relative to mean (speaker normalization)
  const normalizedSemitones = frequencies.map(f =>
    hzToSemitones(f, meanPitch)
  );

  return {
    frames,
    meanPitch,
    normalizedSemitones,
  };
}

/**
 * Convert frequency in Hz to semitones relative to a reference
 */
export function hzToSemitones(frequency: number, reference: number): number {
  if (frequency <= 0 || reference <= 0) return 0;
  return 12 * Math.log2(frequency / reference);
}

/**
 * Convert semitones to frequency in Hz
 */
export function semitonesToHz(semitones: number, reference: number): number {
  return reference * Math.pow(2, semitones / 12);
}

// ═══════════════════════════════════════════════════════════════════════════
// POST-PROCESSING
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Smooth a pitch contour using median filter
 * Removes octave jumps and noise
 */
export function smoothContour(
  contour: number[],
  windowSize: number = 3
): number[] {
  if (contour.length < windowSize) return [...contour];

  const result: number[] = [];
  const halfWindow = Math.floor(windowSize / 2);

  for (let i = 0; i < contour.length; i++) {
    const start = Math.max(0, i - halfWindow);
    const end = Math.min(contour.length, i + halfWindow + 1);
    const window = contour.slice(start, end).sort((a, b) => a - b);
    result.push(window[Math.floor(window.length / 2)]);
  }

  return result;
}

/**
 * Interpolate missing values in a contour
 */
export function interpolateContour(frames: PitchFrame[]): number[] {
  const result: number[] = [];
  const frequencies = frames.map(f => f.frequency);

  for (let i = 0; i < frequencies.length; i++) {
    if (frequencies[i] !== null) {
      result.push(frequencies[i]!);
    } else {
      // Find nearest voiced frames
      let prev = i - 1;
      let next = i + 1;

      while (prev >= 0 && frequencies[prev] === null) prev--;
      while (next < frequencies.length && frequencies[next] === null) next++;

      if (prev >= 0 && next < frequencies.length) {
        // Linear interpolation
        const ratio = (i - prev) / (next - prev);
        result.push(frequencies[prev]! * (1 - ratio) + frequencies[next]! * ratio);
      } else if (prev >= 0) {
        result.push(frequencies[prev]!);
      } else if (next < frequencies.length) {
        result.push(frequencies[next]!);
      } else {
        result.push(0);
      }
    }
  }

  return result;
}

/**
 * Remove octave errors from a frequency contour
 * Octave jumps often occur due to pitch detection errors
 */
export function removeOctaveErrors(
  frequencies: number[],
  maxJumpSemitones: number = 6
): number[] {
  if (frequencies.length < 2) return [...frequencies];

  const result = [frequencies[0]];

  for (let i = 1; i < frequencies.length; i++) {
    const prev = result[i - 1];
    let curr = frequencies[i];

    if (prev > 0 && curr > 0) {
      const semitones = 12 * Math.log2(curr / prev);

      // Check for octave jump
      if (Math.abs(semitones) > maxJumpSemitones) {
        // Try octave correction
        if (semitones > 0) {
          // Jumped up - try halving
          while (12 * Math.log2(curr / prev) > maxJumpSemitones && curr > prev / 2) {
            curr /= 2;
          }
        } else {
          // Jumped down - try doubling
          while (12 * Math.log2(curr / prev) < -maxJumpSemitones && curr < prev * 2) {
            curr *= 2;
          }
        }
      }
    }

    result.push(curr);
  }

  return result;
}
