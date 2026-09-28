import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {useTheme} from '../theme';

export interface MobileMetricCardProps {
  label: string;
  value: string | number;
  note?: string;
}

export function MobileMetricCard({label, value, note}: MobileMetricCardProps) {
  const {theme} = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.bg.surface,
          borderColor: theme.colors.border.subtle,
        },
      ]}
    >
      <Text
        style={[styles.label, {color: theme.colors.text.muted}]}
        allowFontScaling={true}
        maxFontSizeMultiplier={1.4}
      >
        {label.toUpperCase()}
      </Text>
      <Text
        style={[styles.value, {color: theme.colors.text.primary}]}
        allowFontScaling={true}
        maxFontSizeMultiplier={1.5}
      >
        {value}
      </Text>
      {note ? (
        <Text
          style={[styles.note, {color: theme.colors.text.secondary}]}
          allowFontScaling={true}
          maxFontSizeMultiplier={1.4}
        >
          {note}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    minHeight: 88,
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  value: {
    fontSize: 22,
    fontWeight: '900',
  },
  note: {
    fontSize: 11,
    marginTop: 4,
  },
});
