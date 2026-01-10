/**
 * Auth Types
 */

export interface User {
  id: string;
  email?: string;
  name?: string;
  displayName: string;
  isAnonymous: boolean;
  hskLevel: number;
  dailyGoalMinutes: number;
  isPremium: boolean;
  createdAt?: string;
}

export interface Session {
  id: string;
  userId: string;
  expiresAt: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: User | null;
  session: Session | null;
  error: string | null;
}

export interface UsageStatus {
  aiTutor: {
    used: number;
    limit: number;
    remaining: number;
    canUse: boolean;
    resetsAt: string;
  };
  stories: {
    used: number;
    limit: number;
    remaining: number;
    canUse: boolean;
    resetsAt: string;
  };
  isPremium: boolean;
}

export interface SignUpParams {
  email: string;
  password: string;
  name?: string;
}

export interface SignInParams {
  email: string;
  password: string;
}

export interface UpgradeAccountParams {
  email: string;
  password: string;
  name?: string;
}

export type OAuthProvider = 'apple' | 'google';
