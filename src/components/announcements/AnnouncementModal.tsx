/**
 * AnnouncementModal
 * 
 * A beautiful modal for displaying remote announcements.
 * Supports different types: message, update, maintenance, feature, urgent
 * 
 * Design: Clean, minimal, centered modal with type-specific styling.
 */

import React from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  Linking,
  Platform,
} from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { X } from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import type { Announcement, AnnouncementAction } from '../../services/announcements/types';

// ═══════════════════════════════════════════════════════════════════════════
// PROPS
// ═══════════════════════════════════════════════════════════════════════════

interface AnnouncementModalProps {
  announcement: Announcement | null;
  visible: boolean;
  onDismiss: () => void;
  onAction: (action: AnnouncementAction) => void;
}

// ═══════════════════════════════════════════════════════════════════════════
// STYLING BY TYPE
// ═══════════════════════════════════════════════════════════════════════════

const TYPE_STYLES = {
  message: {
    iconBg: colors.jadeSubtle,
    iconColor: colors.jade,
    primaryBg: colors.jade,
    primaryText: colors.surface,
  },
  update: {
    iconBg: colors.vermilionSubtle,
    iconColor: colors.vermilion,
    primaryBg: colors.vermilion,
    primaryText: colors.surface,
  },
  maintenance: {
    iconBg: colors.goldSubtle,
    iconColor: colors.gold,
    primaryBg: colors.gold,
    primaryText: colors.surface,
  },
  feature: {
    iconBg: colors.jadeSubtle,
    iconColor: colors.jade,
    primaryBg: colors.jade,
    primaryText: colors.surface,
  },
  urgent: {
    iconBg: colors.vermilionSubtle,
    iconColor: colors.vermilion,
    primaryBg: colors.vermilion,
    primaryText: colors.surface,
  },
};

const DEFAULT_ICONS = {
  message: '💬',
  update: '🚀',
  maintenance: '🔧',
  feature: '✨',
  urgent: '⚠️',
};

// ═══════════════════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════════════════

export function AnnouncementModal({
  announcement,
  visible,
  onDismiss,
  onAction,
}: AnnouncementModalProps) {
  if (!announcement) return null;

  const typeStyle = TYPE_STYLES[announcement.type] || TYPE_STYLES.message;
  const icon = announcement.icon || DEFAULT_ICONS[announcement.type] || '📢';

  const handlePrimaryAction = () => {
    if (announcement.primaryAction) {
      onAction(announcement.primaryAction);
    } else {
      onDismiss();
    }
  };

  const handleSecondaryAction = () => {
    if (announcement.secondaryAction) {
      onAction(announcement.secondaryAction);
    } else {
      onDismiss();
    }
  };

  const handleOverlayPress = () => {
    if (announcement.dismissible) {
      onDismiss();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={announcement.dismissible ? onDismiss : undefined}
    >
      <Animated.View entering={FadeIn.duration(200)} style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleOverlayPress} />
        
        <Animated.View 
          entering={SlideInDown.duration(300).springify()} 
          style={styles.modal}
        >
          {/* Close button (if dismissible) */}
          {announcement.dismissible && (
            <TouchableOpacity style={styles.closeButton} onPress={onDismiss}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          )}

          {/* Icon */}
          <View style={[styles.iconContainer, { backgroundColor: typeStyle.iconBg }]}>
            <Text style={styles.iconEmoji}>{icon}</Text>
          </View>

          {/* Title */}
          <Text style={styles.title}>{announcement.title}</Text>

          {/* Body */}
          <Text style={styles.body}>{announcement.body}</Text>

          {/* Image (if provided) */}
          {announcement.imageUrl && (
            <View style={styles.imageContainer}>
              {/* Would use Image component with imageUrl */}
            </View>
          )}

          {/* Actions */}
          <View style={styles.actions}>
            {/* Primary Button */}
            {(announcement.primaryButtonText || announcement.primaryAction) && (
              <TouchableOpacity
                style={[styles.primaryButton, { backgroundColor: typeStyle.primaryBg }]}
                onPress={handlePrimaryAction}
              >
                <Text style={[styles.primaryButtonText, { color: typeStyle.primaryText }]}>
                  {announcement.primaryButtonText || 'OK'}
                </Text>
              </TouchableOpacity>
            )}

            {/* Secondary Button */}
            {announcement.secondaryButtonText && (
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={handleSecondaryAction}
              >
                <Text style={styles.secondaryButtonText}>
                  {announcement.secondaryButtonText}
                </Text>
              </TouchableOpacity>
            )}

            {/* Default dismiss if no buttons specified */}
            {!announcement.primaryButtonText && !announcement.primaryAction && (
              <TouchableOpacity
                style={[styles.primaryButton, { backgroundColor: typeStyle.primaryBg }]}
                onPress={onDismiss}
              >
                <Text style={[styles.primaryButtonText, { color: typeStyle.primaryText }]}>
                  Got it
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════════════════

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  modal: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xxl,
    padding: spacing.xl,
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    ...shadows.lg,
  },
  closeButton: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    padding: spacing.sm,
    zIndex: 10,
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  iconEmoji: {
    fontSize: 36,
  },
  title: {
    ...typography.h2,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
    lineHeight: 24,
  },
  imageContainer: {
    width: '100%',
    height: 160,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.surfaceSecondary,
    marginBottom: spacing.xl,
    overflow: 'hidden',
  },
  actions: {
    width: '100%',
    gap: spacing.md,
  },
  primaryButton: {
    paddingVertical: spacing.md + 2,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
  },
  primaryButtonText: {
    ...typography.bodyMedium,
    fontWeight: '600',
  },
  secondaryButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    backgroundColor: colors.surfaceSecondary,
  },
  secondaryButtonText: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
});

export default AnnouncementModal;
