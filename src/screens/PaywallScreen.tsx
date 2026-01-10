/**
 * Paywall Screen
 * 
 * Beautiful upgrade screen for Master tier subscription
 * Rice paper aesthetic with vermilion accents
 * 
 * Two modes:
 * - 'upgrade': Proactive prompt (settings, after lessons)
 * - 'limit': When user hits their free limit
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  TextInput,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, Check, Clock, Bell, Sparkles, Tag, ChevronDown, ChevronUp } from 'lucide-react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  SlideInRight,
} from 'react-native-reanimated';
import { PurchasesPackage } from 'react-native-purchases';
import { colors, spacing, borderRadius, typography } from '../theme';
import {
  getPackages,
  purchasePackage,
  restorePurchases,
  PRODUCTS,
} from '../services/purchases';
import { useAuth } from '../context/AuthContext';

type PaywallMode = 'upgrade' | 'limit';

interface PaywallScreenProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  mode?: PaywallMode;
  limitType?: 'aiTutor' | 'stories';
  resetsAt?: string;
}

// Free features (always available)
const FREE_FEATURES = [
  { icon: '📚', title: 'All HSK 1-6 Vocabulary', subtitle: '5,000+ words' },
  { icon: '📖', title: 'All Structured Lessons', subtitle: 'Complete curriculum' },
  { icon: '🎯', title: 'Smart Practice Modes', subtitle: 'Flashcards, Quiz, Typing' },
  { icon: '📊', title: 'Progress Tracking', subtitle: 'Smart Layer analytics' },
];

// Premium features
const MASTER_FEATURES = [
  { icon: '🎓', title: 'Unlimited AI Tutor', subtitle: 'Personalized lessons 24/7' },
  { icon: '📖', title: 'Unlimited Stories', subtitle: '2,000+ immersive stories' },
  { icon: '☁️', title: 'Cloud Sync', subtitle: 'Learn across all devices' },
];

export function PaywallScreen({ 
  visible, 
  onClose, 
  onSuccess, 
  mode = 'upgrade',
  limitType = 'aiTutor',
  resetsAt,
}: PaywallScreenProps) {
  const { refreshUsageStatus } = useAuth();
  const [packages, setPackages] = useState<PurchasesPackage[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly'>('yearly');
  const [isLoading, setIsLoading] = useState(true);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [notifyEnabled, setNotifyEnabled] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState('');
  const [promoExpanded, setPromoExpanded] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [promoApplying, setPromoApplying] = useState(false);
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);

  // Load packages
  useEffect(() => {
    if (visible) {
      loadPackages();
    }
  }, [visible]);

  // Calculate reset timer for limit mode
  useEffect(() => {
    if (mode !== 'limit' || !resetsAt) return;

    const updateTimer = () => {
      const now = new Date();
      const resetDate = new Date(resetsAt);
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
    const interval = setInterval(updateTimer, 60000);
    return () => clearInterval(interval);
  }, [mode, resetsAt]);

  const loadPackages = async () => {
    setIsLoading(true);
    try {
      const pkgs = await getPackages();
      setPackages(pkgs);
    } catch (error) {
      console.error('[Paywall] Load packages error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) return;

    setPromoApplying(true);
    setPromoError(null);

    // Simulate API call - in production this would validate with RevenueCat or backend
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Mock validation - accept any code for demo
      const validCodes = ['MASTER50', 'HANZI2024', 'WELCOME'];
      if (validCodes.includes(promoCode.toUpperCase())) {
        setPromoApplied(true);
        setPromoError(null);
      } else {
        setPromoError('Invalid promo code');
        setPromoApplied(false);
      }
    } catch (error) {
      setPromoError('Failed to apply code. Try again.');
    } finally {
      setPromoApplying(false);
    }
  };

  const handlePurchase = async () => {
    const pkg = packages.find(p => 
      p.product.identifier === (selectedPlan === 'yearly' ? PRODUCTS.MASTER_YEARLY : PRODUCTS.MASTER_MONTHLY)
    );
    
    if (!pkg) {
      Alert.alert('Error', 'Package not available. Please try again.');
      return;
    }
    
    setIsPurchasing(true);
    try {
      const result = await purchasePackage(pkg);
      
      if (result.success) {
        await refreshUsageStatus?.();
        onSuccess?.();
        onClose();
        Alert.alert(
          '🎉 Welcome, Master!',
          'Thank you for joining! Enjoy unlimited AI Tutor and Stories.',
          [{ text: 'Let\'s Learn!' }]
        );
      } else if (result.error !== 'cancelled') {
        Alert.alert('Purchase Failed', result.error || 'Please try again.');
      }
    } catch (error) {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleRestore = async () => {
    setIsRestoring(true);
    try {
      const result = await restorePurchases();
      if (result.hasMaster) {
        await refreshUsageStatus?.();
        onSuccess?.();
        onClose();
        Alert.alert('Welcome Back!', 'Your subscription has been restored.');
      } else {
        Alert.alert('No Subscription Found', 'We couldn\'t find an active subscription.');
      }
    } catch (error) {
      Alert.alert('Restore Failed', 'Please try again.');
    } finally {
      setIsRestoring(false);
    }
  };

  if (!visible) return null;

  const limitFeatureName = limitType === 'aiTutor' ? 'AI Tutor lessons' : 'Stories';
  const resetDateFormatted = resetsAt 
    ? new Date(resetsAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
    : '';

  return (
    <View style={styles.container}>
      {/* Rice paper background */}
      <View style={styles.background} />
      
      <SafeAreaView style={styles.safeArea}>
        {/* Close Button */}
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <X size={24} color={colors.textSecondary} />
        </TouchableOpacity>

        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header - Different for each mode */}
          {mode === 'limit' ? (
            <Animated.View entering={FadeInDown.delay(100)} style={styles.header}>
              <Text style={styles.limitIcon}>
                {limitType === 'aiTutor' ? '🎓' : '📖'}
              </Text>
              <Text style={styles.limitTitle}>
                You've used your 5 free{'\n'}{limitFeatureName} this month
              </Text>
              
              {/* Timer Card */}
              <View style={styles.timerCard}>
                <Clock size={20} color={colors.vermilion} />
                <View style={styles.timerContent}>
                  <Text style={styles.timerLabel}>Resets in</Text>
                  <Text style={styles.timerValue}>{timeRemaining}</Text>
                </View>
                <Text style={styles.timerDate}>{resetDateFormatted}</Text>
              </View>

              {/* Notify Toggle */}
              <TouchableOpacity 
                style={styles.notifyButton}
                onPress={() => setNotifyEnabled(!notifyEnabled)}
              >
                <Bell size={18} color={notifyEnabled ? colors.vermilion : colors.textSecondary} />
                <Text style={[
                  styles.notifyText,
                  notifyEnabled && { color: colors.vermilion }
                ]}>
                  {notifyEnabled ? 'We\'ll notify you!' : 'Notify me when it resets'}
                </Text>
              </TouchableOpacity>

              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or upgrade now</Text>
                <View style={styles.dividerLine} />
              </View>
            </Animated.View>
          ) : (
            <Animated.View entering={FadeInDown.delay(100)} style={styles.header}>
              {/* Chinese Seal */}
              <View style={styles.sealContainer}>
                <View style={styles.seal}>
                  <Text style={styles.sealText}>師</Text>
                </View>
              </View>
              <Text style={styles.title}>Level Up Your Learning</Text>
              <Text style={styles.subtitle}>
                Less than a coffee per day for unlimited Chinese tutoring
              </Text>
            </Animated.View>
          )}

          {/* FREE Features - Always shown prominently */}
          <Animated.View entering={FadeInDown.delay(200)} style={styles.freeSection}>
            <Text style={styles.sectionTitle}>
              <Text style={styles.freeBadge}>FREE</Text> Forever
            </Text>
            {FREE_FEATURES.map((feature, index) => (
              <Animated.View
                key={feature.title}
                entering={SlideInRight.delay(250 + index * 50)}
                style={styles.featureRow}
              >
                <View style={styles.featureIconContainer}>
                  <Text style={styles.featureIcon}>{feature.icon}</Text>
                </View>
                <View style={styles.featureText}>
                  <Text style={styles.featureTitle}>{feature.title}</Text>
                  <Text style={styles.featureSubtitle}>{feature.subtitle}</Text>
                </View>
                <View style={styles.freeCheck}>
                  <Check size={16} color={colors.jade} strokeWidth={3} />
                </View>
              </Animated.View>
            ))}
          </Animated.View>

          {/* MASTER Features */}
          <Animated.View entering={FadeInDown.delay(400)} style={styles.masterSection}>
            <Text style={styles.sectionTitle}>
              <Text style={styles.masterBadge}>MASTER</Text> Unlocks
            </Text>
            {MASTER_FEATURES.map((feature, index) => (
              <Animated.View
                key={feature.title}
                entering={SlideInRight.delay(450 + index * 50)}
                style={[styles.featureRow, styles.masterFeatureRow]}
              >
                <View style={[styles.featureIconContainer, styles.masterIconContainer]}>
                  <Text style={styles.featureIcon}>{feature.icon}</Text>
                </View>
                <View style={styles.featureText}>
                  <Text style={styles.featureTitle}>{feature.title}</Text>
                  <Text style={styles.featureSubtitle}>{feature.subtitle}</Text>
                </View>
                <Sparkles size={18} color={colors.vermilion} />
              </Animated.View>
            ))}
          </Animated.View>

          {/* Pricing Toggle */}
          <Animated.View entering={FadeInDown.delay(500)} style={styles.pricingSection}>
            {isLoading ? (
              <ActivityIndicator color={colors.vermilion} size="large" />
            ) : (
              <View style={styles.pricingToggle}>
                {/* Monthly */}
                <TouchableOpacity
                  style={[
                    styles.pricingOption,
                    selectedPlan === 'monthly' && styles.pricingOptionSelected,
                  ]}
                  onPress={() => setSelectedPlan('monthly')}
                >
                  <Text style={[
                    styles.pricingPeriod,
                    selectedPlan === 'monthly' && styles.pricingPeriodSelected,
                  ]}>Monthly</Text>
                  <Text style={[
                    styles.pricingPrice,
                    selectedPlan === 'monthly' && styles.pricingPriceSelected,
                  ]}>
                    {packages.find(p => p.product.identifier === PRODUCTS.MASTER_MONTHLY)?.product.priceString || '$14.99'}
                  </Text>
                  <Text style={styles.pricingDetail}>per month</Text>
                </TouchableOpacity>

                {/* Yearly */}
                <TouchableOpacity
                  style={[
                    styles.pricingOption,
                    selectedPlan === 'yearly' && styles.pricingOptionSelected,
                  ]}
                  onPress={() => setSelectedPlan('yearly')}
                >
                  <View style={styles.savingsBadge}>
                    <Text style={styles.savingsText}>SAVE 44%</Text>
                  </View>
                  <Text style={[
                    styles.pricingPeriod,
                    selectedPlan === 'yearly' && styles.pricingPeriodSelected,
                  ]}>Yearly</Text>
                  <Text style={[
                    styles.pricingPrice,
                    selectedPlan === 'yearly' && styles.pricingPriceSelected,
                  ]}>
                    {packages.find(p => p.product.identifier === PRODUCTS.MASTER_YEARLY)?.product.priceString || '$99.99'}
                  </Text>
                  <Text style={styles.pricingDetail}>$8.33/month</Text>
                </TouchableOpacity>
              </View>
            )}
          </Animated.View>

          {/* Promo Code Section */}
          <Animated.View entering={FadeInDown.delay(550)} style={styles.promoSection}>
            {!promoExpanded ? (
              <TouchableOpacity
                style={styles.promoToggle}
                onPress={() => setPromoExpanded(true)}
              >
                <Tag size={16} color={colors.textTertiary} />
                <Text style={styles.promoToggleText}>Have a promo code?</Text>
                <ChevronDown size={16} color={colors.textTertiary} />
              </TouchableOpacity>
            ) : (
              <View style={styles.promoInputContainer}>
                <View style={styles.promoHeader}>
                  <Text style={styles.promoLabel}>Promo Code</Text>
                  <TouchableOpacity onPress={() => setPromoExpanded(false)}>
                    <ChevronUp size={18} color={colors.textTertiary} />
                  </TouchableOpacity>
                </View>

                {promoApplied ? (
                  <View style={styles.promoAppliedContainer}>
                    <View style={styles.promoAppliedBadge}>
                      <Check size={16} color={colors.jade} />
                      <Text style={styles.promoAppliedText}>
                        {promoCode.toUpperCase()} applied!
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => {
                        setPromoApplied(false);
                        setPromoCode('');
                      }}
                    >
                      <Text style={styles.promoRemoveText}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.promoInputRow}>
                    <TextInput
                      style={styles.promoInput}
                      placeholder="Enter code"
                      placeholderTextColor={colors.textMuted}
                      value={promoCode}
                      onChangeText={(text) => {
                        setPromoCode(text);
                        setPromoError(null);
                      }}
                      autoCapitalize="characters"
                      autoCorrect={false}
                      editable={!promoApplying}
                    />
                    <TouchableOpacity
                      style={[
                        styles.promoApplyButton,
                        (!promoCode.trim() || promoApplying) && styles.promoApplyButtonDisabled,
                      ]}
                      onPress={handleApplyPromo}
                      disabled={!promoCode.trim() || promoApplying}
                    >
                      {promoApplying ? (
                        <ActivityIndicator size="small" color="#FFF" />
                      ) : (
                        <Text style={styles.promoApplyText}>Apply</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                )}

                {promoError && (
                  <Animated.Text entering={FadeIn} style={styles.promoErrorText}>
                    {promoError}
                  </Animated.Text>
                )}
              </View>
            )}
          </Animated.View>

          {/* CTA Button */}
          <Animated.View entering={FadeInUp.delay(600)} style={styles.ctaSection}>
            <TouchableOpacity
              onPress={handlePurchase}
              disabled={isPurchasing}
              style={styles.ctaButton}
            >
              <LinearGradient
                colors={[colors.vermilion, colors.vermilionDark]}
                style={styles.ctaGradient}
              >
                {isPurchasing ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <>
                    <Sparkles size={20} color="#FFF" />
                    <Text style={styles.ctaText}>
                      Become a Master
                    </Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* Restore */}
            <TouchableOpacity
              onPress={handleRestore}
              disabled={isRestoring}
              style={styles.restoreButton}
            >
              {isRestoring ? (
                <ActivityIndicator color={colors.textTertiary} size="small" />
              ) : (
                <Text style={styles.restoreText}>Restore Purchases</Text>
              )}
            </TouchableOpacity>

            {/* Dismiss */}
            <TouchableOpacity onPress={onClose} style={styles.dismissButton}>
              <Text style={styles.dismissText}>
                {mode === 'limit' ? "I'll wait for the reset" : 'Maybe later'}
              </Text>
            </TouchableOpacity>

            {/* Legal */}
            <Text style={styles.legalText}>
              {Platform.OS === 'ios' 
                ? 'Payment charged to Apple ID. Auto-renews unless cancelled 24h before period ends. Manage in Settings.'
                : 'Payment charged to Google Play. Auto-renews unless cancelled. Manage in Play Store.'}
            </Text>
          </Animated.View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
  },
  background: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.background,
  },
  safeArea: {
    flex: 1,
  },
  closeButton: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    zIndex: 10,
    padding: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.full,
  },
  scrollContent: {
    padding: spacing.xl,
    paddingTop: spacing.xxl + spacing.xl,
  },

  // Header - Upgrade Mode
  header: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  sealContainer: {
    marginBottom: spacing.md,
  },
  seal: {
    width: 72,
    height: 72,
    borderRadius: 8,
    backgroundColor: colors.vermilion,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-3deg' }],
    shadowColor: colors.vermilion,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  sealText: {
    fontSize: 40,
    color: '#FFF',
    fontWeight: '800',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },

  // Header - Limit Mode
  limitIcon: {
    fontSize: 56,
    marginBottom: spacing.md,
  },
  limitTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
    lineHeight: 30,
    marginBottom: spacing.lg,
  },
  timerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.vermilionSubtle,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.vermilion + '20',
  },
  timerContent: {
    flex: 1,
  },
  timerLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  timerValue: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.vermilion,
    fontVariant: ['tabular-nums'],
  },
  timerDate: {
    fontSize: 13,
    color: colors.textTertiary,
  },
  notifyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  notifyText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    width: '100%',
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontSize: 13,
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },

  // Features
  freeSection: {
    marginBottom: spacing.lg,
  },
  masterSection: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: spacing.md,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  freeBadge: {
    color: colors.jade,
    fontWeight: '800',
  },
  masterBadge: {
    color: colors.vermilion,
    fontWeight: '800',
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  masterFeatureRow: {
    borderColor: colors.vermilion + '30',
    backgroundColor: colors.vermilionSubtle,
  },
  featureIconContainer: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    backgroundColor: colors.jadeSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  masterIconContainer: {
    backgroundColor: colors.vermilion + '15',
  },
  featureIcon: {
    fontSize: 20,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  featureSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  freeCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.jadeSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Pricing
  pricingSection: {
    marginBottom: spacing.xl,
  },
  pricingToggle: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  pricingOption: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.border,
    position: 'relative',
  },
  pricingOptionSelected: {
    borderColor: colors.vermilion,
    backgroundColor: colors.vermilionSubtle,
  },
  savingsBadge: {
    position: 'absolute',
    top: -10,
    backgroundColor: colors.jade,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  savingsText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFF',
    letterSpacing: 0.5,
  },
  pricingPeriod: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    marginTop: spacing.sm,
  },
  pricingPeriodSelected: {
    color: colors.vermilion,
  },
  pricingPrice: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  pricingPriceSelected: {
    color: colors.vermilion,
  },
  pricingDetail: {
    fontSize: 12,
    color: colors.textTertiary,
    marginTop: spacing.xs,
  },

  // CTA
  ctaSection: {
    alignItems: 'center',
  },
  ctaButton: {
    width: '100%',
    marginBottom: spacing.md,
  },
  ctaGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.full,
    gap: spacing.sm,
  },
  ctaText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFF',
  },
  restoreButton: {
    padding: spacing.md,
  },
  restoreText: {
    fontSize: 14,
    color: colors.textTertiary,
  },
  dismissButton: {
    padding: spacing.md,
  },
  dismissText: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  legalText: {
    fontSize: 11,
    color: colors.textTertiary,
    textAlign: 'center',
    marginTop: spacing.lg,
    lineHeight: 16,
    paddingHorizontal: spacing.md,
  },

  // Promo Code
  promoSection: {
    marginBottom: spacing.lg,
  },
  promoToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    padding: spacing.md,
  },
  promoToggleText: {
    fontSize: 14,
    color: colors.textTertiary,
  },
  promoInputContainer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  promoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  promoLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  promoInputRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  promoInput: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
    color: colors.textPrimary,
    fontWeight: '600',
    letterSpacing: 1,
    borderWidth: 1,
    borderColor: colors.border,
  },
  promoApplyButton: {
    backgroundColor: colors.vermilion,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 70,
  },
  promoApplyButtonDisabled: {
    backgroundColor: colors.textMuted,
  },
  promoApplyText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFF',
  },
  promoAppliedContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  promoAppliedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.jadeSubtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
  },
  promoAppliedText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.jade,
  },
  promoRemoveText: {
    fontSize: 14,
    color: colors.textTertiary,
  },
  promoErrorText: {
    fontSize: 13,
    color: colors.vermilion,
    marginTop: spacing.sm,
  },
});
