/**
 * Auth API Client
 *
 * Communicates with Better Auth backend using fetch
 * Endpoints: /api/mobile/auth/* and /api/mobile/user/*
 * 
 * Uses hanzimaster-backend-v2 (Cloudflare Workers)
 */

import type { User, Session, UsageStatus, SignUpParams, SignInParams, UpgradeAccountParams } from './types';
import { storeUser, storeSession, clearAuthStorage, getDeviceId, getStoredSession } from './storage';

// API Configuration - uses the existing Cloudflare Worker backend
const API_URL = __DEV__
  ? 'http://localhost:8787' // Wrangler dev server
  : 'https://hanzimaster-backend-v2.isak-parild.workers.dev';

/**
 * Make authenticated API request
 */
async function authFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const session = await getStoredSession();
  
  return fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(session ? { 'Authorization': `Bearer ${session.id}` } : {}),
      ...options.headers,
    },
  });
}

/**
 * Create anonymous user (for users who skip account creation)
 */
export async function createAnonymousUser(): Promise<{ user: User; session: Session }> {
  const deviceId = await getDeviceId();
  
  const response = await fetch(`${API_URL}/api/mobile/auth/anonymous`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId }),
  });

  if (!response.ok) {
    throw new Error('Failed to create anonymous user');
  }

  const data = await response.json();
  
  const user: User = {
    id: data.user.id,
    displayName: data.user.displayName,
    isAnonymous: true,
    hskLevel: 1,
    dailyGoalMinutes: 10,
    isPremium: false,
  };

  await storeUser(user);
  if (data.session) {
    const session: Session = {
      id: data.session.token,
      expiresAt: data.session.expiresAt,
    };
    await storeSession(session);
    return { user, session };
  }

  // Return a dummy session if not provided (shouldn't happen)
  const dummySession: Session = { id: '', expiresAt: '' };
  return { user, session: dummySession };
}

/**
 * Sign up with email and password
 */
export async function signUp(params: SignUpParams): Promise<{ user: User; session: Session }> {
  const response = await fetch(`${API_URL}/api/mobile/auth/sign-up/email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: params.email,
      password: params.password,
      name: params.name,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Sign up failed');
  }

  const data = await response.json();

  const user: User = {
    id: data.user.id,
    email: data.user.email,
    name: data.user.name,
    displayName: data.user.name || params.email.split('@')[0],
    isAnonymous: false,
    hskLevel: 1,
    dailyGoalMinutes: 10,
    isPremium: false,
  };

  await storeUser(user);
  if (data.session) {
    await storeSession(data.session as Session);
  }

  return { user, session: data.session as Session };
}

/**
 * Sign in with email and password
 */
export async function signIn(params: SignInParams): Promise<{ user: User; session: Session }> {
  const response = await fetch(`${API_URL}/api/mobile/auth/sign-in/email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: params.email,
      password: params.password,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Invalid email or password');
  }

  const data = await response.json();

  // Fetch full profile from mobile user endpoint
  const profileRes = await authFetch('/api/mobile/user/profile');
  const profile = profileRes.ok ? await profileRes.json() : {};

  const user: User = {
    id: data.user.id,
    email: data.user.email,
    name: data.user.name,
    displayName: profile.displayName || data.user.name || data.user.email?.split('@')[0],
    isAnonymous: profile.isAnonymous ?? false,
    hskLevel: profile.hskLevel ?? 1,
    dailyGoalMinutes: profile.dailyGoalMinutes ?? 10,
    isPremium: profile.isPremium ?? false,
  };

  await storeUser(user);
  if (data.session) {
    await storeSession(data.session as Session);
  }

  return { user, session: data.session as Session };
}

/**
 * Sign in with OAuth (Apple or Google)
 * Note: OAuth requires native handling via expo-auth-session
 */
export async function signInWithOAuth(provider: 'apple' | 'google'): Promise<{ user: User; session: Session }> {
  // OAuth requires native auth flow - this is a placeholder
  // Implementation will use expo-auth-session to get tokens
  // Then exchange them via /api/mobile/auth/sign-in/social endpoint
  
  const response = await fetch(`${API_URL}/api/mobile/auth/sign-in/social`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `${provider} sign in failed`);
  }

  const data = await response.json();

  // Fetch full profile
  const profileRes = await authFetch('/api/mobile/user/profile');
  const profile = profileRes.ok ? await profileRes.json() : {};

  const user: User = {
    id: data.user.id,
    email: data.user.email,
    name: data.user.name,
    displayName: profile.displayName || data.user.name || data.user.email?.split('@')[0],
    isAnonymous: false,
    hskLevel: profile.hskLevel ?? 1,
    dailyGoalMinutes: profile.dailyGoalMinutes ?? 10,
    isPremium: profile.isPremium ?? false,
  };

  await storeUser(user);
  if (data.session) {
    await storeSession(data.session as Session);
  }

  return { user, session: data.session as Session };
}

/**
 * Sign out
 */
