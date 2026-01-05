/**
 * PracticeTypeSelector - Choose practice mode overlay
 *
 * Premium modal to select flashcards, quiz, or typing.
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
import { Layers, HelpCircle, Keyboard, X } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';

export type PracticeType = 'flashcards' | 'quiz' | 'typing';

interface PracticeTypeSelectorProps {
  visible: boolean;
  onSelect: (type: PracticeType) => void;
  onCancel: () => void;
}

const PRACTICE_TYPES = [
  {
    id: 'flashcards' as PracticeType,
    title: 'Flashcards',
    description: 'Flip cards and self-evaluate',
    icon: Layers,
    color: colors.vermilion,
  },
  {
    id: 'quiz' as PracticeType,
    title: 'Quiz',
    description: 'Multiple choice questions',
    icon: HelpCircle,
    color: colors.jade,
  },
  {
    id: 'typing' as PracticeType,
    title: 'Typing',
    description: 'Type the pinyin',
    icon: Keyboard,
    color: colors.gold,
  },
];

export function PracticeTypeSelector({
  visible,
  onSelect,
  onCancel,
}: PracticeTypeSelectorProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <View style={styles.container}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.title}>How would you like to practice?</Text>
              <TouchableOpacity onPress={onCancel} style={styles.closeButton}>
                <X size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Options */}
            <View style={styles.options}>
              {PRACTICE_TYPES.map((type) => {
                const Icon = type.icon;

                return (
                  <TouchableOpacity
                    key={type.id}
                    style={styles.option}
                    onPress={() => onSelect(type.id)}
                    activeOpacity={0.7}
                  >
                    <LinearGradient
                      colors={['#FFFFFF', '#FAFAF9']}
                      style={styles.optionGradient}
                    >
                      <View style={[styles.iconContainer, { backgroundColor: type.color + '10' }]}>
                        <Icon size={24} color={type.color} />
                      </View>
                      <View style={styles.optionText}>
                        <Text style={styles.optionTitle}>{type.title}</Text>
                        <Text style={styles.optionDescription}>{type.description}</Text>
                      </View>
                    </LinearGradient>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  container: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.xxl,
    width: '100%',
    maxWidth: 400,
    ...shadows.lg,
  },
  sheet: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
  },
  handle: {
    display: 'none',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xl,
  },
  title: {
    ...typography.h3,
    flex: 1,
  },
  closeButton: {
    padding: spacing.sm,
  },
  options: {
    gap: spacing.md,
  },
  option: {
    borderRadius: borderRadius.xl,
    ...shadows.md,
  },
  optionGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  iconContainer: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: {
    flex: 1,
  },
  optionTitle: {
    ...typography.h4,
    marginBottom: spacing.xs,
  },
  optionDescription: {
    ...typography.caption,
  },
});
