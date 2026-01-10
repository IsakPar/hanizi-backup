/**
 * Main Tone Grader
 *
 * Orchestrates the full tone grading pipeline:
 * Audio → Segmentation → Pitch Extraction → Detection → Scoring
 */

import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import type {
  ToneNumber,
  SyllableResult,
  ToneGradingResult,
  GradeSyllableParams,
  GradeWordParams,
  GradeSentenceParams,
  AudioSegment,
} from './types';
import { segmentAudio, trimSilence, getAudioDurationMs } from './segmenter';
import { detectTone, getUserContour, getReferenceContour } from './tone-detector';
import {
  calculateSyllableScore,
  scoreToGrade,
  generateFeedback,
  generateSummary,
  calculateOverallScore,
  calculateOverallGrade,
  getConfusionTip,
  scoreWithSandhi,
} from './scorer';
import { applySandhiRules } from './templates';

// ═══════════════════════════════════════════════════════════════════════════
// AUDIO LOADING
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Load audio file and convert to samples
 * Note: This is a simplified implementation. In production,
 * you may need to use a native module for WAV decoding.
 */
async function loadAudioSamples(
  audioUri: string
): Promise<{ samples: Float32Array; sampleRate: number }> {
  // For now, we'll use a basic approach with expo-av
  // In a real implementation, you'd want to use a native audio decoder
  // or process WAV files directly

  try {
    // Read the file as base64
    const fileInfo = await FileSystem.getInfoAsync(audioUri);

    if (!fileInfo.exists) {
      throw new Error(`Audio file not found: ${audioUri}`);
    }

    // For PCM/WAV files, we can decode directly
    // For compressed formats (m4a, mp3), we need native decoding
    const base64 = await FileSystem.readAsStringAsync(audioUri, {
      encoding: 'base64',
    });

    // Decode WAV header and extract PCM samples
    const { samples, sampleRate } = decodeWavBase64(base64);

    return { samples, sampleRate };
  } catch (error) {
    if (__DEV__) {
      console.error('[ToneGrader] Error loading audio:', error);
    }
    throw new Error(`Failed to load audio: ${error}`);
  }
}

/**
 * Base64 decode that works in React Native
 * Using manual implementation since atob() is not available
 */
function base64ToBytes(base64: string): Uint8Array {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = new Uint8Array(256);
  for (let i = 0; i < chars.length; i++) {
    lookup[chars.charCodeAt(i)] = i;
  }

  // Remove padding
  let len = base64.length;
  if (base64[len - 1] === '=') len--;
  if (base64[len - 1] === '=') len--;

  const bytes = new Uint8Array((len * 3) >> 2);
  let p = 0;

  for (let i = 0; i < len; ) {
    const c1 = lookup[base64.charCodeAt(i++)];
    const c2 = lookup[base64.charCodeAt(i++)];
    const c3 = lookup[base64.charCodeAt(i++)];
    const c4 = lookup[base64.charCodeAt(i++)];

    bytes[p++] = (c1 << 2) | (c2 >> 4);
    if (p < bytes.length) bytes[p++] = ((c2 & 15) << 4) | (c3 >> 2);
    if (p < bytes.length) bytes[p++] = ((c3 & 3) << 6) | c4;
  }

  return bytes;
}

/**
 * Decode WAV file from base64
 * Supports 16-bit and 8-bit PCM WAV files
 */
