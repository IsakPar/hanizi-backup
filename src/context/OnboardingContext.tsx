/**
 * Onboarding Context
 *
 * Tracks onboarding state:
 * - Initial flow (welcome, name, account)
 * - Per-screen contextual onboarding
 */

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'hanzimaster_onboarding';

interface ScreenOnboarding {
  seen: boolean;
  completedSteps: number;
}

interface OnboardingState {
  // Initial 3-screen flow complete
  initialComplete: boolean;
  
  // User's name from onboarding
  userName: string | null;
  
  // Placement test results
  startLevel: number;
  bootstrappedLevels: number[];
  
  // Per-screen contextual onboarding
  screens: {
    vocabulary: ScreenOnboarding;
    lessons: ScreenOnboarding;
    aiTutor: ScreenOnboarding;
    stories: ScreenOnboarding;
    profile: ScreenOnboarding;
  };
  
  // Profile mock was shown
  profileMockShown: boolean;
}

const DEFAULT_STATE: OnboardingState = {
  initialComplete: false,
  userName: null,
  startLevel: 1,
  bootstrappedLevels: [],
  screens: {
    vocabulary: { seen: false, completedSteps: 0 },
    lessons: { seen: false, completedSteps: 0 },
    aiTutor: { seen: false, completedSteps: 0 },
    stories: { seen: false, completedSteps: 0 },
    profile: { seen: false, completedSteps: 0 },
  },
  profileMockShown: false,
};

type ScreenName = keyof OnboardingState['screens'];

interface OnboardingContextValue {
  // State
  state: OnboardingState;
  isLoading: boolean;
  
  // Initial onboarding
  completeInitialOnboarding: (userName: string) => Promise<void>;
  
  // Placement / Skip Ahead
  setStartLevel: (level: number, bootstrappedLevels: number[]) => Promise<void>;
  
  // Screen onboarding
  markScreenSeen: (screen: ScreenName) => Promise<void>;
  completeScreenStep: (screen: ScreenName) => Promise<void>;
  isScreenOnboarded: (screen: ScreenName) => boolean;
  getScreenStep: (screen: ScreenName) => number;
  
  // Profile mock
  markProfileMockShown: () => Promise<void>;
  
  // Reset (for testing)
  resetOnboarding: () => Promise<void>;
}

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

export function OnboardingProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<OnboardingState>(DEFAULT_STATE);
  const [isLoading, setIsLoading] = useState(true);

  // Load state from storage on mount
  useEffect(() => {
    loadState();
  }, []);

  const loadState = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setState({ ...DEFAULT_STATE, ...parsed });
      }
    } catch (error) {
      console.error('[Onboarding] Failed to load state:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveState = async (newState: OnboardingState) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
      setState(newState);
    } catch (error) {
      console.error('[Onboarding] Failed to save state:', error);
    }
  };

  const completeInitialOnboarding = useCallback(async (userName: string) => {
    const newState: OnboardingState = {
      ...state,
      initialComplete: true,
      userName,
    };
    await saveState(newState);
  }, [state]);

  const setStartLevel = useCallback(async (level: number, bootstrappedLevels: number[]) => {
    const newState: OnboardingState = {
      ...state,
      startLevel: level,
      bootstrappedLevels,
    };
    await saveState(newState);
    
    // TODO: Bootstrap metrics for bootstrappedLevels
    // This will call the metrics engine to set assumed mastery
    if (__DEV__) {
      console.log(`[Onboarding] Start level: HSK ${level}, Bootstrap: HSK ${bootstrappedLevels.join(', ')}`);
    }
  }, [state]);

  const markScreenSeen = useCallback(async (screen: ScreenName) => {
    if (state.screens[screen].seen) return;
    
    const newState: OnboardingState = {
      ...state,
      screens: {
        ...state.screens,
        [screen]: { ...state.screens[screen], seen: true },
      },
    };
    await saveState(newState);
  }, [state]);

  const completeScreenStep = useCallback(async (screen: ScreenName) => {
    const newState: OnboardingState = {
      ...state,
      screens: {
        ...state.screens,
        [screen]: {
          ...state.screens[screen],
          completedSteps: state.screens[screen].completedSteps + 1,
        },
      },
    };
    await saveState(newState);
  }, [state]);

  const isScreenOnboarded = useCallback((screen: ScreenName): boolean => {
    return state.screens[screen].seen;
  }, [state]);

  const getScreenStep = useCallback((screen: ScreenName): number => {
    return state.screens[screen].completedSteps;
  }, [state]);

  const markProfileMockShown = useCallback(async () => {
    const newState: OnboardingState = {
      ...state,
      profileMockShown: true,
    };
    await saveState(newState);
  }, [state]);

  const resetOnboarding = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    setState(DEFAULT_STATE);
  }, []);

  return (
    <OnboardingContext.Provider
      value={{
        state,
        isLoading,
        completeInitialOnboarding,
        setStartLevel,
        markScreenSeen,
        completeScreenStep,
        isScreenOnboarded,
        getScreenStep,
        markProfileMockShown,
        resetOnboarding,
      }}
    >
      {children}
    </OnboardingContext.Provider>
  );
}

/**
 * Hook to use onboarding context
 */
export function useOnboarding(): OnboardingContextValue {
  const context = useContext(OnboardingContext);
  if (!context) {
    throw new Error('useOnboarding must be used within an OnboardingProvider');
  }
  return context;
}
