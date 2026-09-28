import React from 'react';
import {Switch, Platform} from 'react-native';
import {useTheme} from '../theme';

export interface MobileSettingsToggleProps {
  value: boolean;
  onValueChange: (val: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
}

export function MobileSettingsToggle({
  value,
  onValueChange,
  disabled = false,
  accessibilityLabel,
}: MobileSettingsToggleProps) {
  const {theme} = useTheme();

  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      trackColor={{
        false: Platform.OS === 'android' ? '#444' : theme.colors.border.subtle,
        true: theme.colors.text.accent,
      }}
      thumbColor={value ? '#ffffff' : '#f4f3f4'}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{checked: value}}
    />
  );
}
