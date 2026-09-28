import React from 'react';
import {View, Text, Pressable, StyleSheet} from 'react-native';
import {useTheme} from '../theme';

export interface MobileLearningCardProps {
  eyebrow?: string;
  title: string;
  description?: string;
  badge?: React.ReactNode;
  progressPercent?: number;
  onPress?: () => void;
  actionText?: string;
}

export function MobileLearningCard({
  eyebrow,
  title,
  description,
  badge,
  progressPercent,
  onPress,
  actionText = 'Open →',
}: MobileLearningCardProps) {
  const {theme} = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({pressed}) => [
        styles.card,
        {
          backgroundColor: theme.colors.bg.surface,
          borderColor: theme.colors.border.subtle,
          opacity: pressed ? 0.92 : 1,
        },
      ]}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${description || ''}`}
    >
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
          maxFontSizeMultiplier={1.5}
        >
          {description}
        </Text>
      ) : null}

      {typeof progressPercent === 'number' && (
        <View style={styles.progressContainer}>
          <View style={[styles.progressTrack, {backgroundColor: 'rgba(255,255,255,0.08)'}]}>
            <View
              style={[
                styles.progressBar,
                {
                  width: `${Math.min(100, Math.max(0, progressPercent))}%`,
                  backgroundColor: theme.colors.text.accent,
                },
              ]}
            />
          </View>
        </View>
      )}

      {onPress && (
        <View style={styles.footer}>
          <Text
            style={[styles.action, {color: theme.colors.text.accent}]}
            allowFontScaling={true}
            maxFontSizeMultiplier={1.4}
          >
            {actionText}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
    minHeight: 44,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 8,
  },
  progressContainer: {
    marginTop: 6,
    marginBottom: 8,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 2,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  action: {
    fontSize: 13,
    fontWeight: '700',
  },
});
