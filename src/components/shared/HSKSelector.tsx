/**
 * HSKSelector - Dropdown for selecting HSK level
 *
 * Shared component used across all main screens.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Pressable,
  ScrollView,
} from 'react-native';
import { ChevronDown, Check } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';

// New HSK 3.0 Framework (2021) - 9 levels
const HSK_LEVELS = [
  { level: 1, words: 500, description: 'Beginner' },
  { level: 2, words: 1272, description: 'Elementary' },
  { level: 3, words: 2245, description: 'Intermediate' },
  { level: 4, words: 3245, description: 'Upper Intermediate' },
  { level: 5, words: 4316, description: 'Advanced' },
  { level: 6, words: 5456, description: 'Upper Advanced' },
  { level: 7, words: 7590, description: 'Proficient' },
  { level: 8, words: 9590, description: 'Expert' },
  { level: 9, words: 11092, description: 'Master' },
];

interface HSKSelectorProps {
  currentLevel: number;
  onLevelChange: (level: number) => void;
  compact?: boolean;
}

export function HSKSelector({ currentLevel, onLevelChange, compact = false }: HSKSelectorProps) {
  const [showModal, setShowModal] = useState(false);

  const handleSelectLevel = (level: number) => {
    onLevelChange(level);
    setShowModal(false);
  };

  return (
    <>
      {/* Trigger Button */}
      <TouchableOpacity
        style={[styles.trigger, compact && styles.triggerCompact]}
        onPress={() => setShowModal(true)}
        activeOpacity={0.7}
      >
        {!compact && <Text style={styles.triggerLabel}>HSK</Text>}
        <View style={styles.levelBadge}>
          <Text style={styles.levelBadgeText}>{currentLevel}</Text>
        </View>
        <ChevronDown size={16} color={colors.textTertiary} />
      </TouchableOpacity>

      {/* Dropdown Modal */}
      <Modal
        visible={showModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowModal(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setShowModal(false)}>
          <View style={styles.modalContainer}>
            <Pressable style={styles.modal} onPress={() => {}}>
              <LinearGradient
                colors={['#FFFFFF', '#FAFAF9']}
                style={styles.modalGradient}
              >
                <Text style={styles.modalTitle}>HSK Level</Text>

                <ScrollView
                  style={styles.levelScrollView}
                  showsVerticalScrollIndicator={false}
                >
                  <View style={styles.levelList}>
                    {HSK_LEVELS.map((item) => (
                      <TouchableOpacity
                        key={item.level}
                        style={[
                          styles.levelItem,
                          currentLevel === item.level && styles.levelItemActive,
                        ]}
                        onPress={() => handleSelectLevel(item.level)}
                        activeOpacity={0.7}
                      >
                        <View style={[
                          styles.levelCircle,
                          currentLevel === item.level && styles.levelCircleActive,
                        ]}>
                          <Text style={[
                            styles.levelCircleText,
                            currentLevel === item.level && styles.levelCircleTextActive,
                          ]}>
                            {item.level}
                          </Text>
                        </View>
                        <Text style={[
                          styles.levelName,
                          currentLevel === item.level && styles.levelNameActive,
                        ]}>
                          {item.description}
                        </Text>
                        {currentLevel === item.level && (
                          <Check size={16} color={colors.vermilion} />
                        )}
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </LinearGradient>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
    ...shadows.sm,
  },
  triggerCompact: {
    paddingHorizontal: spacing.sm,
  },
  triggerLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  levelBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.vermilion,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '75%',
    maxWidth: 280,
  },
  modal: {
    borderRadius: borderRadius.xl,
    ...shadows.lg,
  },
  modalGradient: {
    borderRadius: borderRadius.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: {
    ...typography.bodyMedium,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  levelScrollView: {
    maxHeight: 340,
  },
  levelList: {
    gap: spacing.xs,
  },
  levelItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: 'transparent',
  },
  levelItemActive: {
    backgroundColor: colors.vermilionSubtle,
  },
  levelCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.surfaceTertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelCircleActive: {
    backgroundColor: colors.vermilion,
  },
  levelCircleText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  levelCircleTextActive: {
    color: '#FFFFFF',
  },
  levelName: {
    ...typography.body,
    flex: 1,
  },
  levelNameActive: {
    color: colors.vermilion,
    fontWeight: '600',
  },
});
