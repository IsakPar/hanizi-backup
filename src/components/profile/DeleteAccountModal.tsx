/**
 * DeleteAccountModal
 * 
 * GDPR-compliant account deletion with 30-day grace period.
 * - Guest accounts: Immediate deletion
 * - Email accounts: Soft delete + confirmation email + 30-day restore window
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { AlertTriangle, X, Check } from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';

interface DeleteAccountModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  isGuest: boolean;
  userEmail?: string;
}

type ModalState = 'confirm' | 'loading' | 'success' | 'error';

export function DeleteAccountModal({
  visible,
  onClose,
  onConfirm,
  isGuest,
  userEmail,
}: DeleteAccountModalProps) {
  const [state, setState] = useState<ModalState>('confirm');
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setState('loading');
    setError(null);
    
    try {
      await onConfirm();
      setState('success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setState('error');
    }
  };

  const handleClose = () => {
    // Reset state when closing
    setState('confirm');
    setError(null);
    onClose();
  };

  // Success state - only shown for email accounts (guest goes straight to app reset)
  if (state === 'success' && !isGuest) {
    return (
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={handleClose}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <View style={[styles.iconContainer, styles.successIcon]}>
              <Check size={32} color={colors.jade} />
            </View>
            
            <Text style={styles.title}>Deletion Scheduled</Text>
            
            <Text style={styles.description}>
              A confirmation email has been sent to{'\n'}
              <Text style={styles.emailHighlight}>{userEmail}</Text>
            </Text>
            
            <Text style={styles.subtext}>
              Your account will be deleted in 30 days.{'\n'}
              You can restore it from the email if needed.
            </Text>
            
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleClose}
            >
              <Text style={styles.primaryButtonText}>Got it</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          {/* Close button */}
          <TouchableOpacity
            style={styles.closeButton}
            onPress={handleClose}
            disabled={state === 'loading'}
          >
            <X size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          {/* Warning icon */}
          <View style={[styles.iconContainer, styles.warningIcon]}>
            <AlertTriangle size={32} color={colors.vermilion} />
          </View>

          {/* Title */}
          <Text style={styles.title}>Delete Account</Text>

          {/* Description - different for guest vs email */}
          {isGuest ? (
            <>
              <Text style={styles.description}>
                This will <Text style={styles.bold}>immediately</Text> and permanently delete:
              </Text>
              
              <View style={styles.bulletList}>
                <Text style={styles.bulletItem}>• All your learning progress</Text>
                <Text style={styles.bulletItem}>• Your vocabulary data</Text>
                <Text style={styles.bulletItem}>• Any stored preferences</Text>
              </View>
              
              <Text style={styles.warning}>
                ⚠️ This action cannot be undone.
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.description}>
                Your account will be deleted within <Text style={styles.bold}>30 days</Text>.
              </Text>
              
              <View style={styles.bulletList}>
                <Text style={styles.bulletItem}>• A confirmation email will be sent to you</Text>
                <Text style={styles.bulletItem}>• You can restore your account from the email</Text>
                <Text style={styles.bulletItem}>• After 30 days, deletion is permanent</Text>
              </View>
              
              <Text style={styles.infoText}>
                Changed your mind? Just click the restore link in the email.
              </Text>
            </>
          )}

          {/* Error state */}
          {state === 'error' && error && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Buttons */}
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleClose}
              disabled={state === 'loading'}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.deleteButton,
                state === 'loading' && styles.buttonDisabled,
              ]}
              onPress={handleConfirm}
              disabled={state === 'loading'}
            >
              {state === 'loading' ? (
                <ActivityIndicator size="small" color={colors.surface} />
              ) : (
                <Text style={styles.deleteButtonText}>
                  {isGuest ? 'Delete Now' : 'Request Deletion'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  modal: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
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
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  warningIcon: {
    backgroundColor: colors.vermilion + '15',
  },
  successIcon: {
    backgroundColor: colors.jade + '15',
  },
  title: {
    ...typography.h2,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  description: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  bold: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emailHighlight: {
    fontWeight: '600',
    color: colors.textPrimary,
  },
  bulletList: {
    alignSelf: 'stretch',
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
  },
  bulletItem: {
    ...typography.secondary,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  warning: {
    ...typography.bodyMedium,
    color: colors.vermilion,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  infoText: {
    ...typography.caption,
    color: colors.jade,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  subtext: {
    ...typography.secondary,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
    lineHeight: 22,
  },
  errorContainer: {
    backgroundColor: colors.vermilion + '10',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    alignSelf: 'stretch',
  },
  errorText: {
    ...typography.caption,
    color: colors.vermilion,
    textAlign: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.md,
    alignSelf: 'stretch',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.surfaceSecondary,
    alignItems: 'center',
  },
  cancelButtonText: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
  deleteButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.vermilion,
    alignItems: 'center',
  },
  deleteButtonText: {
    ...typography.bodyMedium,
    color: colors.surface,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  primaryButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xxl,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.jade,
    alignItems: 'center',
  },
  primaryButtonText: {
    ...typography.bodyMedium,
    color: colors.surface,
  },
});
