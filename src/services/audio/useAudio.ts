/**
 * useAudio - React hook for audio playback
 *
 * Wraps AudioService for easy use in components.
 */

import { useState, useEffect, useCallback } from 'react';
import { AudioService, PlaybackState } from './AudioService';

// ═══════════════════════════════════════════════════════════════════════════
// HOOK
// ═══════════════════════════════════════════════════════════════════════════

interface UseAudioOptions {
  hskLevel?: number;
  version?: string;
}

interface UseAudioReturn {
  isPlaying: boolean;
  isLoading: boolean;
  error: string | null;
  play: (url: string) => Promise<void>;
  playVocab: (hanzi: string) => Promise<void>;
  playFromPath: (audioPath: string) => Promise<void>;
  stop: () => Promise<void>;
}

export function useAudio(options: UseAudioOptions = {}): UseAudioReturn {
  const { hskLevel = 1, version = '0.6.2' } = options;

  const [state, setState] = useState<PlaybackState>({
    isPlaying: false,
    isLoading: false,
    error: null,
  });

  // Subscribe to AudioService state changes
  useEffect(() => {
    const unsubscribe = AudioService.subscribe(setState);
    return unsubscribe;
  }, []);

  // Play from full URL
  const play = useCallback(async (url: string) => {
    await AudioService.play(url);
  }, []);

  // Play vocabulary by hanzi character
  const playVocab = useCallback(async (hanzi: string) => {
    await AudioService.playVocab(hanzi, hskLevel, version);
  }, [hskLevel, version]);

  // Play from audioFile path (e.g., "audio/vocab/你.mp3")
  const playFromPath = useCallback(async (audioPath: string) => {
    await AudioService.playFromPath(audioPath, hskLevel, version);
  }, [hskLevel, version]);

  // Stop playback
  const stop = useCallback(async () => {
    await AudioService.stop();
  }, []);

  return {
    isPlaying: state.isPlaying,
    isLoading: state.isLoading,
    error: state.error,
    play,
    playVocab,
    playFromPath,
    stop,
  };
}