export async function signOut(): Promise<void> {
  try {
    await fetch(`${API_URL}/api/mobile/auth/sign-out`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('[Auth] Sign out error:', error);
  } finally {
    await clearAuthStorage();
  }
}

/**
 * Upgrade anonymous account to full account
 */
export async function upgradeAccount(params: UpgradeAccountParams): Promise<User> {
  const response = await authFetch('/api/mobile/auth/upgrade', {
    method: 'POST',
    body: JSON.stringify(params),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to upgrade account');
  }

  // Fetch updated profile
  const profileRes = await authFetch('/api/mobile/user/profile');
  const profile = await profileRes.json();

  const user: User = {
    id: profile.id,
    email: params.email,
    name: params.name || profile.name,
    displayName: params.name || profile.displayName,
    isAnonymous: false,
    hskLevel: profile.hskLevel,
    dailyGoalMinutes: profile.dailyGoalMinutes,
    isPremium: profile.isPremium,
  };

  await storeUser(user);
  return user;
}

/**
 * Get current session
 */
export async function getSession(): Promise<{ user: User; session: Session } | null> {
  try {
    const response = await authFetch('/api/mobile/auth/session');
    
    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    
    if (!data?.user) {
      return null;
    }

    // Fetch full profile
    const profileRes = await authFetch('/api/mobile/user/profile');
    const profile = profileRes.ok ? await profileRes.json() : {};

    const user: User = {
      id: data.user.id,
      email: data.user.email,
      name: data.user.name,
      displayName: profile.displayName || data.user.name || data.user.email?.split('@')[0],
      isAnonymous: profile.isAnonymous ?? false,
      hskLevel: profile.hskLevel ?? 1,
      dailyGoalMinutes: profile.dailyGoalMinutes ?? 10,
      isPremium: profile.isPremium ?? false,
    };

    return { user, session: data.session as Session };
  } catch (error) {
    console.error('[Auth] Get session error:', error);
    return null;
  }
}

/**
 * Get usage status (AI Tutor + Stories limits)
 */
export async function getUsageStatus(): Promise<UsageStatus> {
  const response = await authFetch('/api/mobile/user/usage');
  
  if (!response.ok) {
    throw new Error('Failed to get usage status');
  }

  return response.json();
}

/**
 * Record AI Tutor usage
 */
export async function useAiTutor(): Promise<{ allowed: boolean; status: UsageStatus }> {
  const response = await authFetch('/api/mobile/user/usage/ai-tutor', {
    method: 'POST',
  });

  const data = await response.json();

  if (response.status === 429) {
    return { allowed: false, status: data.status };
  }

  if (!response.ok) {
    throw new Error(data.error || 'Failed to record usage');
  }

  return { allowed: true, status: data.status };
}

/**
 * Record Story usage
 */
export async function useStory(): Promise<{ allowed: boolean; status: UsageStatus }> {
  const response = await authFetch('/api/mobile/user/usage/story', {
    method: 'POST',
  });

  const data = await response.json();

  if (response.status === 429) {
    return { allowed: false, status: data.status };
  }

  if (!response.ok) {
    throw new Error(data.error || 'Failed to record usage');
  }

  return { allowed: true, status: data.status };
}

/**
 * Set notification for when usage resets
 */
export async function setResetNotification(enabled: boolean): Promise<void> {
  const response = await authFetch('/api/mobile/user/usage/notify-reset', {
    method: 'POST',
    body: JSON.stringify({ enabled }),
  });

  if (!response.ok) {
    throw new Error('Failed to set notification preference');
  }
}

/**
 * Update user profile
 */
export async function updateProfile(data: Partial<User>): Promise<User> {
  const response = await authFetch('/api/mobile/user/profile', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error('Failed to update profile');
  }

  // Fetch updated profile
  const profileRes = await authFetch('/api/mobile/user/profile');
  const profile = await profileRes.json();

  const user: User = {
    id: profile.id,
    email: profile.email,
    name: profile.name,
    displayName: profile.displayName,
    isAnonymous: profile.isAnonymous,
    hskLevel: profile.hskLevel,
    dailyGoalMinutes: profile.dailyGoalMinutes,
    isPremium: profile.isPremium,
  };

  await storeUser(user);
  return user;
}

/**
 * Delete account (GDPR)
 */
export async function deleteAccount(): Promise<void> {
  const response = await authFetch('/api/mobile/user/account', {
    method: 'DELETE',
  });

  if (!response.ok) {
    throw new Error('Failed to delete account');
  }

  await clearAuthStorage();
}

/**
 * Sync learning progress to cloud
 */
export async function syncProgress(data: {
  vocabRecords?: unknown;
  lessonProgress?: unknown;
  streakData?: unknown;
  positionData?: unknown;
  deviceId?: string;
}): Promise<{ success: boolean; syncedAt: string }> {
  const response = await authFetch('/api/mobile/user/progress/sync', {
    method: 'POST',
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error('Failed to sync progress');
  }

  return response.json();
}

/**
 * Get learning progress from cloud (for restore)
 */
export async function getProgress(): Promise<{
  hasProgress: boolean;
  vocabRecords?: unknown;
  lessonProgress?: unknown;
  streakData?: unknown;
  positionData?: unknown;
  lastSyncAt?: string;
  syncVersion?: number;
}> {
  const response = await authFetch('/api/mobile/user/progress');

  if (!response.ok) {
    throw new Error('Failed to get progress');
  }

  return response.json();
}
