import React from 'react';
import {View, Text, Pressable, ScrollView, StyleSheet, StyleProp, ViewStyle} from 'react-native';
import {useTheme} from '../theme';

export interface MobileNavItem {
  id: string;
  label: string;
}

export const DEFAULT_MOBILE_NAV_ITEMS: MobileNavItem[] = [
  {id: 'home', label: 'Home'},
  {id: 'curriculum', label: 'Learn'},
  {id: 'practice', label: 'Practice'},
  {id: 'tutor', label: 'Tutor'},
  {id: 'rooms', label: 'Rooms'},
  {id: 'future', label: 'Future'},
  {id: 'atoz', label: 'A→Z'},
  {id: 'progress', label: 'Progress'},
  {id: 'assessment', label: 'Exam'},
  {id: 'agent', label: 'Agent'},
  {id: 'learningos', label: 'OS'},
];

export interface MobileBottomNavProps {
  activeScreen: string;
  onSelectScreen: (screenId: string) => void;
  items?: MobileNavItem[];
  style?: StyleProp<ViewStyle>;
}

export function MobileBottomNav({
  activeScreen,
  onSelectScreen,
  items = DEFAULT_MOBILE_NAV_ITEMS,
  style,
}: MobileBottomNavProps) {
  const {theme} = useTheme();

  return (
    <View
      style={[
        styles.nav,
        {backgroundColor: theme.colors.nav.bg, borderTopColor: theme.colors.nav.border},
        style,
      ]}
      accessibilityRole="tablist"
      aria-label="Main navigation tabs"
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {items.map(item => {
          const isActive = activeScreen === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => onSelectScreen(item.id)}
              style={styles.navItem}
              accessible={true}
              accessibilityRole="tab"
              accessibilityLabel={item.label}
              accessibilityState={{selected: isActive}}
              accessibilityHint={`Switches to ${item.label} screen`}
            >
              <Text
                style={
                  isActive
                    ? [styles.active, {color: theme.colors.nav.active}]
                    : [styles.muted, {color: theme.colors.nav.muted}]
                }
                allowFontScaling={true}
                maxFontSizeMultiplier={1.8}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  nav: {
    height: 62,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  scrollContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  navItem: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  active: {
    fontWeight: '900',
  },
  muted: {
    fontWeight: '500',
  },
});
