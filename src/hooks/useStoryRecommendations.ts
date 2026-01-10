/**
 * useStoryRecommendations
 * 
 * Hook for fetching personalized story recommendations based on
 * the user's actual vocabulary from the Smart Layer.
 */

import { useState, useEffect, useCallback } from 'react';
import { useMetrics } from '../context/MetricsContext';

// ============================================================================
// TYPES
// ============================================================================

export interface UnknownWord {
  wordId: string;
  hanzi: string;
}

export interface RecommendedStory {
  type: 'story' | 'audiobook';
  id: string;
  title: string;
  hskLevel: number;
  comprehension: number; // 0.0 - 1.0
  totalTokens: number;
  unknownWords: UnknownWord[];
  unknownCount: number;
}

export interface RecommendationTier {
  label: string;
  description: string;
  emoji: string;
  range: [number, number];
  items: RecommendedStory[];
}

export interface Recommendations {
  comfort: RecommendationTier;   // 95%+ comprehension
  challenge: RecommendationTier; // 85-94%
  stretch: RecommendationTier;   // 75-84%
}

export interface UseStoryRecommendationsResult {
  recommendations: Recommendations | null;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  knownWordCount: number;
}

// ============================================================================
// CONFIGURATION
// ============================================================================

const VALIDATOR_URL = __DEV__
  ? 'http://localhost:8000'  // Local Python validator
  : 'https://vocab-validator.railway.app'; // Production URL

const MASTERY_THRESHOLD = 0.5; // Consider words "known" if mastery >= 50%

// ============================================================================
// HOOK
// ============================================================================

export function useStoryRecommendations(
  hskLevel: number = 1,
  contentType: 'story' | 'audiobook' | 'all' = 'story'
): UseStoryRecommendationsResult {
  const { metrics } = useMetrics();
  const [recommendations, setRecommendations] = useState<Recommendations | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [knownWordCount, setKnownWordCount] = useState(0);

  // Extract known word IDs from Smart Layer
  const getKnownWordIds = useCallback((): string[] => {
    if (!metrics?.words) return [];

    return Object.entries(metrics.words)
      .filter(([_, data]) => data.mastery >= MASTERY_THRESHOLD)
      .map(([id, _]) => id);
  }, [metrics]);

  // Fetch recommendations from validator
  const fetchRecommendations = useCallback(async () => {
    const knownIds = getKnownWordIds();
    
    // Skip if no known words (new user)
    if (knownIds.length === 0) {
      setRecommendations(null);
      setKnownWordCount(0);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${VALIDATOR_URL}/recommend/personalized`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          known_word_ids: knownIds,
          hsk_level: hskLevel,
          content_type: contentType,
          items_per_tier: 5,
          min_comprehension: 0.75,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `HTTP ${response.status}`);
      }

      const data = await response.json();
      
      setRecommendations({
        comfort: data.tiers.comfort,
        challenge: data.tiers.challenge,
        stretch: data.tiers.stretch,
      });
      setKnownWordCount(data.knownWordCount);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load recommendations';
      setError(message);
      
      if (__DEV__) {
        console.error('[useStoryRecommendations] Error:', err);
      }
    } finally {
      setIsLoading(false);
    }
  }, [getKnownWordIds, hskLevel, contentType]);

  // Fetch on mount and when dependencies change
  useEffect(() => {
    fetchRecommendations();
  }, [fetchRecommendations]);

  return {
    recommendations,
    isLoading,
    error,
    refresh: fetchRecommendations,
    knownWordCount,
  };
}

// ============================================================================
// HELPERS
// ============================================================================

/**
 * Format comprehension as percentage string
 */
export function formatComprehension(comprehension: number): string {
  return `${Math.round(comprehension * 100)}%`;
}

/**
 * Get tier color based on comprehension
 */
export function getTierColor(comprehension: number): string {
  if (comprehension >= 0.95) return '#22C55E'; // green
  if (comprehension >= 0.85) return '#EAB308'; // yellow
  return '#EF4444'; // red
}

/**
 * Get tier emoji based on comprehension
 */
export function getTierEmoji(comprehension: number): string {
  if (comprehension >= 0.95) return '🟢';
  if (comprehension >= 0.85) return '🟡';
  return '🔴';
}

/**
 * Get encouraging message based on comprehension
 */
export function getComprehensionMessage(comprehension: number, unknownCount: number): string {
  if (comprehension >= 0.95) {
    return unknownCount === 0 
      ? 'You know all the words!' 
      : `Just ${unknownCount} new word${unknownCount > 1 ? 's' : ''} to learn`;
  }
  if (comprehension >= 0.85) {
    return `${unknownCount} words to learn – perfect challenge!`;
  }
  return `${unknownCount} new words – use with dictionary`;
}
