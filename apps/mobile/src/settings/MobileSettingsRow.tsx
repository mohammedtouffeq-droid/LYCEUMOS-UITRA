import React, {ReactNode} from 'react';
import {View, Text, StyleSheet, StyleProp, ViewStyle} from 'react-native';
import {useTheme} from '../theme';

export interface MobileSettingsRowProps {
  label: string;
  description?: string;
  badge?: string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function MobileSettingsRow({
  label,
  description,
  badge,
  children,
  style,
}: MobileSettingsRowProps) {
  const {theme} = useTheme();

  return (
    <View
      style={[
        styles.row,
        {borderBottomColor: theme.colors.border.subtle},
        style,
      ]}
    >
      <View style={styles.textContainer}>
        <View style={styles.labelRow}>
          <Text
            style={[styles.label, {color: theme.colors.text.primary}]}
            allowFontScaling={true}
            maxFontSizeMultiplier={1.8}
          >
            {label}
          </Text>
          {badge && (
            <View
              style={[
                styles.badge,
                {backgroundColor: theme.colors.badge.bg, borderColor: theme.colors.badge.border},
              ]}
            >
              <Text
                style={[styles.badgeText, {color: theme.colors.badge.text}]}
                allowFontScaling={true}
                maxFontSizeMultiplier={1.4}
              >
                {badge}
              </Text>
            </View>
          )}
        </View>
        {description && (
          <Text
            style={[styles.description, {color: theme.colors.text.muted}]}
            allowFontScaling={true}
            maxFontSizeMultiplier={1.6}
          >
            {description}
          </Text>
        )}
      </View>
      <View style={styles.controlContainer}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  textContainer: {
    flex: 1,
    paddingRight: 12,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
  },
  description: {
    fontSize: 12,
    marginTop: 3,
    lineHeight: 16,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  controlContainer: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
});
