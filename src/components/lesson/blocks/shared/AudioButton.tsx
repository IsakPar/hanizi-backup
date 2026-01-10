/**
 * AudioButton
 *
 * Reusable audio playback button with pressed state feedback.
 * Shows vermilion fill when playing, similar to vocab practice.
 */

import React from 'react';
import { TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Volume2 } from 'lucide-react-native';
import { colors, shadows } from '../../../../theme';

type ButtonSize = 'small' | 'medium' | 'large';

interface AudioButtonProps {
  onPress: () => void;
  isPlaying?: boolean;
  isLoading?: boolean;
  size?: ButtonSize;
  disabled?: boolean;
}

const sizeConfig: Record<ButtonSize, { button: number; icon: number }> = {
  small: { button: 32, icon: 16 },
  medium: { button: 40, icon: 20 },
  large: { button: 48, icon: 24 },
};

export function AudioButton({
  onPress,
  isPlaying = false,
  isLoading = false,
  size = 'medium',
  disabled = false,
}: AudioButtonProps) {
  const config = sizeConfig[size];

  return (
    <TouchableOpacity
      style={[
        styles.button,
        {
          width: config.button,
          height: config.button,
          borderRadius: config.button / 2,
        },
        isPlaying && styles.buttonActive,
        disabled && styles.buttonDisabled,
      ]}
      onPress={onPress}
      disabled={disabled || isLoading}
      activeOpacity={0.7}
    >
      {isLoading ? (
        <ActivityIndicator
          size="small"
          color={isPlaying ? '#FFFFFF' : colors.vermilion}
        />
      ) : (
        <Volume2
          size={config.icon}
          color={isPlaying ? '#FFFFFF' : colors.vermilion}
        />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.vermilionSubtle,
    ...shadows.sm,
  },
  buttonActive: {
    backgroundColor: colors.vermilion,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});
