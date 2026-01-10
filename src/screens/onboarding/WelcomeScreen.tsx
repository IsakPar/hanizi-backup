/**
 * Welcome Screen
 *
 * First screen of minimal onboarding
 * Beautiful intro with Chinese aesthetic
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowRight } from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';
import { colors, spacing, borderRadius, typography } from '../../theme';

const { width } = Dimensions.get('window');

interface WelcomeScreenProps {
  onNext: () => void;
}

export function WelcomeScreen({ onNext }: WelcomeScreenProps) {
  return (
    <LinearGradient
      colors={[colors.backgroundDeep, colors.background]}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        {/* Decorative Elements */}
        <View style={styles.decorContainer}>
          <Animated.View
            entering={FadeIn.delay(300).duration(1000)}
            style={[styles.decorCircle, styles.decorCircle1]}
          />
          <Animated.View
            entering={FadeIn.delay(500).duration(1000)}
            style={[styles.decorCircle, styles.decorCircle2]}
          />
          <Animated.View
            entering={FadeIn.delay(700).duration(1000)}
            style={[styles.decorCircle, styles.decorCircle3]}
          />
        </View>

        {/* Main Content */}
        <View style={styles.content}>
          {/* Logo */}
          <Animated.View entering={FadeInDown.delay(200).duration(800)} style={styles.logoContainer}>
            <Text style={styles.logoCharacter}>汉</Text>
            <Text style={styles.logoCharacter}>字</Text>
          </Animated.View>

          {/* App Name */}
          <Animated.Text entering={FadeInDown.delay(400).duration(800)} style={styles.appName}>
            HanziMaster
          </Animated.Text>

          {/* Tagline */}
          <Animated.Text entering={FadeInDown.delay(600).duration(800)} style={styles.tagline}>
            Learn Chinese the smart way
          </Animated.Text>

          {/* Features */}
          <Animated.View entering={FadeInUp.delay(800).duration(800)} style={styles.features}>
            <View style={styles.featureRow}>
              <Text style={styles.featureIcon}>🎯</Text>
              <Text style={styles.featureText}>Adaptive learning that remembers what you know</Text>
            </View>
            <View style={styles.featureRow}>
              <Text style={styles.featureIcon}>🗣️</Text>
              <Text style={styles.featureText}>Perfect your tones with instant feedback</Text>
            </View>
            <View style={styles.featureRow}>
              <Text style={styles.featureIcon}>🤖</Text>
              <Text style={styles.featureText}>AI tutor that creates lessons just for you</Text>
            </View>
          </Animated.View>
        </View>

        {/* Bottom */}
        <Animated.View entering={FadeInUp.delay(1000).duration(800)} style={styles.bottom}>
          <TouchableOpacity onPress={onNext} style={styles.nextButton}>
            <LinearGradient
              colors={[colors.vermilion, colors.vermilionDark]}
              style={styles.nextGradient}
            >
              <Text style={styles.nextText}>Get Started</Text>
              <ArrowRight size={20} color="#FFF" />
            </LinearGradient>
          </TouchableOpacity>

          <Text style={styles.freeText}>Free forever • No credit card required</Text>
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
  decorContainer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  decorCircle: {
    position: 'absolute',
    borderRadius: 999,
    opacity: 0.08,
  },
  decorCircle1: {
    width: width * 0.8,
    height: width * 0.8,
    backgroundColor: colors.vermilion,
    top: -width * 0.3,
    right: -width * 0.2,
  },
  decorCircle2: {
    width: width * 0.6,
    height: width * 0.6,
    backgroundColor: colors.jade,
    bottom: width * 0.1,
    left: -width * 0.3,
  },
  decorCircle3: {
    width: width * 0.4,
    height: width * 0.4,
    backgroundColor: colors.gold,
    top: '40%',
    right: -width * 0.1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  logoContainer: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  logoCharacter: {
    fontSize: 72,
    color: colors.vermilion,
    fontWeight: '300',
  },
  appName: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    letterSpacing: 1,
  },
  tagline: {
    fontSize: 18,
    color: colors.textSecondary,
    marginBottom: spacing.xxl,
  },
  features: {
    gap: spacing.md,
    width: '100%',
    maxWidth: 320,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  featureIcon: {
    fontSize: 24,
  },
  featureText: {
    flex: 1,
    fontSize: 15,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  bottom: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    alignItems: 'center',
  },
  nextButton: {
    width: '100%',
    marginBottom: spacing.md,
  },
  nextGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.full,
    gap: spacing.sm,
  },
  nextText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '600',
  },
  freeText: {
    fontSize: 13,
    color: colors.textTertiary,
  },
});
