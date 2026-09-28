'use client';

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import type {SaveState, SettingCategory, SettingItem, SettingsFormData} from './types';
import {searchSettings} from './SettingsRegistry';
import {api} from '../api';

export interface SettingsContextValue {
  activeCategory: SettingCategory;
  setActiveCategory: (cat: SettingCategory) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchResults: SettingItem[];
  formData: SettingsFormData;
  updateField: <K extends keyof SettingsFormData>(key: K, value: SettingsFormData[K]) => void;
  saveStatus: SaveState;
  saveMessage: string;
  isBusy: boolean;
  saveCategory: (category: SettingCategory) => Promise<boolean>;
  resetSaveStatus: () => void;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

export interface SettingsProviderProps {
  children: ReactNode;
  initialCategory?: SettingCategory;
}

export function SettingsProvider({
  children,
  initialCategory = 'account',
}: SettingsProviderProps) {
  const [activeCategory, setActiveCategory] = useState<SettingCategory>(initialCategory);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [saveStatus, setSaveStatus] = useState<SaveState>('idle');
  const [saveMessage, setSaveMessage] = useState<string>('');
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [formData, setFormData] = useState<SettingsFormData>({
    fontScale: 100,
    contrast: 'normal',
    aiProviderMode: 'auto',
    aiAccent: 'neutral',
    aiSpeechSpeed: '1.0',
    aiPersona: 'socratic',
    aiMultimodalSensitivity: 70,
    notifEmail: true,
    notifPush: true,
    notifCourseUpdates: true,
    notifAiReminders: true,
    notifSecurityAlerts: true,
  });

  // Load initial settings data from backend endpoints when available
  useEffect(() => {
    let active = true;

    async function loadInitial() {
      try {
        const [profile, loc, acc, notif, ai] = await Promise.allSettled([
          api<any>('/api/advanced/profile'),
          api<any>('/api/advanced/preferences/localization'),
          api<any>('/api/advanced/preferences/accessibility'),
          api<any>('/api/advanced/preferences/notifications'),
          api<any>('/api/advanced/ai/preferences'),
        ]);

        if (!active) return;

        setFormData(prev => ({
          ...prev,
          displayName: profile.status === 'fulfilled' ? profile.value.display_name : prev.displayName,
          bio: profile.status === 'fulfilled' ? profile.value.bio : prev.bio,
          education: profile.status === 'fulfilled' ? profile.value.education : prev.education,
          institution: profile.status === 'fulfilled' ? profile.value.institution : prev.institution,
          language: loc.status === 'fulfilled' ? loc.value.language : prev.language,
          timezone: loc.status === 'fulfilled' ? loc.value.timezone : prev.timezone,
          fontScale: acc.status === 'fulfilled' && acc.value.font_scale ? acc.value.font_scale : prev.fontScale,
          contrast: acc.status === 'fulfilled' && acc.value.contrast ? acc.value.contrast : prev.contrast,
          screenReaderMode: acc.status === 'fulfilled' ? !!acc.value.screen_reader_mode : prev.screenReaderMode,
          aiProviderMode: ai.status === 'fulfilled' ? ai.value.provider_mode : prev.aiProviderMode,
          aiAccent: ai.status === 'fulfilled' ? ai.value.accent : prev.aiAccent,
          aiSpeechSpeed: ai.status === 'fulfilled' ? ai.value.speech_speed : prev.aiSpeechSpeed,
          aiPersona: ai.status === 'fulfilled' ? ai.value.persona : prev.aiPersona,
          aiMultimodalSensitivity: ai.status === 'fulfilled' ? ai.value.multimodal_sensitivity : prev.aiMultimodalSensitivity,
          ...(notif.status === 'fulfilled' && notif.value ? notif.value : {}),
        }));
      } catch {
        // Fallback to local default state if not authenticated or offline
      }
    }

    loadInitial();
    return () => {
      active = false;
    };
  }, []);

  const searchResults = searchQuery ? searchSettings(searchQuery, 'web') : [];

  const updateField = useCallback(<K extends keyof SettingsFormData>(key: K, value: SettingsFormData[K]) => {
    setFormData(prev => ({...prev, [key]: value}));
    setSaveStatus('idle');
  }, []);

  const resetSaveStatus = useCallback(() => {
    setSaveStatus('idle');
    setSaveMessage('');
  }, []);

  const saveCategory = useCallback(async (category: SettingCategory): Promise<boolean> => {
    setIsBusy(true);
    setSaveStatus('saving');
    setSaveMessage('');

    try {
      if (category === 'account') {
        await api('/api/advanced/profile', {
          method: 'PUT',
          body: JSON.stringify({
            display_name: formData.displayName,
            bio: formData.bio,
            education: formData.education,
            institution: formData.institution,
            pronouns: formData.pronouns,
            location: formData.location,
          }),
        });
        setSaveMessage('Profile settings saved successfully.');
      } else if (category === 'appearance') {
        // Appearance settings are persisted via ThemeContext and localStorage
        setSaveMessage('Appearance preferences applied locally.');
      } else if (category === 'language') {
        await api('/api/advanced/preferences/localization', {
          method: 'PUT',
          body: JSON.stringify({
            data: {
              language: formData.language || 'en',
              timezone: formData.timezone || 'UTC',
              academic_calendar: formData.academicCalendar || 'global',
            },
          }),
        });
        setSaveMessage('Language and regional settings saved.');
      } else if (category === 'accessibility') {
        await api('/api/advanced/preferences/accessibility', {
          method: 'PUT',
          body: JSON.stringify({
            data: {
              font_scale: formData.fontScale || 100,
              contrast: formData.contrast || 'normal',
              screen_reader_mode: !!formData.screenReaderMode,
            },
          }),
        });
        setSaveMessage('Accessibility preferences updated.');
      } else if (category === 'ai') {
        await api('/api/advanced/ai/preferences', {
          method: 'PUT',
          body: JSON.stringify({
            provider_mode: formData.aiProviderMode || 'auto',
            accent: formData.aiAccent || 'neutral',
            speech_speed: formData.aiSpeechSpeed || '1.0',
            persona: formData.aiPersona || 'socratic',
            multimodal_sensitivity: formData.aiMultimodalSensitivity ?? 70,
            bci_enabled: !!formData.aiBciEnabled,
          }),
        });
        setSaveMessage('AI Brain preferences saved.');
      } else if (category === 'notifications') {
        await api('/api/advanced/preferences/notifications', {
          method: 'PUT',
          body: JSON.stringify({
            data: {
              email: !!formData.notifEmail,
              push: !!formData.notifPush,
              course_updates: !!formData.notifCourseUpdates,
              study_groups: !!formData.notifStudyGroups,
              messages: !!formData.notifMessages,
              ai_reminders: !!formData.notifAiReminders,
              security_alerts: !!formData.notifSecurityAlerts,
              weekly_recap: !!formData.notifWeeklyRecap,
            },
          }),
        });
        setSaveMessage('Notification preferences updated.');
      } else if (category === 'privacy') {
        await api('/api/identity/profile', {
          method: 'PUT',
          body: JSON.stringify({
            profile_visible: formData.profileVisible !== false,
          }),
        });
        setSaveMessage('Privacy settings updated.');
      } else {
        setSaveMessage(`${category} preferences registered.`);
      }

      setSaveStatus('saved');
      return true;
    } catch (err: unknown) {
      setSaveStatus('error');
      setSaveMessage(err instanceof Error ? err.message : 'Failed to save settings.');
      return false;
    } finally {
      setIsBusy(false);
    }
  }, [formData]);

  return (
    <SettingsContext.Provider
      value={{
        activeCategory,
        setActiveCategory,
        searchQuery,
        setSearchQuery,
        searchResults,
        formData,
        updateField,
        saveStatus,
        saveMessage,
        isBusy,
        saveCategory,
        resetSaveStatus,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettingsContext(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettingsContext must be used within a <SettingsProvider>');
  }
  return context;
}