function decodeWavBase64(base64: string): { samples: Float32Array; sampleRate: number } {
  // Convert base64 to byte array using React Native compatible method
  const bytes = base64ToBytes(base64);

  // Parse WAV header
  const view = new DataView(bytes.buffer);

  // Verify RIFF header
  const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  if (riff !== 'RIFF') {
    throw new Error('Not a valid WAV file (missing RIFF header)');
  }

  // Verify WAVE format
  const wave = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  if (wave !== 'WAVE') {
    throw new Error('Not a valid WAV file (missing WAVE format)');
  }

  // Find fmt chunk
  let offset = 12;
  let sampleRate = 44100;
  let bitsPerSample = 16;
  let numChannels = 1;

  while (offset < bytes.length - 8) {
    const chunkId = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3]
    );
    const chunkSize = view.getUint32(offset + 4, true);

    if (chunkId === 'fmt ') {
      // const audioFormat = view.getUint16(offset + 8, true);
      numChannels = view.getUint16(offset + 10, true);
      sampleRate = view.getUint32(offset + 12, true);
      // const byteRate = view.getUint32(offset + 16, true);
      // const blockAlign = view.getUint16(offset + 20, true);
      bitsPerSample = view.getUint16(offset + 22, true);
    }

    if (chunkId === 'data') {
      // Found data chunk - extract samples
      const dataStart = offset + 8;
      const dataEnd = dataStart + chunkSize;

      // Convert to Float32Array
      const bytesPerSample = bitsPerSample / 8;
      const numSamples = Math.floor(chunkSize / (bytesPerSample * numChannels));
      const samples = new Float32Array(numSamples);

      for (let i = 0; i < numSamples; i++) {
        // For stereo, average the channels
        let sum = 0;
        for (let ch = 0; ch < numChannels; ch++) {
          const sampleOffset = dataStart + i * numChannels * bytesPerSample + ch * bytesPerSample;

          if (bitsPerSample === 16) {
            // 16-bit signed integer
            const value = view.getInt16(sampleOffset, true);
            sum += value / 32768; // Normalize to -1 to 1
          } else if (bitsPerSample === 8) {
            // 8-bit unsigned
            const value = bytes[sampleOffset];
            sum += (value - 128) / 128;
          }
        }
        samples[i] = sum / numChannels;
      }

      return { samples, sampleRate };
    }

    offset += 8 + chunkSize;
  }

  throw new Error('No data chunk found in WAV file');
}

// ═══════════════════════════════════════════════════════════════════════════
// PINYIN PARSING
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Extract tone number from pinyin string
 * Supports both tone marks (ā, á, ǎ, à) and numbered pinyin (ma1, ma2)
 */
function extractToneFromPinyin(pinyin: string): ToneNumber {
  // Check for numbered tone at end
  const lastChar = pinyin.slice(-1);
  if (/[1-5]/.test(lastChar)) {
    return parseInt(lastChar, 10) as ToneNumber;
  }

  // Check for tone marks
  const toneMarks: Record<string, ToneNumber> = {
    // a
    'ā': 1, 'á': 2, 'ǎ': 3, 'à': 4,
    // e
    'ē': 1, 'é': 2, 'ě': 3, 'è': 4,
    // i
    'ī': 1, 'í': 2, 'ǐ': 3, 'ì': 4,
    // o
    'ō': 1, 'ó': 2, 'ǒ': 3, 'ò': 4,
    // u
    'ū': 1, 'ú': 2, 'ǔ': 3, 'ù': 4,
    // ü
    'ǖ': 1, 'ǘ': 2, 'ǚ': 3, 'ǜ': 4,
  };

  for (const char of pinyin) {
    if (char in toneMarks) {
      return toneMarks[char];
    }
  }

  // Default to neutral tone if no tone found
  return 5;
}

/**
 * Parse pinyin array into tone numbers
 */
function parsePinyinTones(pinyinArray: string[]): ToneNumber[] {
  return pinyinArray.map(extractToneFromPinyin);
}

// ═══════════════════════════════════════════════════════════════════════════
// GRADING FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Grade a single syllable
 */
export async function gradeSyllable(
  params: GradeSyllableParams
): Promise<SyllableResult> {
  const startTime = Date.now();

  const { audioUri, character, expectedTone, pinyin = '' } = params;

  // Load audio
  const { samples, sampleRate } = await loadAudioSamples(audioUri);

  // Trim silence
  const { samples: trimmed } = trimSilence(samples, sampleRate);

  // Create single segment
  const segment: AudioSegment = {
    startMs: 0,
    endMs: getAudioDurationMs(trimmed, sampleRate),
    samples: trimmed,
    sampleRate,
  };

  // Detect tone
  const detection = detectTone(segment);

  // Calculate score
  const { score } = calculateSyllableScore(detection, expectedTone);
  const grade = scoreToGrade(score);

  // Generate feedback
  let feedback = generateFeedback(expectedTone, detection.detectedTone, score, detection.confidence);

  // Add confusion tip if applicable
  if (expectedTone !== detection.detectedTone) {
    const tip = getConfusionTip(expectedTone, detection.detectedTone);
    if (tip) {
      feedback = `${feedback} ${tip}`;
    }
  }

  // Get contours for visualization
  const userContour = getUserContour(segment);
  const referenceContour = getReferenceContour(expectedTone, detection.bestVariantIndex);

  return {
    character,
    pinyin,
    expectedTone,
    detectedTone: detection.detectedTone,
    score,
    grade,
    confidence: detection.confidence,
    userContour,
    referenceContour,
    feedback,
    durationMs: segment.endMs - segment.startMs,
  };
}

