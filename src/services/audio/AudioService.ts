/**
 * AudioService - Centralized audio playback manager
 *
 * Singleton service using expo-av for:
 * - Playing vocabulary pronunciation
 * - Playing lesson audio
 * - Managing audio lifecycle (load, play, stop, unload)
 */

import { Audio, AVPlaybackStatus } from 'expo-av';

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

export interface PlaybackState {
  isPlaying: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface PreloadResult {
  successful: number;
  failed: number;
  failedUrls: string[];
  totalTimeMs: number;
}

type PlaybackCallback = (state: PlaybackState) => void;
type PreloadProgressCallback = (loaded: number, total: number) => void;

// ═══════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════

const API_BASE = 'https://hanzimaster-backend-v2.isak-parild.workers.dev';

// ═══════════════════════════════════════════════════════════════════════════
// AUDIO SERVICE SINGLETON
// ═══════════════════════════════════════════════════════════════════════════

class AudioServiceClass {
  private sound: Audio.Sound | null = null;
  private isInitialized = false;
  private currentUrl: string | null = null;
  private callbacks: Set<PlaybackCallback> = new Set();
  
  // Audio cache for preloaded sounds
  private audioCache: Map<string, Audio.Sound> = new Map();
  private preloadInProgress: Set<string> = new Set();

