/**
 * LegalModal
 * 
 * Displays Privacy Policy or Terms of Service within the app.
 * No external links - keeps users in the app for better UX and approval.
 */

import React from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { X } from 'lucide-react-native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

type LegalDocType = 'privacy' | 'terms';

interface LegalModalProps {
  visible: boolean;
  type: LegalDocType;
  onClose: () => void;
}

// ═══════════════════════════════════════════════════════════════════════════
// CONTENT
// ═══════════════════════════════════════════════════════════════════════════

const PRIVACY_POLICY = {
  title: 'Privacy Policy',
  lastUpdated: 'January 10, 2026',
  sections: [
    {
      title: '1. Information We Collect',
      content: `When you use HanziMaster, we collect:

• Account Information: Email address and display name when you create an account.

• Learning Progress: Vocabulary mastery scores, lesson completions, and practice session results.

• Usage Data: How you interact with the App, including features used and time spent learning.

• Device Information: Device type, operating system version, and app version.

• Audio Recordings: When you use speech practice features, audio is processed locally on your device for tone analysis. We do not store or transmit your voice recordings.`,
    },
    {
      title: '2. How We Use Your Information',
      content: `We use your information to:

• Provide and maintain the App
• Personalize your learning experience
• Track and display your learning progress
• Sync your progress across devices
• Improve the App and develop new features
• Send service-related communications`,
    },
    {
      title: '3. Data Storage',
      content: `Your learning data is stored:

• Locally: On your device using SQLite for offline access
• In the Cloud: On Cloudflare's global network (if you have an account)

We use industry-standard security measures including encryption in transit (HTTPS) and at rest.`,
    },
    {
      title: '4. Data Sharing',
      content: `We do not sell your personal information.

We may share data with:
• Service Providers: Cloudflare (hosting), RevenueCat (payments)
• Legal Requirements: When required by law or to protect our rights`,
    },
    {
      title: '5. Your Rights',
      content: `You have the right to:

• Access: Request a copy of your data
• Correction: Update inaccurate information
• Deletion: Delete your account and all associated data
• Portability: Export your learning progress

To delete your account, go to Profile → Delete Account.`,
    },
    {
      title: '6. Children\'s Privacy',
      content: `The App is designed for users of all ages learning Chinese. We do not knowingly collect personal information from children under 13 without parental consent.`,
    },
    {
      title: '7. Changes to This Policy',
      content: `We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new policy in the App.`,
    },
    {
      title: '8. Contact Us',
      content: `If you have questions about this Privacy Policy:

Email: privacy@polymasterlabs.com
Company: PolyMaster Labs`,
    },
  ],
};

const TERMS_OF_SERVICE = {
  title: 'Terms of Service',
  lastUpdated: 'January 10, 2026',
  sections: [
    {
      title: '1. Acceptance of Terms',
      content: `By downloading, installing, or using HanziMaster, you agree to be bound by these Terms. If you do not agree, please do not use the App.`,
    },
    {
      title: '2. Description of Service',
      content: `HanziMaster is a Chinese language learning application that provides:

• Structured HSK vocabulary and lesson content
• AI-powered personalized tutoring
• Interactive stories for reading practice
• Speech practice with tone analysis
• Progress tracking and analytics`,
    },
    {
      title: '3. Account Registration',
      content: `• You may use the App as a guest or create an account
• Account holders can sync progress across devices
• You are responsible for maintaining account security
• You must provide accurate information`,
    },
    {
      title: '4. Subscription Plans',
      content: `Free Tier:
• Unlimited HSK vocabulary and lessons
• 5 AI Tutor lessons per month
• 5 Stories per month

Master Tier:
• Everything in Free, plus:
• Unlimited AI Tutor lessons*
• Unlimited Stories*

*Fair use policy: 2,000 per service per month`,
    },
    {
      title: '5. Billing',
      content: `• Subscriptions are billed through the App Store (iOS) or Google Play (Android)
• Subscriptions auto-renew unless cancelled 24 hours before renewal
• Manage subscriptions in your device's settings
• Refunds are handled by Apple or Google`,
    },
    {
      title: '6. Acceptable Use',
      content: `You agree NOT to:

• Use the App for any unlawful purpose
• Attempt to reverse engineer or hack the App
• Share your account credentials
• Use automated tools (bots, scrapers)
• Circumvent usage limits
• Redistribute content from the App`,
    },
    {
      title: '7. Content Ownership',
      content: `All content in the App (lessons, vocabulary, stories, audio) is owned by PolyMaster Labs or our licensors and is protected by copyright law.

You retain ownership of your learning progress data.`,
    },
    {
      title: '8. Termination',
      content: `We may suspend or terminate your access if you violate these Terms. You may delete your account at any time.

When you delete your account, data is retained for 30 days (to allow restoration), then permanently deleted.`,
    },
    {
      title: '9. Disclaimers',
      content: `• The App is provided "as is" without warranties
• We do not guarantee specific learning outcomes
• AI-generated content may contain errors
• Service may be interrupted for maintenance`,
    },
    {
      title: '10. Contact Us',
      content: `If you have questions about these Terms:

Email: support@polymasterlabs.com
Company: PolyMaster Labs`,
    },
  ],
};

// ═══════════════════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════════════════

export function LegalModal({ visible, type, onClose }: LegalModalProps) {
  const content = type === 'privacy' ? PRIVACY_POLICY : TERMS_OF_SERVICE;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View 
          entering={SlideInDown.duration(300).springify()} 
          style={styles.modal}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <Text style={styles.title}>{content.title}</Text>
              <Text style={styles.lastUpdated}>
                Last updated: {content.lastUpdated}
              </Text>
            </View>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <X size={24} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Content */}
          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={true}
          >
            {content.sections.map((section, index) => (
              <View key={index} style={styles.section}>
                <Text style={styles.sectionTitle}>{section.title}</Text>
                <Text style={styles.sectionContent}>{section.content}</Text>
              </View>
            ))}

            {/* Footer */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>
                © 2026 PolyMaster Labs. All rights reserved.
              </Text>
            </View>
          </ScrollView>

          {/* Close button at bottom */}
          <View style={styles.bottomBar}>
            <TouchableOpacity style={styles.doneButton} onPress={onClose}>
              <Text style={styles.doneButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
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
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    maxHeight: '90%',
    ...shadows.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    padding: spacing.xl,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerContent: {
    flex: 1,
  },
  title: {
    ...typography.h1,
    color: colors.vermilion,
    marginBottom: spacing.xs,
  },
  lastUpdated: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  closeButton: {
    padding: spacing.sm,
    marginTop: -spacing.sm,
    marginRight: -spacing.sm,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.xl,
    paddingTop: spacing.lg,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  sectionContent: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 24,
  },
  footer: {
    marginTop: spacing.xl,
    paddingTop: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    alignItems: 'center',
  },
  footerText: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  bottomBar: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  doneButton: {
    backgroundColor: colors.vermilion,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
  },
  doneButtonText: {
    ...typography.bodyMedium,
    color: colors.surface,
    fontWeight: '600',
  },
});
