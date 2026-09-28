import type {MobileCategoryMetadata, SettingCategory} from './types';

export const MOBILE_SETTING_CATEGORIES: MobileCategoryMetadata[] = [
  {
    id: 'appearance',
    title: 'Appearance',
    description: 'Theme palettes, contrast, and visual density',
    icon: 'palette',
    badge: 'Task 1.1',
  },
  {
    id: 'accessibility',
    title: 'Accessibility',
    description: 'Reduced motion, font scaling, and screen reader hints',
    icon: 'eye',
    badge: 'Task 1.2',
  },
  {
    id: 'account',
    title: 'Account & Identity',
    description: 'Public profile, display name, and institutional badges',
    icon: 'user',
  },
  {
    id: 'language',
    title: 'Language & Region',
    description: 'Language, timezone, and calendar formatting',
    icon: 'globe',
  },
  {
    id: 'ai',
    title: 'AI Brain',
    description: 'Tutor persona, voice accent, and speech speed',
    icon: 'sparkles',
  },
  {
    id: 'learning',
    title: 'Learning Controls',
    description: 'Study habits, daily target, and focus pacing',
    icon: 'book',
  },
  {
    id: 'notifications',
    title: 'Notifications',
    description: 'Push alerts, course updates, and reminders',
    icon: 'bell',
  },
  {
    id: 'privacy',
    title: 'Privacy & Visibility',
    description: 'Public visibility and connection privacy',
    icon: 'lock',
  },
  {
    id: 'security',
    title: 'Security & Access',
    description: '2FA status and active mobile sessions',
    icon: 'shield',
  },
  {
    id: 'data',
    title: 'Data & Rights',
    description: 'Personal data export preview and account rights',
    icon: 'layers',
  },
  {
    id: 'admin',
    title: 'Parent & Safety',
    description: 'Minor safety curfews and institutional policies',
    icon: 'sliders',
    badge: 'Family',
  },
];

export function getMobileCategory(id: SettingCategory): MobileCategoryMetadata | undefined {
  return MOBILE_SETTING_CATEGORIES.find(c => c.id === id);
}
