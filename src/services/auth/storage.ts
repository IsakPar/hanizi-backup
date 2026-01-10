/**
 * Auth Storage
 *
 * Secure storage for auth data
 */

import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User, Session } from './types';

const KEYS = {
  USER: 'hanzimaster_user',
  SESSION: 'hanzimaster_session',
  DEVICE_ID: 'hanzimaster_device_id',
  ONBOARDING_COMPLETE: 'hanzimaster_onboarding',
};

/**
 * Generate a unique device ID
 */
function generateDeviceId(): string {
  return `device_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
}

/**
 * Get or create device ID
 */
export async function getDeviceId(): Promise<string> {
  try {
    let deviceId = await SecureStore.getItemAsync(KEYS.DEVICE_ID);
    if (!deviceId) {
      deviceId = generateDeviceId();
      await SecureStore.setItemAsync(KEYS.DEVICE_ID, deviceId);
    }
    return deviceId;
  } catch (error) {
    // Fallback to AsyncStorage
    let deviceId = await AsyncStorage.getItem(KEYS.DEVICE_ID);
    if (!deviceId) {
      deviceId = generateDeviceId();
      await AsyncStorage.setItem(KEYS.DEVICE_ID, deviceId);
    }
    return deviceId;
  }
}

/**
 * Store user data
 */
export async function storeUser(user: User): Promise<void> {
  try {
    await SecureStore.setItemAsync(KEYS.USER, JSON.stringify(user));
  } catch (error) {
    await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
  }
}

/**
 * Get stored user
 */
export async function getStoredUser(): Promise<User | null> {
  try {
    const data = await SecureStore.getItemAsync(KEYS.USER);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    try {
      const data = await AsyncStorage.getItem(KEYS.USER);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }
}

/**
 * Store session
 */
export async function storeSession(session: Session): Promise<void> {
  try {
    await SecureStore.setItemAsync(KEYS.SESSION, JSON.stringify(session));
  } catch (error) {
    await AsyncStorage.setItem(KEYS.SESSION, JSON.stringify(session));
  }
}

/**
 * Get stored session
 */
export async function getStoredSession(): Promise<Session | null> {
  try {
    const data = await SecureStore.getItemAsync(KEYS.SESSION);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    try {
      const data = await AsyncStorage.getItem(KEYS.SESSION);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }
}

/**
 * Clear all auth data
 */
export async function clearAuthStorage(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(KEYS.USER);
    await SecureStore.deleteItemAsync(KEYS.SESSION);
  } catch (error) {
    await AsyncStorage.multiRemove([KEYS.USER, KEYS.SESSION]);
  }
}

/**
 * Check if onboarding is complete
 */
export async function isOnboardingComplete(): Promise<boolean> {
  const value = await AsyncStorage.getItem(KEYS.ONBOARDING_COMPLETE);
  return value === 'true';
}

/**
 * Mark onboarding as complete
 */
export async function setOnboardingComplete(): Promise<void> {
  await AsyncStorage.setItem(KEYS.ONBOARDING_COMPLETE, 'true');
}
