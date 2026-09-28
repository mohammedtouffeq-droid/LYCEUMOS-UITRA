import React, {ReactNode} from 'react';
import {View, Text, StyleSheet, ViewStyle, StyleProp} from 'react-native';
import {useTheme} from '../theme';

export interface MobileHeaderProps {
  title: string;
  eyebrow?: string;
  leftAction?: ReactNode;
  rightAction?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function MobileHeader({
  title,
  eyebrow,
  leftAction,
  rightAction,
  style,
}: MobileHeaderProps) {
  const {theme} = useTheme();

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: theme.colors.bg.surface,
          borderBottomColor: theme.colors.border.subtle,
        },
        style,
      ]}
      accessibilityRole="header"
    >
      <View style={styles.left}>{leftAction}</View>
      <View style={styles.center}>
        {eyebrow && (
          <Text
            style={[styles.eyebrow, {color: theme.colors.text.accent}]}
            allowFontScaling
            maxFontSizeMultiplier={1.5}
          >
            {eyebrow}
          </Text>
        )}
        <Text
          style={[styles.title, {color: theme.colors.text.primary}]}
          numberOfLines={1}
          allowFontScaling
          maxFontSizeMultiplier={1.8}
        >
          {title}
        </Text>
      </View>
      <View style={styles.right}>{rightAction}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  left: {
    minWidth: 40,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  right: {
    minWidth: 40,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
});
