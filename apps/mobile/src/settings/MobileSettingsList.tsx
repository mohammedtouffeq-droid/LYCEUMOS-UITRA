import React from 'react';
import {View, Text, Pressable, ScrollView, StyleSheet} from 'react-native';
import {useTheme} from '../theme';
import {MOBILE_SETTING_CATEGORIES} from './SettingsRegistry';
import type {SettingCategory} from './types';

export interface MobileSettingsListProps {
  onSelectCategory: (category: SettingCategory) => void;
}

export function MobileSettingsList({onSelectCategory}: MobileSettingsListProps) {
  const {theme} = useTheme();

  return (
    <ScrollView
      style={[styles.container, {backgroundColor: theme.colors.bg.canvas}]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerBlock}>
        <Text
          style={[styles.eyebrow, {color: theme.colors.text.accent}]}
          allowFontScaling
          maxFontSizeMultiplier={1.5}
        >
          LYCEUM CONTROL CENTER
        </Text>
        <Text
          style={[styles.title, {color: theme.colors.text.primary}]}
          allowFontScaling
          maxFontSizeMultiplier={1.8}
        >
          Settings & Preferences
        </Text>
        <Text
          style={[styles.subtitle, {color: theme.colors.text.muted}]}
          allowFontScaling
          maxFontSizeMultiplier={1.6}
        >
          Configure appearance, language, AI Brain, accessibility, and security.
        </Text>
      </View>

      <View style={[styles.card, {backgroundColor: theme.colors.bg.surface, borderColor: theme.colors.border.subtle}]}>
        {MOBILE_SETTING_CATEGORIES.map(cat => (
          <Pressable
            key={cat.id}
            onPress={() => onSelectCategory(cat.id)}
            style={({pressed}) => [
              styles.item,
              {borderBottomColor: theme.colors.border.subtle, opacity: pressed ? 0.7 : 1},
            ]}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`${cat.title} settings`}
            accessibilityHint={`Navigates to ${cat.title} settings`}
          >
            <View style={styles.itemText}>
              <View style={styles.titleRow}>
                <Text
                  style={[styles.itemTitle, {color: theme.colors.text.primary}]}
                  allowFontScaling
                  maxFontSizeMultiplier={1.8}
                >
                  {cat.title}
                </Text>
                {cat.badge && (
                  <View style={[styles.badge, {backgroundColor: theme.colors.badge.bg, borderColor: theme.colors.badge.border}]}>
                    <Text style={[styles.badgeText, {color: theme.colors.badge.text}]}>{cat.badge}</Text>
                  </View>
                )}
              </View>
              <Text
                style={[styles.itemDesc, {color: theme.colors.text.muted}]}
                allowFontScaling
                maxFontSizeMultiplier={1.6}
              >
                {cat.description}
              </Text>
            </View>
            <Text style={[styles.chevron, {color: theme.colors.text.muted}]}>›</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  headerBlock: {
    marginBottom: 20,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    marginTop: 4,
  },
  subtitle: {
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  item: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  itemText: {
    flex: 1,
    paddingRight: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '700',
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
  itemDesc: {
    fontSize: 12,
    marginTop: 3,
    lineHeight: 16,
  },
  chevron: {
    fontSize: 22,
    fontWeight: '400',
    marginLeft: 8,
  },
});
