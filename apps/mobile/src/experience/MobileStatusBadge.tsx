import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {useTheme} from '../theme';
import type {MobileBadgeIntent} from './types';

export interface MobileStatusBadgeProps {
  intent?: MobileBadgeIntent;
  label: string;
}

export function MobileStatusBadge({intent = 'neutral', label}: MobileStatusBadgeProps) {
  const {theme} = useTheme();

  const getColors = () => {
    switch (intent) {
      case 'accent':
        return {bg: 'rgba(82,118,245,0.18)', text: theme.colors.text.accent, border: 'rgba(82,118,245,0.35)'};
      case 'success':
        return {bg: 'rgba(34,197,94,0.15)', text: '#4ade80', border: 'rgba(34,197,94,0.3)'};
      case 'warning':
        return {bg: 'rgba(234,179,8,0.15)', text: '#facc15', border: 'rgba(234,179,8,0.3)'};
      case 'danger':
        return {bg: 'rgba(239,68,68,0.15)', text: '#f87171', border: 'rgba(239,68,68,0.3)'};
      case 'future':
        return {bg: 'rgba(168,85,247,0.15)', text: '#c084fc', border: 'rgba(168,85,247,0.3)'};
      case 'ai':
        return {bg: 'rgba(147,197,253,0.15)', text: '#93c5fd', border: 'rgba(147,197,253,0.35)'};
      default:
        return {bg: 'rgba(255,255,255,0.08)', text: theme.colors.text.muted, border: theme.colors.border.subtle};
    }
  };

  const c = getColors();

  return (
    <View style={[styles.badge, {backgroundColor: c.bg, borderColor: c.border}]}>
      <Text
        style={[styles.text, {color: c.text}]}
        allowFontScaling={true}
        maxFontSizeMultiplier={1.4}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
