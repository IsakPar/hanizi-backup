/**
 * Auth Screen
 *
 * Combined login/signup with option to continue as guest
 * Prompted during onboarding but not blocking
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
import { Mail, Lock, User, Eye, EyeOff, ArrowRight, X } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing, borderRadius, typography } from '../../theme';

interface AuthScreenProps {
  onComplete: () => void;
  onSkip: () => void;
  showSkip?: boolean;
}

type AuthMode = 'signup' | 'signin';

export function AuthScreen({ onComplete, onSkip, showSkip = true }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { signUp, signIn, signInWithApple, signInWithGoogle, createAnonymousUser, error, clearError, isLoading } = useAuth();

  const handleSubmit = async () => {
    if (!email.trim() || !password) return;

    setIsSubmitting(true);
    clearError();

    try {
      if (mode === 'signup') {
        await signUp({ email: email.trim(), password, name: name.trim() || undefined });
      } else {
        await signIn({ email: email.trim(), password });
      }
      onComplete();
    } catch {
      // Error handled by context
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApple = async () => {
    clearError();
    try {
      await signInWithApple();
      onComplete();
    } catch {
      // Error handled by context
    }
  };

  const handleGoogle = async () => {
    clearError();
    try {
      await signInWithGoogle();
      onComplete();
    } catch {
      // Error handled by context
    }
  };

  const handleSkip = async () => {
    try {
      await createAnonymousUser();
      onSkip();
    } catch {
      // Error handled by context
    }
  };

  const isDisabled = isSubmitting || isLoading;

  return (
    <LinearGradient
      colors={[colors.background, colors.backgroundDeep]}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.keyboardView}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Skip Button */}
            {showSkip && (
              <TouchableOpacity
                onPress={handleSkip}
                style={styles.skipButton}
                disabled={isDisabled}
              >
                <Text style={styles.skipText}>Skip for now</Text>
              </TouchableOpacity>
            )}

            {/* Header */}
            <Animated.View entering={FadeIn.duration(600)} style={styles.header}>
              <Text style={styles.logo}>汉字</Text>
              <Text style={styles.title}>
                {mode === 'signup' ? 'Create Account' : 'Welcome Back'}
              </Text>
              <Text style={styles.subtitle}>
                {mode === 'signup'
                  ? 'Save your progress and sync across devices'
                  : 'Sign in to continue learning'}
              </Text>
            </Animated.View>

            {/* Benefits (only on signup) */}
            {mode === 'signup' && (
              <Animated.View entering={FadeInDown.delay(100).duration(400)} style={styles.benefits}>
                <View style={styles.benefit}>
                  <Text style={styles.benefitIcon}>☁️</Text>
                  <Text style={styles.benefitText}>Cloud sync across devices</Text>
                </View>
                <View style={styles.benefit}>
                  <Text style={styles.benefitIcon}>📊</Text>
                  <Text style={styles.benefitText}>Track your learning streaks</Text>
                </View>
                <View style={styles.benefit}>
                  <Text style={styles.benefitIcon}>🎯</Text>
                  <Text style={styles.benefitText}>Personalized recommendations</Text>
                </View>
              </Animated.View>
            )}

            {/* Error */}
            {error && (
              <Animated.View entering={FadeIn} style={styles.errorContainer}>
                <Text style={styles.errorText}>{error}</Text>
              </Animated.View>
            )}

            {/* Form */}
            <Animated.View entering={FadeInDown.delay(200).duration(600)} style={styles.form}>
              {/* Name Input (signup only) */}
              {mode === 'signup' && (
                <View style={styles.inputContainer}>
                  <User size={20} color={colors.textTertiary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Your name"
                    placeholderTextColor={colors.textTertiary}
                    value={name}
                    onChangeText={setName}
                    autoCapitalize="words"
                    editable={!isDisabled}
                  />
                </View>
              )}

              {/* Email */}
              <View style={styles.inputContainer}>
                <Mail size={20} color={colors.textTertiary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Email"
                  placeholderTextColor={colors.textTertiary}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  editable={!isDisabled}
                />
              </View>

              {/* Password */}
              <View style={styles.inputContainer}>
                <Lock size={20} color={colors.textTertiary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Password"
                  placeholderTextColor={colors.textTertiary}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  editable={!isDisabled}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton}>
                  {showPassword ? (
                    <EyeOff size={20} color={colors.textTertiary} />
                  ) : (
                    <Eye size={20} color={colors.textTertiary} />
                  )}
                </TouchableOpacity>
              </View>

              {/* Submit Button */}
              <TouchableOpacity onPress={handleSubmit} disabled={isDisabled} style={styles.submitButton}>
                <LinearGradient
                  colors={[colors.vermilion, colors.vermilionDark]}
                  style={[styles.submitGradient, isDisabled && styles.buttonDisabled]}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color="#FFF" />
                  ) : (
                    <>
                      <Text style={styles.submitText}>
                        {mode === 'signup' ? 'Create Account' : 'Sign In'}
                      </Text>
                      <ArrowRight size={20} color="#FFF" />
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>

            {/* Divider */}
            <Animated.View entering={FadeInDown.delay(300).duration(600)} style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </Animated.View>

            {/* Social Buttons */}
            <Animated.View entering={FadeInDown.delay(400).duration(600)} style={styles.socialContainer}>
              {Platform.OS === 'ios' && (
                <TouchableOpacity
                  onPress={handleApple}
                  disabled={isDisabled}
                  style={[styles.socialButton, styles.appleButton]}
                >
                  <Text style={styles.appleIcon}></Text>
                  <Text style={styles.appleText}>Continue with Apple</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                onPress={handleGoogle}
                disabled={isDisabled}
                style={[styles.socialButton, styles.googleButton]}
              >
                <Text style={styles.googleIcon}>G</Text>
                <Text style={styles.googleText}>Continue with Google</Text>
              </TouchableOpacity>
            </Animated.View>

            {/* Mode Toggle */}
            <Animated.View entering={FadeInDown.delay(500).duration(600)} style={styles.footer}>
              <Text style={styles.footerText}>
                {mode === 'signup' ? 'Already have an account? ' : "Don't have an account? "}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setMode(mode === 'signup' ? 'signin' : 'signup');
                  clearError();
                }}
                disabled={isDisabled}
              >
                <Text style={styles.footerLink}>
                  {mode === 'signup' ? 'Sign in' : 'Sign up'}
                </Text>
              </TouchableOpacity>
            </Animated.View>

            {/* Skip Notice */}
            {showSkip && (
              <Animated.View entering={FadeInDown.delay(600).duration(600)} style={styles.skipNotice}>
                <Text style={styles.skipNoticeText}>
                  Without an account, your progress won't sync to the cloud
                </Text>
              </Animated.View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  keyboardView: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    padding: spacing.xl,
  },
  skipButton: {
    alignSelf: 'flex-end',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  skipText: {
    color: colors.textSecondary,
    fontSize: 15,
    fontWeight: '500',
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  logo: {
    fontSize: 48,
    color: colors.vermilion,
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.h1,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  benefits: {
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  benefit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  benefitIcon: {
    fontSize: 18,
  },
  benefitText: {
    fontSize: 14,
    color: colors.textSecondary,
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
  form: {
    gap: spacing.md,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  inputIcon: {
    marginRight: spacing.sm,
  },
  input: {
    flex: 1,
    paddingVertical: spacing.md,
    fontSize: 16,
    color: colors.textPrimary,
  },
  eyeButton: {
    padding: spacing.xs,
  },
  submitButton: {
    marginTop: spacing.sm,
  },
  submitGradient: {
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
  submitText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '600',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    color: colors.textTertiary,
    fontSize: 14,
    marginHorizontal: spacing.md,
  },
  socialContainer: {
    gap: spacing.md,
  },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: borderRadius.full,
    gap: spacing.sm,
  },
  appleButton: {
    backgroundColor: '#000',
  },
  appleIcon: {
    fontSize: 20,
    color: '#FFF',
  },
  appleText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  googleButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  googleIcon: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  googleText: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
  footerText: {
    color: colors.textSecondary,
    fontSize: 15,
  },
  footerLink: {
    color: colors.vermilion,
    fontSize: 15,
    fontWeight: '600',
  },
  skipNotice: {
    marginTop: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
  },
  skipNoticeText: {
    color: colors.textTertiary,
    fontSize: 13,
    textAlign: 'center',
  },
});
