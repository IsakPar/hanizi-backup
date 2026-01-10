/**
 * Account Screen
 *
 * Third screen - optional account creation
 * Can skip to continue as anonymous
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, ArrowLeft, Mail, Lock, Cloud, TrendingUp, Zap } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing, borderRadius, typography } from '../../theme';

interface AccountScreenProps {
  userName: string;
  onComplete: () => void;
  onBack: () => void;
}

export function AccountScreen({ userName, onComplete, onBack }: AccountScreenProps) {
  const [showForm, setShowForm] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { signUp, createAnonymousUser, error, clearError } = useAuth();

  const handleCreateAccount = async () => {
    if (!email.trim() || !password) return;

    setIsSubmitting(true);
    clearError();

    try {
      await signUp({ email: email.trim(), password, name: userName });
      onComplete();
    } catch {
      // Error handled by context
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkip = async () => {
    setIsSubmitting(true);
    try {
      await createAnonymousUser();
      onComplete();
    } catch {
      // Error handled by context
    } finally {
      setIsSubmitting(false);
    }
  };

  if (showForm) {
    return (
      <LinearGradient
        colors={[colors.backgroundDeep, colors.background]}
        style={styles.container}
      >
        <SafeAreaView style={styles.safeArea}>
          <KeyboardAvoidingView
            style={styles.keyboardView}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
              {/* Header */}
              <View style={styles.header}>
                <TouchableOpacity onPress={() => setShowForm(false)} style={styles.backButton}>
                  <ArrowLeft size={24} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>

              {/* Form */}
              <View style={styles.formContent}>
                <Text style={styles.formTitle}>Create your account</Text>

                {error && (
                  <View style={styles.errorContainer}>
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                )}

                <View style={styles.inputGroup}>
                  <View style={styles.inputContainer}>
                    <Mail size={20} color={colors.textTertiary} />
                    <TextInput
                      style={styles.input}
                      placeholder="Email"
                      placeholderTextColor={colors.textTertiary}
                      value={email}
                      onChangeText={setEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      editable={!isSubmitting}
                    />
                  </View>

                  <View style={styles.inputContainer}>
                    <Lock size={20} color={colors.textTertiary} />
                    <TextInput
                      style={styles.input}
                      placeholder="Password"
                      placeholderTextColor={colors.textTertiary}
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry
                      editable={!isSubmitting}
                    />
                  </View>
                </View>

                <TouchableOpacity
                  onPress={handleCreateAccount}
                  disabled={isSubmitting || !email.trim() || !password}
                  style={styles.createButton}
                >
                  <LinearGradient
                    colors={[colors.vermilion, colors.vermilionDark]}
                    style={[styles.createGradient, isSubmitting && styles.buttonDisabled]}
                  >
                    {isSubmitting ? (
                      <ActivityIndicator color="#FFF" />
                    ) : (
                      <>
                        <Text style={styles.createText}>Create Account</Text>
                        <ArrowRight size={20} color="#FFF" />
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={[colors.backgroundDeep, colors.background]}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <ArrowLeft size={24} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Content */}
        <View style={styles.content}>
          {/* Personalized greeting */}
          <Animated.View entering={FadeIn.duration(600)} style={styles.greetingSection}>
            <Text style={styles.greetingName}>Hey {userName}! 👋</Text>
            <Text style={styles.greetingSubtext}>One more thing...</Text>
          </Animated.View>

          {/* Question */}
          <Animated.Text entering={FadeInDown.delay(200).duration(600)} style={styles.question}>
            Save your progress to the cloud?
          </Animated.Text>

          {/* Benefits */}
          <Animated.View entering={FadeInDown.delay(400).duration(600)} style={styles.benefits}>
            <View style={styles.benefitRow}>
              <View style={styles.benefitIcon}>
                <Cloud size={20} color={colors.jade} />
              </View>
              <View style={styles.benefitText}>
                <Text style={styles.benefitTitle}>Sync everywhere</Text>
                <Text style={styles.benefitDesc}>Pick up where you left off on any device</Text>
              </View>
            </View>

            <View style={styles.benefitRow}>
              <View style={styles.benefitIcon}>
                <TrendingUp size={20} color={colors.vermilion} />
              </View>
              <View style={styles.benefitText}>
                <Text style={styles.benefitTitle}>Track your streaks</Text>
                <Text style={styles.benefitDesc}>Keep your learning momentum going</Text>
              </View>
            </View>

            <View style={styles.benefitRow}>
              <View style={styles.benefitIcon}>
                <Zap size={20} color={colors.gold} />
              </View>
              <View style={styles.benefitText}>
                <Text style={styles.benefitTitle}>Personalized insights</Text>
                <Text style={styles.benefitDesc}>Get recommendations based on your progress</Text>
              </View>
            </View>
          </Animated.View>
        </View>

        {/* Bottom */}
        <Animated.View entering={FadeInDown.delay(600).duration(600)} style={styles.bottom}>
          <TouchableOpacity
            onPress={() => setShowForm(true)}
            disabled={isSubmitting}
            style={styles.primaryButton}
          >
            <LinearGradient
              colors={[colors.vermilion, colors.vermilionDark]}
              style={styles.primaryGradient}
            >
              <Text style={styles.primaryText}>Create Free Account</Text>
              <ArrowRight size={20} color="#FFF" />
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleSkip}
            disabled={isSubmitting}
            style={styles.skipButton}
          >
            {isSubmitting ? (
              <ActivityIndicator color={colors.textSecondary} />
            ) : (
              <Text style={styles.skipText}>Maybe later</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.skipNote}>
            Without an account, your progress won't sync to the cloud
          </Text>
        </Animated.View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
  },
  greetingSection: {
    marginBottom: spacing.xl,
  },
  greetingName: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  greetingSubtext: {
    fontSize: 18,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  question: {
    ...typography.h2,
    marginBottom: spacing.xl,
  },
  benefits: {
    gap: spacing.lg,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  benefitIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitText: {
    flex: 1,
  },
  benefitTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  benefitDesc: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  bottom: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    alignItems: 'center',
  },
  primaryButton: {
    width: '100%',
    marginBottom: spacing.md,
  },
  primaryGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.full,
    gap: spacing.sm,
  },
  primaryText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '600',
  },
  skipButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  skipText: {
    fontSize: 16,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  skipNote: {
    fontSize: 12,
    color: colors.textTertiary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  // Form styles
  formContent: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
  },
  formTitle: {
    ...typography.h2,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  errorContainer: {
    backgroundColor: colors.vermilionSubtle,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  errorText: {
    color: colors.vermilion,
    fontSize: 14,
    textAlign: 'center',
  },
  inputGroup: {
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    paddingVertical: spacing.md,
    fontSize: 16,
    color: colors.textPrimary,
  },
  createButton: {
    width: '100%',
  },
  createGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.full,
    gap: spacing.sm,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  createText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '600',
  },
});
