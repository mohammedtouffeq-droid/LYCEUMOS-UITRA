import React, {ReactNode} from 'react';
import {SafeAreaView, View, Text, StyleSheet, ViewStyle, StyleProp} from 'react-native';
import {useTheme} from '../theme';

export interface MobileAppShellProps {
  children: ReactNode;
  header?: ReactNode;
  bottomNav?: ReactNode;
  overlay?: ReactNode;
  limitMessage?: string;
  style?: StyleProp<ViewStyle>;
}

export function MobileAppShell({
  children,
  header,
  bottomNav,
  overlay,
  limitMessage,
  style,
}: MobileAppShellProps) {
  const {theme} = useTheme();

  return (
    <SafeAreaView style={[styles.safe, {backgroundColor: theme.colors.bg.canvas}, style]}>
      {header}

      {limitMessage ? (
        <View
          style={[
            styles.notice,
            {backgroundColor: theme.colors.notice.bg, borderBottomColor: theme.colors.notice.border},
          ]}
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
        >
          <Text
            style={[styles.noticeText, {color: theme.colors.notice.text}]}
            allowFontScaling
            maxFontSizeMultiplier={2.0}
          >
            {limitMessage}
          </Text>
        </View>
      ) : null}

      <View style={styles.body}>{children}</View>

      {bottomNav}
      {overlay}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  notice: {
    padding: 12,
    borderBottomWidth: 1,
  },
  noticeText: {
    fontWeight: '700',
  },
  body: {
    flex: 1,
  },
});
