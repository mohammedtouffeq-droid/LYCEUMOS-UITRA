export type SettingCategory =
  | 'account'
  | 'appearance'
  | 'language'
  | 'accessibility'
  | 'learning'
  | 'ai'
  | 'notifications'
  | 'privacy'
  | 'security'
  | 'data'
  | 'admin';

export type SettingScope = 'local' | 'remote' | 'session' | 'future';

export interface MobileSettingItem {
  id: string;
  category: SettingCategory;
  label: string;
  description: string;
  scope: SettingScope;
  isFuture?: boolean;
  badge?: string;
  keywords: string[];
}

export interface MobileCategoryMetadata {
  id: SettingCategory;
  title: string;
  description: string;
  icon: string;
  badge?: string;
}