/**
 * Grade a word (multi-syllable)
 */
export async function gradeWord(
  params: GradeWordParams
): Promise<ToneGradingResult> {
  const startTime = Date.now();

  const { audioUri, characters, pinyinWithTones } = params;

  // Parse characters and tones
  const charArray = Array.from(characters);
  const expectedTones = parsePinyinTones(pinyinWithTones);

  if (charArray.length !== expectedTones.length) {
    throw new Error(`Character count (${charArray.length}) doesn't match pinyin count (${expectedTones.length})`);
  }

  // Load audio
  const { samples, sampleRate } = await loadAudioSamples(audioUri);

  // Trim silence
  const { samples: trimmed } = trimSilence(samples, sampleRate);

  // Segment audio
  const segmentation = segmentAudio(trimmed, sampleRate, charArray.length);

  // Get sandhi rules
  const acceptableTones = applySandhiRules(charArray, expectedTones);

  // Process each segment
  const syllableResults: SyllableResult[] = [];

  for (let i = 0; i < segmentation.segments.length; i++) {
    const segment = segmentation.segments[i];
    const char = charArray[i];
    const pinyin = pinyinWithTones[i];
    const expected = expectedTones[i];
    const acceptable = acceptableTones[i];

    // Detect tone
    const detection = detectTone(segment);

    // Calculate score with sandhi
    const { score, adjustedExpectedTone } = calculateSyllableScore(detection, expected, acceptable);
    const grade = scoreToGrade(score);

    // Generate feedback
    let feedback = generateFeedback(adjustedExpectedTone, detection.detectedTone, score, detection.confidence);

    if (adjustedExpectedTone !== detection.detectedTone) {
      const tip = getConfusionTip(adjustedExpectedTone, detection.detectedTone);
      if (tip) {
        feedback = `${feedback} ${tip}`;
      }
    }

    // Get contours
    const userContour = getUserContour(segment);
    const referenceContour = getReferenceContour(adjustedExpectedTone, detection.bestVariantIndex);

    syllableResults.push({
      character: char,
      pinyin,
      expectedTone: expected,
      detectedTone: detection.detectedTone,
      score,
      grade,
      confidence: detection.confidence,
      userContour,
      referenceContour,
      feedback,
      durationMs: segment.endMs - segment.startMs,
    });
  }

  return {
    overallScore: calculateOverallScore(syllableResults),
    overallGrade: calculateOverallGrade(syllableResults),
    syllables: syllableResults,
    summary: generateSummary(syllableResults),
    segmentationConfidence: segmentation.confidence,
    warning: segmentation.warning,
    processingTimeMs: Date.now() - startTime,
  };
}

/**
 * Grade a full sentence
 */
export async function gradeSentence(
  params: GradeSentenceParams
): Promise<ToneGradingResult> {
  // Sentence grading uses the same logic as word grading
  // The segmentation algorithm handles longer utterances
  return gradeWord(params);
}

// ═══════════════════════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Validate audio file exists and is readable
 */
export async function validateAudioFile(audioUri: string): Promise<boolean> {
  try {
    const info = await FileSystem.getInfoAsync(audioUri);
    return info.exists;
  } catch {
    return false;
  }
}

/**
 * Get audio duration without full processing
 */
export async function getAudioDuration(audioUri: string): Promise<number> {
  try {
    const { samples, sampleRate } = await loadAudioSamples(audioUri);
    return getAudioDurationMs(samples, sampleRate);
  } catch {
    return 0;
  }
}
