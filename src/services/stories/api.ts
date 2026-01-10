/**
 * Stories API Client
 */

import { getAuthToken } from '../auth/storage';
import type {
  ShowcaseResponse,
  StoryCatalogItem,
  StoryBundle,
  ValidateResponse,
  DownloadResponse,
} from './types';

// ============================================================================
// CONFIGURATION
// ============================================================================

const API_BASE_URL = __DEV__
  ? 'http://localhost:8787'
  : 'https://hanzimaster-backend-v2.isak-parild.workers.dev';

// ============================================================================
// CATALOG ENDPOINTS
// ============================================================================

/**
 * Get showcase sections for Stories home screen
 */
export async function getShowcase(hskLevel?: number): Promise<ShowcaseResponse> {
  const url = new URL(`${API_BASE_URL}/v1/mobile/stories/showcase`);
  if (hskLevel) {
    url.searchParams.set('hskLevel', hskLevel.toString());
  }

  const response = await fetch(url.toString());

  if (!response.ok) {
    throw new StoriesAPIError('Failed to load showcase', response.status);
  }

  return response.json();
}

/**
 * Get stories catalog with filters
 */
export async function getCatalog(options: {
  hskLevel?: number;
  topic?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  limit?: number;
  offset?: number;
} = {}): Promise<{ stories: StoryCatalogItem[]; hasMore: boolean }> {
  const url = new URL(`${API_BASE_URL}/v1/mobile/stories`);
  
  if (options.hskLevel) url.searchParams.set('hsk_level', options.hskLevel.toString());
  if (options.topic) url.searchParams.set('topic', options.topic);
  if (options.difficulty) url.searchParams.set('difficulty', options.difficulty);
  if (options.limit) url.searchParams.set('limit', options.limit.toString());
  if (options.offset) url.searchParams.set('offset', options.offset.toString());

  const response = await fetch(url.toString());

  if (!response.ok) {
    throw new StoriesAPIError('Failed to load catalog', response.status);
  }

  const data = await response.json();
  return { stories: data.stories, hasMore: data.hasMore };
}

// ============================================================================
// DOWNLOAD & VALIDATION
// ============================================================================

/**
 * Download full story bundle for offline use
 */
export async function downloadStory(storyId: string): Promise<StoryBundle> {
  const response = await fetch(`${API_BASE_URL}/v1/mobile/stories/${storyId}/download`);

  if (!response.ok) {
    if (response.status === 404) {
      throw new StoriesAPIError('Story not found', 404);
    }
    if (response.status === 403) {
      throw new StoriesAPIError('Story not available', 403);
    }
    throw new StoriesAPIError('Download failed', response.status);
  }

  const data: DownloadResponse = await response.json();
  return data.story;
}

/**
 * Validate story access (30-day fair use check)
 */
export async function validateStory(storyId: string): Promise<ValidateResponse> {
  const response = await fetch(`${API_BASE_URL}/v1/mobile/stories/${storyId}/validate`);

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    return {
      valid: false,
      reason: data.reason || 'error',
    };
  }

  return response.json();
}

// ============================================================================
// EVENTS (Tracking)
// ============================================================================

/**
 * Track story listen start
 */
export async function trackListen(storyId: string, source?: string): Promise<void> {
  const token = await getAuthToken();

  await fetch(`${API_BASE_URL}/v1/mobile/stories/${storyId}/listen`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify({ source }),
  }).catch(() => {
    // Silent fail - tracking is not critical
  });
}

/**
 * Track story completion
 */
export async function trackComplete(storyId: string, durationSeconds?: number): Promise<void> {
  const token = await getAuthToken();

  await fetch(`${API_BASE_URL}/v1/mobile/stories/${storyId}/complete`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify({ durationSeconds }),
  }).catch(() => {
    // Silent fail - tracking is not critical
  });
}

// ============================================================================
// AUDIO URL HELPER
// ============================================================================

/**
 * Get audio URL for a sentence
 */
export function getAudioUrl(storyId: string, sentenceId: string): string {
  return `${API_BASE_URL}/v1/mobile/stories/${storyId}/audio/${sentenceId}`;
}

/**
 * Get cover image URL
 */
export function getCoverUrl(storyId: string): string {
  return `${API_BASE_URL}/v1/mobile/stories/${storyId}/cover`;
}

// ============================================================================
// ERROR CLASS
// ============================================================================

export class StoriesAPIError extends Error {
  public statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'StoriesAPIError';
    this.statusCode = statusCode;
  }
}
