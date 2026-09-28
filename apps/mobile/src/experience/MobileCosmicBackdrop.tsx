import React from 'react';
import {View, StyleSheet} from 'react-native';
import {useTheme} from '../theme';

export interface MobileCosmicBackdropProps {
  children?: React.ReactNode;
}

export function MobileCosmicBackdrop({children}: MobileCosmicBackdropProps) {
  const {theme, isDark} = useTheme();

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.bg.canvas}]}>
      {/* Subtle native ambient lighting glow */}
      {isDark && (
        <View
          style={[
            styles.glow,
            {
              backgroundColor: 'rgba(38,62,118,0.14)',
            },
          ]}
          pointerEvents="none"
        />
      )}
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  glow: {
    position: 'absolute',
    top: 0,
    left: '15%',
    right: '15%',
    height: 180,
    borderRadius: 90,
  },
  content: {
    flex: 1,
  },
});
