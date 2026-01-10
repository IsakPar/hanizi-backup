/**
 * LessonSettings - Modal for lesson preferences
 *
 * Toggle Pinyin visibility, Audio auto-play, and Haptics feedback during lessons.
 * Settings are persisted to AsyncStorage.
 */

import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Pressable,
  Switch,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Settings, X, Type, Volume2, Vibrate, Music } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';

const SETTINGS_STORAGE_KEY = '@lesson_settings';

export interface LessonSettingsState {
  showPinyin: boolean;
  autoPlayAudio: boolean;
  hapticsEnabled: boolean;
  soundEnabled: boolean;
}

export const defaultLessonSettings: LessonSettingsState = {
  showPinyin: true,
  autoPlayAudio: false,
  hapticsEnabled: true,
  soundEnabled: true,
};

// Load settings from storage
export async function loadLessonSettings(): Promise<LessonSettingsState> {
  try {
    const stored = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
    if (stored) {
      return { ...defaultLessonSettings, ...JSON.parse(stored) };
    }
  } catch (error) {
    console.warn('[LessonSettings] Failed to load settings:', error);
  }
  return defaultLessonSettings;
}

// Save settings to storage
export async function saveLessonSettings(settings: LessonSettingsState): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn('[LessonSettings] Failed to save settings:', error);
  }
}

interface LessonSettingsProps {
  visible: boolean;
  settings: LessonSettingsState;
  onSettingsChange: (settings: LessonSettingsState) => void;
  onClose: () => void;
}

export function LessonSettings({
  visible,
  settings,
  onSettingsChange,
  onClose,
}: LessonSettingsProps) {
  const updateSetting = <K extends keyof LessonSettingsState>(
    key: K,
    value: LessonSettingsState[K]
  ) => {
    onSettingsChange({ ...settings, [key]: value });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <View style={styles.container}>
          <Pressable style={styles.modal} onPress={() => {}}>
            <LinearGradient
              colors={['#FFFFFF', '#FAFAF9']}
              style={styles.gradient}
            >
              {/* Header */}
              <View style={styles.header}>
                <View style={styles.headerLeft}>
                  <View style={styles.iconContainer}>
                    <Settings size={20} color={colors.vermilion} />
                  </View>
                  <Text style={styles.title}>Lesson Settings</Text>
                </View>
                <TouchableOpacity
                  onPress={onClose}
                  style={styles.closeButton}
                  activeOpacity={0.7}
                >
                  <X size={20} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Settings list */}
              <View style={styles.settingsList}>
                {/* Show Pinyin */}
                <View style={styles.settingRow}>
                  <View style={styles.settingInfo}>
                    <View style={[styles.settingIcon, { backgroundColor: colors.jadeSubtle }]}>
                      <Type size={18} color={colors.jade} />
                    </View>
                    <View>
                      <Text style={styles.settingLabel}>Show Pinyin</Text>
                      <Text style={styles.settingDescription}>
                        Display pronunciation hints
                      </Text>
                    </View>
                  </View>
                  <Switch
                    value={settings.showPinyin}
                    onValueChange={(value) => updateSetting('showPinyin', value)}
                    trackColor={{ false: colors.border, true: colors.jade + '60' }}
                    thumbColor={settings.showPinyin ? colors.jade : colors.textTertiary}
                  />
                </View>

                <View style={styles.divider} />

                {/* Auto-play Audio */}
                <View style={styles.settingRow}>
                  <View style={styles.settingInfo}>
                    <View style={[styles.settingIcon, { backgroundColor: colors.vermilionSubtle }]}>
                      <Volume2 size={18} color={colors.vermilion} />
                    </View>
                    <View>
                      <Text style={styles.settingLabel}>Auto-play Audio</Text>
                      <Text style={styles.settingDescription}>
                        Play audio automatically
                      </Text>
                    </View>
                  </View>
                  <Switch
                    value={settings.autoPlayAudio}
                    onValueChange={(value) => updateSetting('autoPlayAudio', value)}
                    trackColor={{ false: colors.border, true: colors.vermilion + '60' }}
                    thumbColor={settings.autoPlayAudio ? colors.vermilion : colors.textTertiary}
                  />
                </View>

                <View style={styles.divider} />

                {/* Haptic Feedback */}
                <View style={styles.settingRow}>
                  <View style={styles.settingInfo}>
                    <View style={[styles.settingIcon, { backgroundColor: colors.goldSubtle }]}>
                      <Vibrate size={18} color={colors.gold} />
                    </View>
                    <View>
                      <Text style={styles.settingLabel}>Haptic Feedback</Text>
                      <Text style={styles.settingDescription}>
                        Vibrate on interactions
                      </Text>
                    </View>
                  </View>
                  <Switch
                    value={settings.hapticsEnabled}
                    onValueChange={(value) => updateSetting('hapticsEnabled', value)}
                    trackColor={{ false: colors.border, true: colors.gold + '60' }}
                    thumbColor={settings.hapticsEnabled ? colors.gold : colors.textTertiary}
                  />
                </View>

                <View style={styles.divider} />

                {/* Sound Effects */}
                <View style={styles.settingRow}>
                  <View style={styles.settingInfo}>
                    <View style={[styles.settingIcon, { backgroundColor: colors.jadeSubtle }]}>
                      <Music size={18} color={colors.jade} />
                    </View>
                    <View>
                      <Text style={styles.settingLabel}>Sound Effects</Text>
                      <Text style={styles.settingDescription}>
                        Play sounds for feedback
                      </Text>
                    </View>
                  </View>
                  <Switch
                    value={settings.soundEnabled}
                    onValueChange={(value) => updateSetting('soundEnabled', value)}
                    trackColor={{ false: colors.border, true: colors.jade + '60' }}
                    thumbColor={settings.soundEnabled ? colors.jade : colors.textTertiary}
                  />
                </View>
              </View>
            </LinearGradient>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: '90%',
    maxWidth: 380,
  },
  modal: {
    borderRadius: borderRadius.xxl,
    ...shadows.lg,
  },
  gradient: {
    borderRadius: borderRadius.xxl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xl,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.vermilionSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.h3,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsList: {
    gap: spacing.md,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingLabel: {
    ...typography.bodyMedium,
    marginBottom: 2,
  },
  settingDescription: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
});
