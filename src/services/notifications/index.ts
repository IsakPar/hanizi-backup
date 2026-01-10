/**
 * Push Notifications Service
 * 
 * Handles push notification setup, permissions, and local scheduling.
 * Supports streak reminders and usage reset notifications.
 */

import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { addBreadcrumb } from '../crash-reporting';

// ═══════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════

// Storage keys
const STORAGE_KEYS = {
  PUSH_TOKEN: '@hanzimaster/push_token',
  NOTIFICATION_SETTINGS: '@hanzimaster/notification_settings',
};

// Default notification settings
interface NotificationSettings {
  streakReminders: boolean;
  reminderTime: string; // HH:MM format
  usageResetAlerts: boolean;
  weeklyProgress: boolean;
}

const DEFAULT_SETTINGS: NotificationSettings = {
  streakReminders: true,
  reminderTime: '19:00',
  usageResetAlerts: true,
  weeklyProgress: true,
};

// Configure how notifications appear when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// ═══════════════════════════════════════════════════════════════════════════
// INITIALIZATION
// ═══════════════════════════════════════════════════════════════════════════

let expoPushToken: string | null = null;

/**
 * Initialize push notifications
 * Call this on app startup
 */
export async function initNotifications(): Promise<string | null> {
  try {
    // Check if physical device (push doesn't work on simulators)
    if (!Device.isDevice) {
      console.log('[Notifications] Not a physical device, skipping setup');
      return null;
    }

    // Check/request permissions
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('[Notifications] Permission not granted');
      return null;
    }

    // Get Expo push token
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: '315c17d1-c344-487a-8e27-d9608247d5f4', // From app.json
    });
    
    expoPushToken = tokenData.data;
    
    // Save token locally
    await AsyncStorage.setItem(STORAGE_KEYS.PUSH_TOKEN, expoPushToken);
    
    console.log('[Notifications] Push token:', expoPushToken);
    addBreadcrumb('notifications', 'Push token obtained', { token: expoPushToken.slice(0, 20) + '...' });

    // Android-specific channel setup
    if (Platform.OS === 'android') {
      await setupAndroidChannels();
    }

    // Schedule default notifications based on settings
    const settings = await getNotificationSettings();
    if (settings.streakReminders) {
      await scheduleStreakReminder(settings.reminderTime);
    }

    return expoPushToken;
  } catch (error) {
    console.error('[Notifications] Init error:', error);
    return null;
  }
}

/**
 * Setup Android notification channels
 */
