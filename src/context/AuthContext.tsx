/**
 * Auth Context
 *
 * Provides authentication state with anonymous user support
 * Users can use the app immediately without creating an account
 */

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import * as AuthService from '../services/auth';
import type { User, UsageStatus, SignUpParams, SignInParams, UpgradeAccountParams } from '../services/auth';

interface AuthContextValue {
  // State
  isAuthenticated: boolean;
  isLoading: boolean;
  user: User | null;
  error: string | null;
  usageStatus: UsageStatus | null;

  // Auth actions
  signUp: (params: SignUpParams) => Promise<void>;
  signIn: (params: SignInParams) => Promise<void>;
  signInWithApple: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  createAnonymousUser: () => Promise<void>;
  upgradeAccount: (params: UpgradeAccountParams) => Promise<void>;
  
  // Profile actions
  updateProfile: (data: Partial<User>) => Promise<void>;
  deleteAccount: () => Promise<void>;

  // Usage actions
  refreshUsageStatus: () => Promise<void>;
  useAiTutor: () => Promise<boolean>;
  useStory: () => Promise<boolean>;
  setResetNotification: (enabled: boolean) => Promise<void>;

  // Utils
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [usageStatus, setUsageStatus] = useState<UsageStatus | null>(null);

  // Check auth state on mount
  useEffect(() => {
    checkAuthState();
  }, []);

  const checkAuthState = async () => {
    setIsLoading(true);
    try {
      // First check stored user
      const storedUser = await AuthService.getStoredUser();
      
      if (storedUser) {
        setUser(storedUser);
        setIsAuthenticated(true);
        
        // Try to fetch fresh session in background
        try {
          const session = await AuthService.getSession();
          if (session?.user) {
            setUser(session.user);
            // Also refresh usage status
            const status = await AuthService.getUsageStatus();
            setUsageStatus(status);
          }
        } catch {
          // Session expired, but keep local user for now
          console.log('[Auth] Session expired, using local data');
        }
      }
    } catch (err) {
      console.error('[AuthContext] Check auth error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const createAnonymousUser = useCallback(async () => {
    setError(null);
    setIsLoading(true);
    try {
      const { user: newUser } = await AuthService.createAnonymousUser();
      setUser(newUser);
      setIsAuthenticated(true);
      
      // Get initial usage status
      try {
        const status = await AuthService.getUsageStatus();
        setUsageStatus(status);
      } catch {
        // Set default status for anonymous user
        setUsageStatus({
          aiTutor: { used: 0, limit: 5, remaining: 5, canUse: true, resetsAt: getNextMonthReset() },
          stories: { used: 0, limit: 5, remaining: 5, canUse: true, resetsAt: getNextMonthReset() },
          isPremium: false,
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create account';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signUp = useCallback(async (params: SignUpParams) => {
    setError(null);
    setIsLoading(true);
    try {
      const { user: newUser } = await AuthService.signUp(params);
      setUser(newUser);
      setIsAuthenticated(true);
      
      const status = await AuthService.getUsageStatus();
      setUsageStatus(status);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign up failed';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signIn = useCallback(async (params: SignInParams) => {
    setError(null);
    setIsLoading(true);
    try {
      const { user: signedInUser } = await AuthService.signIn(params);
      setUser(signedInUser);
      setIsAuthenticated(true);
      
      const status = await AuthService.getUsageStatus();
      setUsageStatus(status);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign in failed';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signInWithApple = useCallback(async () => {
    setError(null);
    setIsLoading(true);
    try {
      const { user: appleUser } = await AuthService.signInWithOAuth('apple');
      setUser(appleUser);
      setIsAuthenticated(true);
      
      const status = await AuthService.getUsageStatus();
      setUsageStatus(status);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Apple sign in failed';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setError(null);
    setIsLoading(true);
    try {
      const { user: googleUser } = await AuthService.signInWithOAuth('google');
      setUser(googleUser);
      setIsAuthenticated(true);
      
      const status = await AuthService.getUsageStatus();
      setUsageStatus(status);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Google sign in failed';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setIsLoading(true);
    try {
      await AuthService.signOut();
      setUser(null);
      setIsAuthenticated(false);
      setUsageStatus(null);
    } catch (err) {
      console.error('[AuthContext] Sign out error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const upgradeAccount = useCallback(async (params: UpgradeAccountParams) => {
    setError(null);
    try {
      const upgradedUser = await AuthService.upgradeAccount(params);
      setUser(upgradedUser);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to upgrade account';
      setError(message);
      throw err;
    }
  }, []);

  const updateProfile = useCallback(async (data: Partial<User>) => {
    try {
      const updatedUser = await AuthService.updateProfile(data);
      setUser(updatedUser);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update profile';
      setError(message);
      throw err;
    }
  }, []);

  const deleteAccount = useCallback(async () => {
    setIsLoading(true);
    try {
      await AuthService.deleteAccount();
      setUser(null);
      setIsAuthenticated(false);
      setUsageStatus(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete account';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshUsageStatus = useCallback(async () => {
    try {
      const status = await AuthService.getUsageStatus();
      setUsageStatus(status);
    } catch (err) {
      console.error('[AuthContext] Refresh usage error:', err);
    }
  }, []);

  const useAiTutor = useCallback(async (): Promise<boolean> => {
    try {
      const result = await AuthService.useAiTutor();
      setUsageStatus(result.status);
      return result.allowed;
    } catch (err) {
      console.error('[AuthContext] Use AI Tutor error:', err);
      return false;
    }
  }, []);

  const useStory = useCallback(async (): Promise<boolean> => {
    try {
      const result = await AuthService.useStory();
      setUsageStatus(result.status);
      return result.allowed;
    } catch (err) {
      console.error('[AuthContext] Use Story error:', err);
      return false;
    }
  }, []);

  const setResetNotification = useCallback(async (enabled: boolean) => {
    try {
      await AuthService.setResetNotification(enabled);
    } catch (err) {
      console.error('[AuthContext] Set notification error:', err);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        isLoading,
        user,
        error,
        usageStatus,
        signUp,
        signIn,
        signInWithApple,
        signInWithGoogle,
        signOut,
        createAnonymousUser,
        upgradeAccount,
        updateProfile,
        deleteAccount,
        refreshUsageStatus,
        useAiTutor,
        useStory,
        setResetNotification,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook to use auth context
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

/**
 * Helper to get next month reset date
 */
function getNextMonthReset(): string {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString();
}
