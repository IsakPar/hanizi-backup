/**
 * ProfileSettingsModal - Edit profile settings
 *
 * Allows users to:
 * - Change their display name
 * - Pick an avatar emoji OR upload a photo
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Pressable,
  Platform,
  KeyboardAvoidingView,
  Image,
  Alert,
} from 'react-native';
import Animated, { FadeIn, SlideInDown, FadeInDown } from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { X, Check, User, ChevronRight, Camera, Image as ImageIcon } from 'lucide-react-native';

// Lazy load ImagePicker to prevent crash if native module not available
let ImagePicker: typeof import('expo-image-picker') | null = null;
let imagePickerAvailable = false;

try {
  ImagePicker = require('expo-image-picker');
  imagePickerAvailable = true;
} catch (e) {
  console.warn('[ProfileSettingsModal] expo-image-picker not available - photo features disabled');
}
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';

// Storage keys
const STORAGE_KEYS = {
  userName: 'profile_user_name',
  userAvatar: 'profile_user_avatar',
  avatarType: 'profile_avatar_type', // 'emoji' or 'image'
};

// Avatar emoji options
const AVATAR_EMOJIS = [
  '🧑‍🎓', '👨‍🎓', '👩‍🎓', '🧒', '👦', '👧',
  '🐼', '🐉', '🎋', '🏮', '🎎', '🧧',
  '📚', '✨', '🌸', '🍵', '🥢', '🎌',
  '🦊', '🐯', '🐻', '🐰', '🦁', '🐨',
];

interface ProfileSettingsModalProps {
  visible: boolean;
  onClose: () => void;
  currentName: string;
  currentAvatar: string;
  currentHskLevel: number; // Still passed but not editable - shown as read-only
  onSave: (name: string, avatar: string, hskLevel: number) => void;
}

export function ProfileSettingsModal({
  visible,
  onClose,
  currentName,
  currentAvatar,
  currentHskLevel,
  onSave,
}: ProfileSettingsModalProps) {
  const [name, setName] = useState(currentName);
  const [avatar, setAvatar] = useState(currentAvatar);
  const [avatarType, setAvatarType] = useState<'emoji' | 'image'>('emoji');
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  // Determine if current avatar is an image URI
  const isImageUri = (val: string) => val.startsWith('file://') || val.startsWith('content://') || val.startsWith('http');

  // Reset state when modal opens
  useEffect(() => {
    if (visible) {
      setName(currentName);
      setAvatar(currentAvatar);
      setAvatarType(isImageUri(currentAvatar) ? 'image' : 'emoji');
      setShowAvatarPicker(false);
    }
  }, [visible, currentName, currentAvatar]);

  // Handle save
  const handleSave = useCallback(async () => {
    try {
      // Save to AsyncStorage
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.userName, name),
        AsyncStorage.setItem(STORAGE_KEYS.userAvatar, avatar),
        AsyncStorage.setItem(STORAGE_KEYS.avatarType, avatarType),
      ]);

      onSave(name, avatar, currentHskLevel); // Pass through unchanged HSK level
      onClose();
    } catch (err) {
      console.error('Failed to save profile settings:', err);
    }
  }, [name, avatar, avatarType, currentHskLevel, onSave, onClose]);

  // Pick image from library
  const pickImage = useCallback(async () => {
    if (!imagePickerAvailable || !ImagePicker) {
      Alert.alert('Not Available', 'Photo selection requires a new app build. Please use an emoji avatar for now.');
      return;
    }

    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please allow access to your photo library to upload an avatar.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setAvatar(result.assets[0].uri);
        setAvatarType('image');
        setShowAvatarPicker(false);
      }
    } catch (err) {
      console.error('Image picker error:', err);
      Alert.alert('Error', 'Failed to pick image. Try using an emoji avatar instead.');
    }
  }, []);

  // Take photo with camera
  const takePhoto = useCallback(async () => {
    if (!imagePickerAvailable || !ImagePicker) {
      Alert.alert('Not Available', 'Camera requires a new app build. Please use an emoji avatar for now.');
      return;
    }

    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please allow camera access to take a photo.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setAvatar(result.assets[0].uri);
        setAvatarType('image');
        setShowAvatarPicker(false);
      }
    } catch (err) {
      console.error('Camera error:', err);
      Alert.alert('Error', 'Failed to take photo. Try using an emoji avatar instead.');
    }
  }, []);

  // Check if anything changed
  const hasChanges = name !== currentName || avatar !== currentAvatar;

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <Animated.View entering={FadeIn.duration(200)} style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

          <Animated.View entering={SlideInDown.duration(300)} style={styles.modal}>
            {/* Header */}
            <View style={styles.header}>
              <TouchableOpacity onPress={onClose} style={styles.headerBtn}>
                <X size={22} color={colors.textSecondary} />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Profile Settings</Text>
              <TouchableOpacity
                onPress={handleSave}
                style={[styles.headerBtn, !hasChanges && styles.headerBtnDisabled]}
                disabled={!hasChanges}
              >
                <Check size={22} color={hasChanges ? colors.jade : colors.textTertiary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.content}
              contentContainerStyle={styles.contentInner}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Avatar Section */}
              <Animated.View entering={FadeInDown.delay(100).duration(300)} style={styles.section}>
                <Text style={styles.sectionLabel}>AVATAR</Text>
                <TouchableOpacity
                  style={styles.avatarSelector}
                  onPress={() => setShowAvatarPicker(!showAvatarPicker)}
                  activeOpacity={0.7}
                >
                  <View style={styles.avatarPreview}>
                    {avatarType === 'image' && isImageUri(avatar) ? (
                      <Image source={{ uri: avatar }} style={styles.avatarImage} />
                    ) : (
                      <Text style={styles.avatarEmoji}>{avatar}</Text>
                    )}
                  </View>
                  <View style={styles.avatarSelectorContent}>
                    <Text style={styles.avatarSelectorTitle}>Choose Avatar</Text>
                    <Text style={styles.avatarSelectorSubtitle}>
                      {avatarType === 'image' ? 'Custom photo' : 'Emoji avatar'}
                    </Text>
                  </View>
                  <ChevronRight
                    size={20}
                    color={colors.textTertiary}
                    style={{ transform: [{ rotate: showAvatarPicker ? '90deg' : '0deg' }] }}
                  />
                </TouchableOpacity>

                {/* Avatar Picker */}
                {showAvatarPicker && (
                  <Animated.View entering={FadeIn.duration(200)} style={styles.avatarPickerContainer}>
                    {/* Photo Options */}
                    <View style={styles.photoOptions}>
                      <TouchableOpacity
                        style={[styles.photoOptionBtn, !imagePickerAvailable && styles.photoOptionDisabled]}
                        onPress={pickImage}
                      >
                        <View style={styles.photoOptionIcon}>
                          <ImageIcon size={20} color={imagePickerAvailable ? colors.jade : colors.textTertiary} />
                        </View>
                        <Text style={[styles.photoOptionText, !imagePickerAvailable && styles.photoOptionTextDisabled]}>
                          {imagePickerAvailable ? 'Choose Photo' : 'Not Available'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.photoOptionBtn, !imagePickerAvailable && styles.photoOptionDisabled]}
                        onPress={takePhoto}
                      >
                        <View style={styles.photoOptionIcon}>
                          <Camera size={20} color={imagePickerAvailable ? colors.vermilion : colors.textTertiary} />
                        </View>
                        <Text style={[styles.photoOptionText, !imagePickerAvailable && styles.photoOptionTextDisabled]}>
                          {imagePickerAvailable ? 'Take Photo' : 'Not Available'}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Divider */}
                    <View style={styles.divider}>
                      <View style={styles.dividerLine} />
                      <Text style={styles.dividerText}>or choose an emoji</Text>
                      <View style={styles.dividerLine} />
                    </View>

                    {/* Emoji Grid */}
                    <View style={styles.pickerGrid}>
                      {AVATAR_EMOJIS.map((emoji) => (
                        <TouchableOpacity
                          key={emoji}
                          style={[
                            styles.emojiOption,
                            avatarType === 'emoji' && avatar === emoji && styles.emojiOptionSelected,
                          ]}
                          onPress={() => {
                            setAvatar(emoji);
                            setAvatarType('emoji');
                            setShowAvatarPicker(false);
                          }}
                        >
                          <Text style={styles.emojiText}>{emoji}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </Animated.View>
                )}
              </Animated.View>

              {/* Name Section */}
              <Animated.View entering={FadeInDown.delay(150).duration(300)} style={styles.section}>
                <Text style={styles.sectionLabel}>DISPLAY NAME</Text>
                <View style={styles.inputContainer}>
                  <User size={18} color={colors.textTertiary} />
                  <TextInput
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                    placeholder="Enter your name"
                    placeholderTextColor={colors.textTertiary}
                    maxLength={30}
                    autoCapitalize="words"
                    returnKeyType="done"
                  />
                </View>
              </Animated.View>

              {/* HSK Level - Read Only Info */}
              <Animated.View entering={FadeInDown.delay(200).duration(300)} style={styles.infoSection}>
                <Text style={styles.infoTitle}>Your Level: HSK {currentHskLevel}</Text>
                <Text style={styles.infoText}>
                  Your HSK level is determined by your learning progress and cannot be manually changed.
                  Keep practicing to advance!
                </Text>
              </Animated.View>
            </ScrollView>

            {/* Save Button */}
            <View style={styles.footer}>
              <TouchableOpacity
                style={[styles.saveBtn, !hasChanges && styles.saveBtnDisabled]}
                onPress={handleSave}
                disabled={!hasChanges}
                activeOpacity={0.8}
              >
                <Text style={[styles.saveBtnText, !hasChanges && styles.saveBtnTextDisabled]}>
                  Save Changes
                </Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// Static helper to load profile settings
export async function loadProfileSettings(): Promise<{
  name: string;
  avatar: string;
  hskLevel: number;
}> {
  try {
    const [name, avatar] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEYS.userName),
      AsyncStorage.getItem(STORAGE_KEYS.userAvatar),
    ]);

    return {
      name: name || 'Learner',
      avatar: avatar || '🧑‍🎓',
      hskLevel: 1, // This is now always derived from practice data, not stored
    };
  } catch (err) {
    return { name: 'Learner', avatar: '🧑‍🎓', hskLevel: 1 };
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: colors.background,
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    maxHeight: '85%',
    paddingBottom: Platform.OS === 'ios' ? 34 : spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerBtn: {
    padding: spacing.sm,
  },
  headerBtnDisabled: {
    opacity: 0.5,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  content: {
    flexGrow: 0,
  },
  contentInner: {
    padding: spacing.xl,
    gap: spacing.xl,
  },
  section: {
    gap: spacing.sm,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textTertiary,
    letterSpacing: 1.5,
    marginBottom: spacing.xs,
  },
  // Avatar
  avatarSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  avatarPreview: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    overflow: 'hidden',
  },
  avatarImage: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  avatarEmoji: {
    fontSize: 32,
  },
  avatarSelectorContent: {
    flex: 1,
  },
  avatarSelectorTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  avatarSelectorSubtitle: {
    fontSize: 13,
    color: colors.textTertiary,
  },
  avatarPickerContainer: {
    marginTop: spacing.sm,
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  // Photo options
  photoOptions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  photoOptionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
  photoOptionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoOptionText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  photoOptionDisabled: {
    opacity: 0.5,
  },
  photoOptionTextDisabled: {
    color: colors.textTertiary,
  },
  // Divider
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontSize: 11,
    color: colors.textTertiary,
    marginHorizontal: spacing.md,
  },
  // Emoji grid
  pickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  emojiOption: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiOptionSelected: {
    backgroundColor: colors.vermilionSubtle,
    borderWidth: 2,
    borderColor: colors.vermilion,
  },
  emojiText: {
    fontSize: 22,
  },
  // Name Input
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    gap: spacing.md,
    ...shadows.sm,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: colors.textPrimary,
    padding: 0,
  },
  // Info section (for HSK level)
  infoSection: {
    backgroundColor: colors.goldSubtle,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.gold + '30',
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.gold,
    marginBottom: spacing.xs,
  },
  infoText: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  // Footer
  footer: {
    padding: spacing.xl,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  saveBtn: {
    backgroundColor: colors.vermilion,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    ...shadows.vermilionGlow,
  },
  saveBtnDisabled: {
    backgroundColor: colors.surfaceSecondary,
    shadowOpacity: 0,
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  saveBtnTextDisabled: {
    color: colors.textTertiary,
  },
});
