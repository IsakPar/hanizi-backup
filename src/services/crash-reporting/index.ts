/**
 * Crash Reporting Service
 * 
 * Sentry integration for crash reporting and error tracking.
 * Provides automatic crash detection, breadcrumbs, and user context.
 */

import * as Sentry from '@sentry/react-native';
import { getAppVersion, getBuildNumber, getDeviceInfo } from '../../utils/appVersion';

// ═══════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════

// TODO: Replace with your actual Sentry DSN from https://sentry.io
const SENTRY_DSN = __DEV__ 
  ? '' // Disable in development
  : 'https://YOUR_SENTRY_DSN@sentry.io/YOUR_PROJECT_ID';

// Sample rate for error events (1.0 = 100%)
const ERROR_SAMPLE_RATE = 1.0;

// Sample rate for performance transactions (0.2 = 20%)
const TRACES_SAMPLE_RATE = __DEV__ ? 0 : 0.2;

// ═══════════════════════════════════════════════════════════════════════════
// INITIALIZATION
// ═══════════════════════════════════════════════════════════════════════════

let isInitialized = false;

/**
 * Initialize Sentry crash reporting
 * Call this early in app startup (before any other code that might crash)
 */
export function initCrashReporting(): void {
  // Skip in development unless DSN is set
  if (__DEV__ && !SENTRY_DSN) {
    console.log('[CrashReporting] Skipping Sentry init in development');
    return;
  }

  if (!SENTRY_DSN) {
    console.warn('[CrashReporting] No Sentry DSN configured');
    return;
  }

  if (isInitialized) {
    console.log('[CrashReporting] Already initialized');
    return;
  }

  try {
    Sentry.init({
      dsn: SENTRY_DSN,
      
      // Environment
      environment: __DEV__ ? 'development' : 'production',
      
      // Release tracking
      release: `com.polymasterlabs.hanzimaster@${getAppVersion()}+${getBuildNumber()}`,
      dist: getBuildNumber(),
      
      // Sample rates
      sampleRate: ERROR_SAMPLE_RATE,
      tracesSampleRate: TRACES_SAMPLE_RATE,
      
      // Enable native crash reporting
      enableNative: true,
      enableNativeCrashHandling: true,
      
      // Auto session tracking
      enableAutoSessionTracking: true,
      sessionTrackingIntervalMillis: 30000,
      
      // Breadcrumbs
      enableAutoPerformanceTracing: true,
      attachStacktrace: true,
      
      // Don't send in development
      enabled: !__DEV__ || !!SENTRY_DSN,
      
      // Before send hook for filtering
      beforeSend(event) {
        // Filter out known non-issues
        if (event.message?.includes('Network request failed')) {
          // Don't report network errors (expected when offline)
          return null;
        }
        return event;
      },
      
      // Debug mode in development
      debug: __DEV__,
    });

    isInitialized = true;
    console.log('[CrashReporting] Sentry initialized');
    
    // Set initial context
    const deviceInfo = getDeviceInfo();
    Sentry.setContext('device_info', deviceInfo);
    
  } catch (error) {
    console.error('[CrashReporting] Failed to initialize Sentry:', error);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// USER CONTEXT
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Set the current user for error context
 */
export function setUser(user: {
  id: string;
  email?: string;
  displayName?: string;
  isPremium?: boolean;
}): void {
  if (!isInitialized) return;
  
  Sentry.setUser({
    id: user.id,
    email: user.email,
    username: user.displayName,
  });
  
  // Add premium status as tag
  if (user.isPremium !== undefined) {
    Sentry.setTag('is_premium', String(user.isPremium));
  }
}

/**
 * Clear user context (on logout)
 */
export function clearUser(): void {
  if (!isInitialized) return;
  Sentry.setUser(null);
}

/**
 * Set HSK level context
 */
export function setHskLevel(level: number): void {
  if (!isInitialized) return;
  Sentry.setTag('hsk_level', String(level));
}

// ═══════════════════════════════════════════════════════════════════════════
// ERROR REPORTING
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Capture an exception with optional context
 */
export function captureException(
  error: Error | unknown,
  context?: Record<string, unknown>
): string | undefined {
  if (!isInitialized) {
    console.error('[CrashReporting] Error (Sentry not initialized):', error);
    return undefined;
  }
  
  return Sentry.captureException(error, {
    extra: context,
  });
}

/**
 * Capture a message (for non-exception events)
 */
export function captureMessage(
  message: string,
  level: 'fatal' | 'error' | 'warning' | 'info' | 'debug' = 'info',
  context?: Record<string, unknown>
): string | undefined {
  if (!isInitialized) {
    console.log(`[CrashReporting] Message (${level}):`, message);
    return undefined;
  }
  
  return Sentry.captureMessage(message, {
    level,
    extra: context,
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// BREADCRUMBS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Add a breadcrumb for debugging crash context
 */
export function addBreadcrumb(
  category: string,
  message: string,
  data?: Record<string, unknown>,
  level: 'fatal' | 'error' | 'warning' | 'info' | 'debug' = 'info'
): void {
  if (!isInitialized) return;
  
  Sentry.addBreadcrumb({
    category,
    message,
    data,
    level,
  });
}

/**
 * Add navigation breadcrumb
 */
export function trackNavigation(from: string, to: string): void {
  addBreadcrumb('navigation', `${from} → ${to}`, { from, to });
}

/**
 * Add user action breadcrumb
 */
export function trackUserAction(action: string, data?: Record<string, unknown>): void {
  addBreadcrumb('user.action', action, data);
}

/**
 * Add API call breadcrumb
 */
export function trackApiCall(
  endpoint: string,
  method: string,
  status?: number,
  durationMs?: number
): void {
  addBreadcrumb('http', `${method} ${endpoint}`, {
    endpoint,
    method,
    status_code: status,
    duration_ms: durationMs,
  }, status && status >= 400 ? 'error' : 'info');
}

// ═══════════════════════════════════════════════════════════════════════════
// PERFORMANCE
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Start a performance transaction
 * Returns a function to finish the transaction
 */
export function startTransaction(
  name: string,
  op: string = 'task'
): (() => void) {
  if (!isInitialized) {
    return () => {};
  }
  
  const transaction = Sentry.startInactiveSpan({
    name,
    op,
  });
  
  return () => {
    transaction?.end();
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// ERROR BOUNDARY WRAPPER
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Wrap a component with Sentry error boundary
 * Use this for critical screens to catch and report React errors
 */
export const ErrorBoundary = Sentry.ErrorBoundary;

/**
 * HOC to wrap screens with error boundary
 */
export function withErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  fallback?: React.ReactNode
): React.ComponentType<P> {
  return Sentry.withErrorBoundary(Component, {
    fallback: fallback ?? null,
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════════════

export { Sentry };
