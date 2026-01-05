/**
 * ExitConfirmation - Modal to confirm leaving practice
 *
 * Premium design with blur backdrop.
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Pressable,
} from 'react-native';
import { AlertTriangle } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, typography, spacing, borderRadius, shadows } from '../../../theme';

interface ExitConfirmationProps {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  wordsCompleted: number;
}

export function ExitConfirmation({
  visible,
  onCancel,
  onConfirm,
  wordsCompleted,
}: ExitConfirmationProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <View style={styles.container}>
          <Pressable style={styles.modal} onPress={() => {}}>
            <LinearGradient
              colors={['#FFFFFF', '#FAFAF9']}
              style={styles.gradient}
            >
              {/* Icon */}
              <View style={styles.iconContainer}>
                <AlertTriangle size={32} color={colors.gold} />
              </View>

              {/* Title */}
              <Text style={styles.title}>Leave Practice?</Text>

              {/* Message */}
              <Text style={styles.message}>
                {wordsCompleted > 0
                  ? `You've completed ${wordsCompleted} word${wordsCompleted !== 1 ? 's' : ''} so far. Your progress will be saved.`
                  : 'Are you sure you want to leave? Your practice session will be cancelled.'}
              </Text>

              {/* Buttons */}
              <View style={styles.buttons}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={onCancel}
                  activeOpacity={0.7}
                >
                  <Text style={styles.cancelText}>Keep Practicing</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.confirmButton}
                  onPress={onConfirm}
                  activeOpacity={0.7}
                >
                  <Text style={styles.confirmText}>Leave</Text>
                </TouchableOpacity>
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
    width: '85%',
    maxWidth: 340,
  },
  modal: {
    borderRadius: borderRadius.xxl,
    ...shadows.lg,
  },
  gradient: {
    borderRadius: borderRadius.xxl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.goldSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.h2,
    marginBottom: spacing.md,
  },
  message: {
    ...typography.secondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.xl,
  },
  buttons: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: spacing.md,
    backgroundColor: colors.vermilion,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
  },
  cancelText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  confirmButton: {
    flex: 1,
    paddingVertical: spacing.md,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  confirmText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
});