async function setupAndroidChannels(): Promise<void> {
  await Notifications.setNotificationChannelAsync('streak', {
    name: 'Streak Reminders',
    description: 'Daily reminders to maintain your learning streak',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#C23A3A',
  });

  await Notifications.setNotificationChannelAsync('usage', {
    name: 'Usage Alerts',
    description: 'Notifications when your monthly usage resets',
    importance: Notifications.AndroidImportance.DEFAULT,
  });

  await Notifications.setNotificationChannelAsync('progress', {
    name: 'Progress Updates',
    description: 'Weekly progress summaries',
    importance: Notifications.AndroidImportance.LOW,
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// PERMISSIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Check if notifications are enabled
 */
export async function areNotificationsEnabled(): Promise<boolean> {
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted';
}

/**
 * Request notification permissions
 */
export async function requestPermissions(): Promise<boolean> {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

// ═══════════════════════════════════════════════════════════════════════════
// SETTINGS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get notification settings
 */
export async function getNotificationSettings(): Promise<NotificationSettings> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEYS.NOTIFICATION_SETTINGS);
    if (stored) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
    }
    return DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/**
 * Update notification settings
 */
export async function updateNotificationSettings(
  updates: Partial<NotificationSettings>
): Promise<void> {
  const current = await getNotificationSettings();
  const newSettings = { ...current, ...updates };
  
  await AsyncStorage.setItem(
    STORAGE_KEYS.NOTIFICATION_SETTINGS,
    JSON.stringify(newSettings)
  );

  // Reschedule notifications based on new settings
  if (updates.streakReminders !== undefined || updates.reminderTime !== undefined) {
    if (newSettings.streakReminders) {
      await scheduleStreakReminder(newSettings.reminderTime);
    } else {
      await cancelStreakReminders();
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// SCHEDULED NOTIFICATIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Schedule daily streak reminder
 */
export async function scheduleStreakReminder(time: string = '19:00'): Promise<void> {
  // Cancel existing streak reminders first
  await cancelStreakReminders();

  const [hours, minutes] = time.split(':').map(Number);

  await Notifications.scheduleNotificationAsync({
    content: {
      title: '🔥 Keep your streak alive!',
      body: "Don't forget to practice Chinese today. Even 5 minutes helps!",
      data: { type: 'streak_reminder' },
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: hours,
      minute: minutes,
    },
    identifier: 'streak-reminder',
  });

  console.log('[Notifications] Streak reminder scheduled for', time);
}

/**
 * Cancel streak reminders
 */
export async function cancelStreakReminders(): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync('streak-reminder');
}

/**
 * Schedule usage reset notification for first of next month
 */
export async function scheduleUsageResetNotification(): Promise<void> {
  const settings = await getNotificationSettings();
  if (!settings.usageResetAlerts) return;

  // Cancel existing
  await Notifications.cancelScheduledNotificationAsync('usage-reset');

  // Calculate first of next month at 9 AM
  const now = new Date();
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1, 9, 0, 0);
  
  const secondsUntil = Math.floor((nextMonth.getTime() - now.getTime()) / 1000);
  
  if (secondsUntil > 0) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '✨ Your AI Tutor is ready!',
        body: 'Your monthly usage has reset. Time to create a new personalized lesson!',
        data: { type: 'usage_reset' },
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: secondsUntil,
      },
      identifier: 'usage-reset',
    });

    console.log('[Notifications] Usage reset notification scheduled');
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// IMMEDIATE NOTIFICATIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Show an immediate local notification
 */
export async function showLocalNotification(
  title: string,
  body: string,
  data?: Record<string, unknown>
): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data: data ?? {},
      sound: true,
    },
    trigger: null, // Immediate
  });
}

/**
 * Send streak milestone notification
 */
export async function notifyStreakMilestone(days: number): Promise<void> {
  const milestoneMessages: Record<number, string> = {
    7: "One week strong! 🎉 You're building a great habit.",
    30: "One month! 🏆 Your dedication is paying off.",
    100: "100 days! 🌟 You're a true HanziMaster!",
    365: "ONE YEAR! 👑 Incredible achievement!",
  };

  const message = milestoneMessages[days];
  if (message) {
    await showLocalNotification(`🔥 ${days} Day Streak!`, message, {
      type: 'streak_milestone',
      days,
    });
  }
}

/**
 * Send lesson completion notification (for background completion)
 */
export async function notifyLessonComplete(
  lessonTitle: string,
  xpEarned: number
): Promise<void> {
  await showLocalNotification(
    '✅ Lesson Complete!',
    `${lessonTitle} - +${xpEarned} XP earned`,
    { type: 'lesson_complete' }
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// LISTENERS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Add listener for notification received (foreground)
 */
export function addNotificationReceivedListener(
  callback: (notification: Notifications.Notification) => void
): Notifications.Subscription {
  return Notifications.addNotificationReceivedListener(callback);
}

/**
 * Add listener for notification response (when tapped)
 */
export function addNotificationResponseListener(
  callback: (response: Notifications.NotificationResponse) => void
): Notifications.Subscription {
  return Notifications.addNotificationResponseReceivedListener(callback);
}

// ═══════════════════════════════════════════════════════════════════════════
// TOKEN MANAGEMENT
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get the current push token
 */
export function getPushToken(): string | null {
  return expoPushToken;
}

/**
 * Get stored push token (from AsyncStorage)
 */
export async function getStoredPushToken(): Promise<string | null> {
  return AsyncStorage.getItem(STORAGE_KEYS.PUSH_TOKEN);
}

// ═══════════════════════════════════════════════════════════════════════════
// BADGE MANAGEMENT
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Set app badge number
 */
export async function setBadgeCount(count: number): Promise<void> {
  await Notifications.setBadgeCountAsync(count);
}

/**
 * Clear app badge
 */
export async function clearBadge(): Promise<void> {
  await Notifications.setBadgeCountAsync(0);
}
