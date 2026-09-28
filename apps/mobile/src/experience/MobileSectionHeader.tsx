import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {useTheme} from '../theme';

export interface MobileSectionHeaderProps {
  eyebrow?: string;
  title: string;
  action?: React.ReactNode;
}

export function MobileSectionHeader({
  eyebrow,
  title,
  action,
}: MobileSectionHeaderProps) {
  const {theme} = useTheme();

  return (
    <View style={styles.container}>
      <View style={{flex: 1}}>
        {eyebrow ? (
          <Text
            style={[styles.eyebrow, {color: theme.colors.text.accent}]}
            allowFontScaling={true}
            maxFontSizeMultiplier={1.4}
          >
            {eyebrow.toUpperCase()}
          </Text>
        ) : null}
        <Text
          style={[styles.title, {color: theme.colors.text.primary}]}
          allowFontScaling={true}
          maxFontSizeMultiplier={1.6}
        >
          {title}
        </Text>
      </View>
      {action ? <View style={styles.actionSlot}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 18,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  actionSlot: {
    alignSelf: 'center',
  },
});
