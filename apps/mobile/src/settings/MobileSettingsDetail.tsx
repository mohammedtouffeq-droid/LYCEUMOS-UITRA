import React, {useState} from 'react';
import {View, Text, Pressable, ScrollView, StyleSheet} from 'react-native';
import {useTheme, THEMES, ThemeId} from '../theme';
import {MobileSettingsRow} from './MobileSettingsRow';
import {MobileSettingsToggle} from './MobileSettingsToggle';
import {getMobileCategory} from './SettingsRegistry';
import type {SettingCategory} from './types';

export interface MobileSettingsDetailProps {
  category: SettingCategory;
  onBack: () => void;
}

export function MobileSettingsDetail({category, onBack}: MobileSettingsDetailProps) {
  const {theme, themeId, setTheme} = useTheme();
  const cat = getMobileCategory(category);

  // Local settings state
  const [reducedMotion, setReducedMotion] = useState(false);
  const [screenReaderHints, setScreenReaderHints] = useState(false);
  const [profileVisible, setProfileVisible] = useState(true);
  const [pushNotifs, setPushNotifs] = useState(true);
  const [aiReminders, setAiReminders] = useState(true);

  return (
    <View style={[styles.container, {backgroundColor: theme.colors.bg.canvas}]}>
      {/* Back Header */}
      <View style={[styles.header, {borderBottomColor: theme.colors.border.subtle}]}>
        <Pressable
          onPress={onBack}
          style={styles.backButton}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Back to settings list"
        >
          <Text style={[styles.backText, {color: theme.colors.text.accent}]}>‹ Back</Text>
        </Pressable>
        <Text
          style={[styles.headerTitle, {color: theme.colors.text.primary}]}
          allowFontScaling
          maxFontSizeMultiplier={1.8}
        >
          {cat?.title || 'Settings'}
        </Text>
        <View style={{width: 60}} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text
          style={[styles.desc, {color: theme.colors.text.muted}]}
          allowFontScaling
          maxFontSizeMultiplier={1.6}
        >
          {cat?.description}
        </Text>

        <View style={[styles.card, {backgroundColor: theme.colors.bg.surface, borderColor: theme.colors.border.subtle}]}>
          {category === 'appearance' && (
            <>
              <View style={styles.sectionTitleBlock}>
                <Text style={[styles.sectionTitle, {color: theme.colors.text.accent}]}>THEME PALETTE</Text>
              </View>
              {Object.keys(THEMES).map(id => {
                const isSelected = themeId === id;
                const tName = THEMES[id as ThemeId].name;
                return (
                  <Pressable
                    key={id}
                    onPress={() => setTheme(id as ThemeId)}
                    style={[
                      styles.themeOption,
                      {borderBottomColor: theme.colors.border.subtle},
                    ]}
                    accessibilityRole="radio"
                    accessibilityState={{selected: isSelected}}
                    accessibilityLabel={`${tName} theme`}
                  >
                    <Text
                      style={[
                        styles.themeName,
                        {color: isSelected ? theme.colors.text.accent : theme.colors.text.primary, fontWeight: isSelected ? '800' : '500'},
                      ]}
                    >
                      {tName}
                    </Text>
                    {isSelected && <Text style={{color: theme.colors.text.accent, fontWeight: '900'}}>✓</Text>}
                  </Pressable>
                );
              })}
            </>
          )}

          {category === 'accessibility' && (
            <>
              <MobileSettingsRow
                label="Reduce Motion"
                description="Minimizes screen transitions and drifting animations."
                badge="Task 1.2"
              >
                <MobileSettingsToggle
                  value={reducedMotion}
                  onValueChange={setReducedMotion}
                  accessibilityLabel="Toggle reduce motion"
                />
              </MobileSettingsRow>
              <MobileSettingsRow
                label="Screen Reader Mode"
                description="Enables enhanced accessibility announcements."
              >
                <MobileSettingsToggle
                  value={screenReaderHints}
                  onValueChange={setScreenReaderHints}
                  accessibilityLabel="Toggle screen reader mode"
                />
              </MobileSettingsRow>
            </>
          )}

          {category === 'account' && (
            <View style={{padding: 16}}>
              <Text style={[{color: theme.colors.text.primary, fontSize: 16, fontWeight: '700'}]}>Mobile Identity</Text>
              <Text style={[{color: theme.colors.text.muted, fontSize: 13, marginTop: 4, lineHeight: 18}]}>
                Your account is authenticated via your Lyceum secure token. Full profile bio and avatar editing is available in the Web Control Center.
              </Text>
            </View>
          )}

          {category === 'privacy' && (
            <MobileSettingsRow
              label="Profile Visibility"
              description="Allow other learners on Lyceum to discover your profile."
            >
              <MobileSettingsToggle
                value={profileVisible}
                onValueChange={setProfileVisible}
                accessibilityLabel="Toggle profile visibility"
              />
            </MobileSettingsRow>
          )}

          {category === 'notifications' && (
            <>
              <MobileSettingsRow
                label="Push Notifications"
                description="Receive study reminders and goal alerts on this device."
              >
                <MobileSettingsToggle
                  value={pushNotifs}
                  onValueChange={setPushNotifs}
                  accessibilityLabel="Toggle push notifications"
                />
              </MobileSettingsRow>
              <MobileSettingsRow
                label="AI Tutor Reminders"
                description="Nudges when adaptive practice milestones are due."
              >
                <MobileSettingsToggle
                  value={aiReminders}
                  onValueChange={setAiReminders}
                  accessibilityLabel="Toggle AI tutor reminders"
                />
              </MobileSettingsRow>
            </>
          )}

          {['language', 'ai', 'learning', 'security', 'data', 'admin'].includes(category) && (
            <View style={{padding: 16}}>
              <Text style={[{color: theme.colors.text.primary, fontSize: 16, fontWeight: '700'}]}>{cat?.title}</Text>
              <Text style={[{color: theme.colors.text.muted, fontSize: 13, marginTop: 6, lineHeight: 18}]}>
                This settings subsystem conforms to the unified Lyceum Control Center architecture. Detailed server configurations can also be synchronized via the Web Control Center.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    minWidth: 60,
    minHeight: 44,
    justifyContent: 'center',
  },
  backText: {
    fontSize: 16,
    fontWeight: '700',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  desc: {
    fontSize: 13,
    marginBottom: 16,
    lineHeight: 18,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  sectionTitleBlock: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  themeOption: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  themeName: {
    fontSize: 15,
  },
});
