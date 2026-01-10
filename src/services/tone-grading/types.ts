/**
 * Tone Grading Service - Type Definitions
 *
 * 100% on-device Mandarin tone analysis
 */

// ═══════════════════════════════════════════════════════════════════════════
// CORE TYPES
// ═══════════════════════════════════════════════════════════════════════════

export type ToneNumber = 1 | 2 | 3 | 4 | 5;
export type Grade = 'excellent' | 'good' | 'fair' | 'poor';
export type SegmentationConfidence = 'high' | 'medium' | 'low';

// ═══════════════════════════════════════════════════════════════════════════
// AUDIO PROCESSING
// ═══════════════════════════════════════════════════════════════════════════

export interface AudioSegment {
  startMs: number;
  endMs: number;
  samples: Float32Array;
  sampleRate: number;
}

export interface PitchFrame {
  timeMs: number;
  frequency: number | null;  // null = unvoiced
  confidence: number;
}

export interface PitchContour {
  frames: PitchFrame[];
  meanPitch: number;
  normalizedSemitones: number[];
}

// ═══════════════════════════════════════════════════════════════════════════
// TONE TEMPLATES
// ═══════════════════════════════════════════════════════════════════════════

export interface ToneTemplate {
  tone: ToneNumber;
  contours: number[][];              // Multiple variants per tone
  expectedDurationRatio: number;     // Relative to average syllable
}

export interface ToneTemplates {
  [key: number]: ToneTemplate;
}

// ═══════════════════════════════════════════════════════════════════════════
// DETECTION & SCORING
// ═══════════════════════════════════════════════════════════════════════════

export interface ToneDetectionResult {
  detectedTone: ToneNumber;
  confidence: number;                // 0-1, how sure we are
  distances: Record<ToneNumber, number>;
  bestVariantIndex: number;
}

export interface SandhiRule {
  pattern: string;                   // e.g., "3-3"
  acceptableTones: ToneNumber[][];   // Per position
}

// ═══════════════════════════════════════════════════════════════════════════
// GRADING RESULTS
// ═══════════════════════════════════════════════════════════════════════════

export interface SyllableResult {
  character: string;
  pinyin: string;
  expectedTone: ToneNumber;
  detectedTone: ToneNumber;
  score: number;                     // 0-100
  grade: Grade;
  confidence: number;
  userContour: number[];             // For visualization
  referenceContour: number[];
  feedback: string;
  durationMs: number;
}

export interface ToneGradingResult {
  overallScore: number;
  overallGrade: Grade;
  syllables: SyllableResult[];
  summary: string;                   // e.g., "3/5 tones correct"
  segmentationConfidence: SegmentationConfidence;
  warning?: string;
  processingTimeMs: number;
}

// ═══════════════════════════════════════════════════════════════════════════
// REFERENCE CONTOURS
// ═══════════════════════════════════════════════════════════════════════════

export interface WordContour {
  character: string;
  pinyin: string;
  tone: ToneNumber;
  contour: number[];
  durationMs: number;
}

export interface ContourData {
  version: string;
  characters: Record<string, WordContour>;
}

// ═══════════════════════════════════════════════════════════════════════════
// SERVICE API
// ═══════════════════════════════════════════════════════════════════════════

export interface GradeSyllableParams {
  audioUri: string;
  character: string;
  expectedTone: ToneNumber;
  pinyin?: string;
}

export interface GradeWordParams {
  audioUri: string;
  characters: string;                // e.g., "你好"
  pinyinWithTones: string[];         // e.g., ["nǐ", "hǎo"]
}

export interface GradeSentenceParams {
  audioUri: string;
  characters: string;                // e.g., "你好吗"
  pinyinWithTones: string[];         // e.g., ["nǐ", "hǎo", "ma"]
}

// ═══════════════════════════════════════════════════════════════════════════
// INTERNAL PROCESSING
// ═══════════════════════════════════════════════════════════════════════════

export interface SegmentationResult {
  segments: AudioSegment[];
  confidence: SegmentationConfidence;
  warning?: string;
}

export interface DTWResult {
  distance: number;
  path: [number, number][];
  normalizedDistance: number;
}