  /**
   * Initialize audio mode (call once on app start)
   */
  async init(): Promise<void> {
    if (this.isInitialized) return;

    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
      });
      this.isInitialized = true;
    } catch (err) {
      if (__DEV__) {
        console.error('[AudioService] Init error:', err);
      }
    }
  }

  /**
   * Subscribe to playback state changes
   */
  subscribe(callback: PlaybackCallback): () => void {
    this.callbacks.add(callback);
    return () => this.callbacks.delete(callback);
  }

  private notify(state: PlaybackState): void {
    this.callbacks.forEach(cb => cb(state));
  }

  /**
   * Build full audio URL from release path
   */
  buildUrl(hskLevel: number, version: string, audioPath: string): string {
    const cleanVersion = version.replace(/^v/, '');
    // Handle paths that already include 'audio/' prefix
    const cleanPath = audioPath.startsWith('audio/') ? audioPath : `audio/${audioPath}`;
    return `${API_BASE}/v1/releases/${hskLevel}/${cleanVersion}/${cleanPath}`;
  }

  /**
   * Play audio from URL
   */
  async play(url: string): Promise<void> {
    await this.init();

    // If same URL is already loaded and playing, do nothing
    if (this.currentUrl === url && this.sound) {
      const status = await this.sound.getStatusAsync();
      if (status.isLoaded && status.isPlaying) {
        return;
      }
      // If loaded but not playing, replay from start
      if (status.isLoaded) {
        await this.sound.setPositionAsync(0);
        await this.sound.playAsync();
        this.notify({ isPlaying: true, isLoading: false, error: null });
        return;
      }
    }

    // Stop and unload previous sound
    await this.stop();

    this.notify({ isPlaying: false, isLoading: true, error: null });

    try {
      const { sound } = await Audio.Sound.createAsync(
        { uri: url },
        { shouldPlay: true },
        this.onPlaybackStatusUpdate
      );

      this.sound = sound;
      this.currentUrl = url;
      this.notify({ isPlaying: true, isLoading: false, error: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Playback failed';
      if (__DEV__) {
        console.error('[AudioService] Play error:', err);
      }
      this.notify({ isPlaying: false, isLoading: false, error: message });
    }
  }

  /**
   * Play vocabulary audio by hanzi
   * Uses cache for instant playback if preloaded
   */
  async playVocab(
    hanzi: string,
    hskLevel: number = 1,
    version: string = '0.6.2'
  ): Promise<void> {
    const url = this.buildUrl(hskLevel, version, `audio/vocab/${hanzi}.mp3`);
    return this.playFromCache(url);
  }

  /**
   * Play audio from audioFile path (e.g., "audio/vocab/你.mp3")
   * Uses cache for instant playback if preloaded
   */
  async playFromPath(
    audioPath: string,
    hskLevel: number = 1,
    version: string = '0.6.2'
  ): Promise<void> {
    const url = this.buildUrl(hskLevel, version, audioPath);
    return this.playFromCache(url);
  }

  /**
   * Stop current playback
   */
  async stop(): Promise<void> {
    if (this.sound) {
      try {
        await this.sound.stopAsync();
        await this.sound.unloadAsync();
      } catch (err) {
        // Ignore errors during cleanup
      }
      this.sound = null;
      this.currentUrl = null;
      this.notify({ isPlaying: false, isLoading: false, error: null });
    }
  }

  /**
   * Pause current playback
   */
  async pause(): Promise<void> {
    if (this.sound) {
      try {
        await this.sound.pauseAsync();
        this.notify({ isPlaying: false, isLoading: false, error: null });
      } catch (err) {
        if (__DEV__) {
          console.error('[AudioService] Pause error:', err);
        }
      }
    }
  }

  /**
   * Handle playback status updates
   */
  private onPlaybackStatusUpdate = (status: AVPlaybackStatus): void => {
    if (!status.isLoaded) {
      if (status.error) {
        this.notify({ isPlaying: false, isLoading: false, error: status.error });
      }
      return;
    }

    // Auto-cleanup when playback finishes
    // Unload sound so next play creates a fresh instance
    if (status.didJustFinish) {
      this.notify({ isPlaying: false, isLoading: false, error: null });

      // Schedule unload for next tick to avoid state issues
      setTimeout(() => {
        if (this.sound) {
          this.sound.unloadAsync().catch(() => {});
          this.sound = null;
          this.currentUrl = null;
        }
      }, 0);
    }
  };

  /**
   * Cleanup (call on app unmount)
   */
  async cleanup(): Promise<void> {
    await this.stop();
    await this.clearCache();
    this.callbacks.clear();
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PRELOADING - Load audio into cache for instant playback
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Check if a URL is already cached
   */
  isCached(url: string): boolean {
    return this.audioCache.has(url);
  }

  /**
   * Get cache stats
   */
  getCacheStats(): { size: number; urls: string[] } {
    return {
      size: this.audioCache.size,
      urls: Array.from(this.audioCache.keys()),
    };
  }

  /**
   * Clear all cached audio
   */
  async clearCache(): Promise<void> {
    const unloadPromises: Promise<void>[] = [];
    
    this.audioCache.forEach((sound) => {
      unloadPromises.push(
        sound.unloadAsync().then(() => {}).catch(() => {})
      );
    });
    
    await Promise.all(unloadPromises);
    this.audioCache.clear();
    this.preloadInProgress.clear();
    
    if (__DEV__) {
      console.log('[AudioService] Cache cleared');
    }
  }

  /**
   * Preload a single audio URL into cache
   * Returns true if successful, false otherwise
   */
  private async preloadOne(url: string, timeoutMs: number = 5000): Promise<boolean> {
    // Skip if already cached or in progress
    if (this.audioCache.has(url) || this.preloadInProgress.has(url)) {
      return true;
    }

    this.preloadInProgress.add(url);

    try {
      // Race between load and timeout
      const loadPromise = Audio.Sound.createAsync(
        { uri: url },
        { shouldPlay: false }
      );

      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Preload timeout')), timeoutMs);
      });

      const { sound } = await Promise.race([loadPromise, timeoutPromise]);
      
      // Store in cache
      this.audioCache.set(url, sound);
      this.preloadInProgress.delete(url);
      
      return true;
    } catch (err) {
      this.preloadInProgress.delete(url);
      
      if (__DEV__) {
        console.warn('[AudioService] Preload failed:', url, err);
      }
      
      return false;
    }
  }

  /**
   * Preload multiple audio URLs in parallel
   * Uses batching to avoid overwhelming the system
   */
  async preloadMany(
    urls: string[],
    options?: {
      batchSize?: number;
      timeoutMs?: number;
      onProgress?: PreloadProgressCallback;
    }
  ): Promise<PreloadResult> {
    await this.init();
    
    const startTime = Date.now();
    const { batchSize = 5, timeoutMs = 5000, onProgress } = options || {};
    
    // Filter out already cached URLs
    const uniqueUrls = [...new Set(urls)].filter(url => !this.audioCache.has(url));
    
    if (uniqueUrls.length === 0) {
      return {
        successful: urls.length,
        failed: 0,
        failedUrls: [],
        totalTimeMs: Date.now() - startTime,
      };
    }

    const results: { url: string; success: boolean }[] = [];
    let loaded = urls.length - uniqueUrls.length; // Already cached count as loaded

    // Process in batches
    for (let i = 0; i < uniqueUrls.length; i += batchSize) {
      const batch = uniqueUrls.slice(i, i + batchSize);
      
      const batchResults = await Promise.all(
        batch.map(async (url) => {
          const success = await this.preloadOne(url, timeoutMs);
          return { url, success };
        })
      );
      
      results.push(...batchResults);
      loaded += batch.length;
      
      onProgress?.(loaded, urls.length);
    }

    const failedUrls = results.filter(r => !r.success).map(r => r.url);
    
    const result: PreloadResult = {
      successful: urls.length - failedUrls.length,
      failed: failedUrls.length,
      failedUrls,
      totalTimeMs: Date.now() - startTime,
    };

    if (__DEV__) {
      console.log('[AudioService] Preload complete:', result);
    }

    return result;
  }

  /**
   * Play from cache if available, otherwise load and play
   */
  async playFromCache(url: string): Promise<void> {
    await this.init();

    // Check cache first
    const cachedSound = this.audioCache.get(url);
    
    if (cachedSound) {
      // Stop current playback
      await this.stop();
      
      try {
        // Replay from start
        await cachedSound.setPositionAsync(0);
        await cachedSound.playAsync();
        
        // Track current for stop/pause
        this.sound = cachedSound;
        this.currentUrl = url;
        this.notify({ isPlaying: true, isLoading: false, error: null });
        
        return;
      } catch (err) {
        // Cache entry might be stale, remove it
        this.audioCache.delete(url);
        if (__DEV__) {
          console.warn('[AudioService] Cached sound failed, falling back:', err);
        }
      }
    }

    // Fallback to regular play (loads fresh)
    return this.play(url);
  }
}

// Export singleton instance
export const AudioService = new AudioServiceClass();
