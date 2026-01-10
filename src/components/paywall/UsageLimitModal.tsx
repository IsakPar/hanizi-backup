/**
 * Usage Limit Modal
 *
 * Soft paywall shown when user hits their monthly limit
 * Shows timer until reset + option to notify + upgrade option
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Switch,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Clock, Bell, Sparkles, X } from 'lucide-react-native';
import Animated, { FadeIn, FadeInUp, FadeInDown } from 'react-native-reanimated';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing, borderRadius, typography } from '../../theme';

interface UsageLimitModalProps {
  visible: boolean;
  onClose: () => void;
  onUpgrade: () => void;
  type: 'aiTutor' | 'stories';
}

export function UsageLimitModal({ visible, onClose, onUpgrade, type }: UsageLimitModalProps) {
  const { usageStatus, setResetNotification } = useAuth();
  const [notifyEnabled, setNotifyEnabled] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState('');

  const usageData = type === 'aiTutor' ? usageStatus?.aiTutor : usageStatus?.stories;
  const featureName = type === 'aiTutor' ? 'AI Tutor Lessons' : 'Stories';
  const featureIcon = type === 'aiTutor' ? '🎓' : '📖';
  const isPremium = usageStatus?.isPremium ?? false;

  // Calculate time remaining until reset
  useEffect(() => {
    if (!usageData?.resetsAt) return;

    const updateTimer = () => {
      const now = new Date();
      const resetDate = new Date(usageData.resetsAt);
      const diff = resetDate.getTime() - now.getTime();

      if (diff <= 0) {
        setTimeRemaining('Resetting soon...');
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      if (days > 0) {
        setTimeRemaining(`${days}d ${hours}h ${minutes}m`);
      } else if (hours > 0) {
        setTimeRemaining(`${hours}h ${minutes}m`);
      } else {
        setTimeRemaining(`${minutes}m`);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [usageData?.resetsAt]);

  const handleNotifyToggle = async (value: boolean) => {
    setNotifyEnabled(value);
    await setResetNotification(value);
  };

  const resetDate = useMemo(() => {
    if (!usageData?.resetsAt) return '';
    const date = new Date(usageData.resetsAt);
    return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
  }, [usageData?.resetsAt]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View entering={FadeInUp.duration(400)} style={styles.container}>
          {/* Close button */}
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <X size={24} color={colors.textSecondary} />
          </TouchableOpacity>

          {/* Icon */}
          <Animated.View entering={FadeIn.delay(100)} style={styles.iconContainer}>
            <Text style={styles.featureIcon}>{featureIcon}</Text>
          </Animated.View>

          {/* Title */}
          <Animated.Text entering={FadeInDown.delay(200)} style={styles.title}>
            {isPremium ? 'Fair Use Limit Reached' : 'Monthly Limit Reached'}
          </Animated.Text>

          {/* Description */}
          <Animated.Text entering={FadeInDown.delay(300)} style={styles.description}>
            {isPremium ? (
              // Premium user hit 2000 limit (abuse protection)
              `You've reached this month's fair use limit for ${featureName.toLowerCase()}. This helps us maintain service quality for all users.\n\nYour limit resets on `
            ) : (
              // Free user hit 5 limit
              `You've used all ${usageData?.limit} free ${featureName.toLowerCase()} this month.\nYour limit resets on `
            )}
            <Text style={styles.highlight}>{resetDate}</Text>.
          </Animated.Text>

          {/* Timer */}
          <Animated.View entering={FadeInDown.delay(400)} style={styles.timerContainer}>
            <Clock size={20} color={colors.vermilion} />
            <Text style={styles.timerLabel}>Resets in</Text>
            <Text style={styles.timerValue}>{timeRemaining}</Text>
          </Animated.View>

          {/* Notification Toggle */}
          <Animated.View entering={FadeInDown.delay(500)} style={styles.notifyContainer}>
            <View style={styles.notifyLeft}>
              <Bell size={20} color={colors.textSecondary} />
              <Text style={styles.notifyText}>Notify me when it resets</Text>
            </View>
            <Switch
              value={notifyEnabled}
              onValueChange={handleNotifyToggle}
              trackColor={{ false: colors.border, true: colors.vermilion }}
              thumbColor="#FFF"
            />
          </Animated.View>

          {/* Upgrade Button - only for free users */}
          {!isPremium && (
            <Animated.View entering={FadeInDown.delay(600)} style={styles.upgradeContainer}>
              <TouchableOpacity onPress={onUpgrade} style={styles.upgradeButton}>
                <LinearGradient
                  colors={[colors.vermilion, colors.vermilionDark]}
                  style={styles.upgradeGradient}
                >
                  <Sparkles size={20} color="#FFF" />
                  <Text style={styles.upgradeText}>Upgrade to Master</Text>
                </LinearGradient>
              </TouchableOpacity>

              <Text style={styles.upgradeSubtext}>
                Unlimited {featureName.toLowerCase()} • No waiting
              </Text>
            </Animated.View>
          )}

          {/* Master user message */}
          {isPremium && (
            <Animated.View entering={FadeInDown.delay(600)} style={styles.premiumMessage}>
              <Text style={styles.premiumMessageText}>
                Thank you for being a Master member! 💎{'\n'}
                Your limit resets automatically.
              </Text>
            </Animated.View>
          )}

          {/* Close Link */}
          <Animated.View entering={FadeInDown.delay(700)}>
            <TouchableOpacity onPress={onClose} style={styles.closeLink}>
              <Text style={styles.closeLinkText}>
                {isPremium ? 'Got it' : "I'll wait for the reset"}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>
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
  container: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    padding: spacing.xs,
  },
  iconContainer: {
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  featureIcon: {
    fontSize: 56,
  },
  title: {
    ...typography.h2,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  description: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  highlight: {
    color: colors.vermilion,
    fontWeight: '600',
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.vermilionSubtle,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.full,
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  timerLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  timerValue: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.vermilion,
    fontVariant: ['tabular-nums'],
  },
  notifyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    backgroundColor: colors.background,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.lg,
  },
  notifyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  notifyText: {
    fontSize: 14,
    color: colors.textPrimary,
  },
  upgradeContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  upgradeButton: {
    width: '100%',
  },
  upgradeGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.full,
    gap: spacing.sm,
  },
  upgradeText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '600',
  },
  upgradeSubtext: {
    fontSize: 13,
    color: colors.textTertiary,
    marginTop: spacing.sm,
  },
  premiumMessage: {
    backgroundColor: colors.gold + '15',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.gold + '30',
  },
  premiumMessageText: {
    fontSize: 14,
    color: colors.gold,
    textAlign: 'center',
    fontWeight: '500',
  },
  closeLink: {
    paddingVertical: spacing.md,
  },
  closeLinkText: {
    fontSize: 15,
    color: colors.textSecondary,
  },
});
