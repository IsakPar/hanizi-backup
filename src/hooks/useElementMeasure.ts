/**
 * useElementMeasure Hook
 *
 * Measures DOM elements for spotlight positioning
 */

import { useRef, useCallback } from 'react';
import { View, findNodeHandle, UIManager, Platform } from 'react-native';
import type { SpotlightRect } from '../components/onboarding';

/**
 * Hook to measure an element's position on screen
 */
export function useElementMeasure() {
  const refs = useRef<{ [key: string]: View | null }>({});

  const setRef = useCallback((key: string) => {
    return (ref: View | null) => {
      refs.current[key] = ref;
    };
  }, []);

  const measure = useCallback((key: string): Promise<SpotlightRect | null> => {
    return new Promise(resolve => {
      const ref = refs.current[key];
      if (!ref) {
        resolve(null);
        return;
      }

      ref.measureInWindow((x, y, width, height) => {
        if (width === 0 && height === 0) {
          resolve(null);
        } else {
          resolve({ x, y, width, height });
        }
      });
    });
  }, []);

  const measureSync = useCallback((key: string): SpotlightRect | null => {
    const ref = refs.current[key];
    if (!ref) return null;

    let result: SpotlightRect | null = null;
    
    ref.measureInWindow((x, y, width, height) => {
      if (width > 0 && height > 0) {
        result = { x, y, width, height };
      }
    });

    return result;
  }, []);

  return { setRef, measure, measureSync, refs };
}

/**
 * Create a measurement getter for onboarding steps
 */
export function createMeasureGetter(
  measureFn: (key: string) => SpotlightRect | null,
  key: string,
  fallback?: SpotlightRect
): () => SpotlightRect | null {
  return () => {
    const measured = measureFn(key);
    return measured || fallback || null;
  };
}
