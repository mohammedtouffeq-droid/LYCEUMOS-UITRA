import React, {ReactNode} from 'react';
import {View, ScrollView, StyleSheet, StyleProp, ViewStyle} from 'react-native';

export interface ScreenContainerProps {
  children: ReactNode;
  scrollable?: boolean;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

export function ScreenContainer({
  children,
  scrollable = false,
  padded = false,
  style,
  contentContainerStyle,
}: ScreenContainerProps) {
  const containerStyle = [
    styles.container,
    padded && styles.padded,
    style,
  ];

  if (scrollable) {
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={[padded && styles.padded, contentContainerStyle]}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    );
  }

  return <View style={containerStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  padded: {
    padding: 16,
  },
});
