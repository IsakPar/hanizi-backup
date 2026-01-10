/**
 * Name Screen
 *
 * Second screen - asks for user's name
 * Simple and personal
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight, ArrowLeft } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { colors, spacing, borderRadius, typography } from '../../theme';

interface NameScreenProps {
  onNext: (name: string) => void;
  onBack: () => void;
}

export function NameScreen({ onNext, onBack }: NameScreenProps) {
  const [name, setName] = useState('');
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    // Focus input after animation
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 600);
    return () => clearTimeout(timer);
  }, []);

  const handleNext = () => {
    onNext(name.trim() || 'Learner');
  };

  const canContinue = true; // Name is optional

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
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onBack} style={styles.backButton}>
              <ArrowLeft size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {/* Content */}
          <View style={styles.content}>
            {/* Greeting */}
            <Animated.View entering={FadeIn.duration(600)} style={styles.greetingContainer}>
              <Text style={styles.greeting}>你好!</Text>
              <Text style={styles.greetingPinyin}>nǐ hǎo</Text>
            </Animated.View>

            {/* Question */}
            <Animated.Text entering={FadeInDown.delay(200).duration(600)} style={styles.question}>
              What should we call you?
            </Animated.Text>

            {/* Input */}
            <Animated.View entering={FadeInDown.delay(400).duration(600)} style={styles.inputContainer}>
              <TextInput
                ref={inputRef}
                style={styles.input}
                placeholder="Your name"
                placeholderTextColor={colors.textTertiary}
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={handleNext}
              />
            </Animated.View>

            {/* Helper text */}
            <Animated.Text entering={FadeInDown.delay(600).duration(600)} style={styles.helper}>
              This helps us personalize your experience
            </Animated.Text>
          </View>

          {/* Bottom */}
          <Animated.View entering={FadeInDown.delay(800).duration(600)} style={styles.bottom}>
            <TouchableOpacity
              onPress={handleNext}
              disabled={!canContinue}
              style={styles.nextButton}
            >
              <LinearGradient
                colors={[colors.vermilion, colors.vermilionDark]}
                style={[styles.nextGradient, !canContinue && styles.nextDisabled]}
              >
                <Text style={styles.nextText}>Continue</Text>
                <ArrowRight size={20} color="#FFF" />
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </KeyboardAvoidingView>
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
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  greetingContainer: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  greeting: {
    fontSize: 56,
    color: colors.vermilion,
    fontWeight: '300',
  },
  greetingPinyin: {
    fontSize: 18,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  question: {
    ...typography.h2,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  inputContainer: {
    width: '100%',
    maxWidth: 300,
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    fontSize: 20,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  helper: {
    fontSize: 14,
    color: colors.textTertiary,
    marginTop: spacing.md,
  },
  bottom: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  nextButton: {
    width: '100%',
  },
  nextGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.full,
    gap: spacing.sm,
  },
  nextDisabled: {
    opacity: 0.5,
  },
  nextText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '600',
  },
});
