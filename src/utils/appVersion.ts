/**
 * App Version Utility
 * 
 * Provides access to app version information and version comparison utilities.
 * Uses expo-constants for runtime version access.
 */

import Constants from 'expo-constants';
import { Platform } from 'react-native';

// ═══════════════════════════════════════════════════════════════════════════
// VERSION INFO
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get the current app version (e.g., "1.0.0")
 */
export function getAppVersion(): string {
  return Constants.expoConfig?.version ?? '1.0.0';
}

/**
 * Get the native build number
 * iOS: CFBundleVersion (e.g., "1")
 * Android: versionCode (e.g., "1")
 */
export function getBuildNumber(): string {
  if (Platform.OS === 'ios') {
    return Constants.expoConfig?.ios?.buildNumber ?? '1';
  }
  return String(Constants.expoConfig?.android?.versionCode ?? 1);
}

/**
 * Get full version string (e.g., "1.0.0 (1)")
 */
export function getFullVersionString(): string {
  return `${getAppVersion()} (${getBuildNumber()})`;
}

/**
 * Get runtime version for expo-updates (e.g., "1.0.0")
 */
export function getRuntimeVersion(): string {
  return Constants.expoConfig?.runtimeVersion as string ?? getAppVersion();
}

// ═══════════════════════════════════════════════════════════════════════════
// VERSION COMPARISON (Semver)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Parse a semver string into components
 * "1.2.3" → { major: 1, minor: 2, patch: 3 }
 */
function parseSemver(version: string): { major: number; minor: number; patch: number } | null {
  const match = version.match(/^(\d+)\.(\d+)\.(\d+)/);
  if (!match) return null;
  
  return {
    major: parseInt(match[1], 10),
    minor: parseInt(match[2], 10),
    patch: parseInt(match[3], 10),
  };
}

/**
 * Compare two semver versions
 * Returns: -1 if a < b, 0 if a == b, 1 if a > b
 */
export function compareSemver(a: string, b: string): number {
  const parsedA = parseSemver(a);
  const parsedB = parseSemver(b);
  
  if (!parsedA || !parsedB) return 0;
  
  if (parsedA.major !== parsedB.major) {
    return parsedA.major < parsedB.major ? -1 : 1;
  }
  if (parsedA.minor !== parsedB.minor) {
    return parsedA.minor < parsedB.minor ? -1 : 1;
  }
  if (parsedA.patch !== parsedB.patch) {
    return parsedA.patch < parsedB.patch ? -1 : 1;
  }
  
  return 0;
}

/**
 * Check if current version satisfies a version range
 * 
 * @param minVersion - Minimum version (inclusive), null means no minimum
 * @param maxVersion - Maximum version (inclusive), null means no maximum
 * @returns true if current version is within range
 */
export function isVersionInRange(
  minVersion: string | null,
  maxVersion: string | null
): boolean {
  const currentVersion = getAppVersion();
  
  // Check minimum version
  if (minVersion && compareSemver(currentVersion, minVersion) < 0) {
    return false;
  }
  
  // Check maximum version
  if (maxVersion && compareSemver(currentVersion, maxVersion) > 0) {
    return false;
  }
  
  return true;
}

/**
 * Check if current version is below a required version
 * Useful for "please update" prompts
 */
export function isVersionBelow(requiredVersion: string): boolean {
  return compareSemver(getAppVersion(), requiredVersion) < 0;
}

/**
 * Check if current version matches exactly
 */
export function isVersionExact(targetVersion: string): boolean {
  return compareSemver(getAppVersion(), targetVersion) === 0;
}

// ═══════════════════════════════════════════════════════════════════════════
// DEVICE INFO
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get device/app info for debugging and analytics
 */
export function getDeviceInfo(): {
  appVersion: string;
  buildNumber: string;
  runtimeVersion: string;
  platform: string;
  sdkVersion: string | null;
} {
  return {
    appVersion: getAppVersion(),
    buildNumber: getBuildNumber(),
    runtimeVersion: getRuntimeVersion(),
    platform: Platform.OS,
    sdkVersion: Constants.expoConfig?.sdkVersion ?? null,
  };
}
