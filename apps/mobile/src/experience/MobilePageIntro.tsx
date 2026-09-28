import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {useTheme} from '../theme';

export interface MobilePageIntroProps {
  eyebrow?: string;
  title: string;
  description?: string;
  badge?: React.ReactNode;
}

export function MobilePageIntro({
  eyebrow,
  title,
  description,
  badge,
}: MobilePageIntroProps) {
  const {theme} = useTheme();

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        {eyebrow ? (
          <Text
            style={[styles.eyebrow, {color: theme.colors.text.accent}]}
            allowFontScaling={true}
            maxFontSizeMultiplier={1.4}
          >
            {eyebrow.toUpperCase()}
          </Text>
        ) : null}
        {badge}
      </View>

      <Text
        style={[styles.title, {color: theme.colors.text.primary}]}
        allowFontScaling={true}
        maxFontSizeMultiplier={1.6}
      >
        {title}
      </Text>

      {description ? (
        <Text
          style={[styles.description, {color: theme.colors.text.secondary}]}
          allowFontScaling={true}
          maxFontSizeMultiplier={1.6}
        >
          {description}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
  },
});
