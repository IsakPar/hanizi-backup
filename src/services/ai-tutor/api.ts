/**
 * AI Tutor API Client
 *
 * Handles communication with the backend AI Tutor endpoints.
 */

import { getAuthToken } from '../auth/storage';
import type {
  TutorLesson,
  GenerateLessonRequest,
  GenerateLessonResponse,
  StarterLessonResponse,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════

const API_BASE_URL = __DEV__
  ? 'http://localhost:8787'
  : 'https://hanzimaster-backend-v2.isak-parild.workers.dev';

const ENDPOINTS = {
  generate: '/v1/ai-tutor/generate',
  starter: '/v1/ai-tutor/starter',
  health: '/v1/ai-tutor/health',
};

// ═══════════════════════════════════════════════════════════════════════════
// API FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Generate a personalized AI lesson
 * Only call this after user has completed 5+ starter lessons
 */
export async function generateLesson(
  request: GenerateLessonRequest
): Promise<TutorLesson> {
  const token = await getAuthToken();

  const response = await fetch(`${API_BASE_URL}${ENDPOINTS.generate}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new AITutorAPIError(
      errorData.message || errorData.error || `API error: ${response.status}`,
      response.status,
      errorData
    );
  }

  const data: GenerateLessonResponse = await response.json();

  if (!data.success || !data.lesson) {
    throw new AITutorAPIError(
      data.error || data.message || 'Failed to generate lesson',
      response.status
    );
  }

  return data.lesson;
}

/**
 * Get a starter lesson for users who haven't unlocked real AI yet
 * Backend tracks which starters the user has seen and picks a fresh one
 */
export async function getStarterLesson(
  hskLevel: number,
  seenLessonIds: string[] = []
): Promise<StarterLessonResponse> {
  const token = await getAuthToken();

  const response = await fetch(
    `${API_BASE_URL}${ENDPOINTS.starter}/${hskLevel}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify({ seenLessonIds }),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new AITutorAPIError(
      errorData.message || errorData.error || `API error: ${response.status}`,
      response.status,
      errorData
    );
  }

  const data: StarterLessonResponse = await response.json();

  if (!data.success) {
    throw new AITutorAPIError(
      data.error || 'Failed to get starter lesson',
      response.status
    );
  }

  return data;
}

/**
 * Check AI Tutor service health
 */
export async function checkHealth(): Promise<{
  status: 'healthy' | 'degraded';
  checks: Record<string, boolean>;
}> {
  const response = await fetch(`${API_BASE_URL}${ENDPOINTS.health}`);

  if (!response.ok) {
    throw new AITutorAPIError('Health check failed', response.status);
  }

  return response.json();
}

// ═══════════════════════════════════════════════════════════════════════════
// ERROR CLASS
// ═══════════════════════════════════════════════════════════════════════════

export class AITutorAPIError extends Error {
  public statusCode: number;
  public details?: unknown;

  constructor(message: string, statusCode: number, details?: unknown) {
    super(message);
    this.name = 'AITutorAPIError';
    this.statusCode = statusCode;
    this.details = details;
  }

  get isRateLimited(): boolean {
    return this.statusCode === 429;
  }

  get isServerError(): boolean {
    return this.statusCode >= 500;
  }

  get isAuthError(): boolean {
    return this.statusCode === 401 || this.statusCode === 403;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// RETRY LOGIC
// ═══════════════════════════════════════════════════════════════════════════

interface RetryOptions {
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
}

/**
 * Retry wrapper for API calls with exponential backoff
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const { maxRetries = 3, baseDelayMs = 1000, maxDelayMs = 10000 } = options;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      // Don't retry auth errors or client errors (4xx except 429)
      if (error instanceof AITutorAPIError) {
        if (error.isAuthError) throw error;
        if (error.statusCode >= 400 && error.statusCode < 500 && !error.isRateLimited) {
          throw error;
        }
      }

      // Last attempt, throw
      if (attempt === maxRetries) break;

      // Calculate delay with exponential backoff
      const delay = Math.min(baseDelayMs * Math.pow(2, attempt), maxDelayMs);
      
      if (__DEV__) {
        console.log(`[AITutor API] Retry ${attempt + 1}/${maxRetries} after ${delay}ms`);
      }

      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}
