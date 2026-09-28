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

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export interface SettingItem {
  id: string;
  category: SettingCategory;
  label: string;
  description: string;
  scope: SettingScope;
  isFuture?: boolean;
  badge?: string;
  keywords: string[];
  platforms: ('web' | 'mobile')[];
}

export interface CategoryMetadata {
  id: SettingCategory;
  title: string;
  description: string;
  icon: string;
  isEnterprise?: boolean;
}

export interface SettingsFormData {
  // Account
  displayName?: string;
  bio?: string;
  education?: string;
  institution?: string;
  avatarUrl?: string;
  pronouns?: string;
  location?: string;
  fieldPrivacy?: Record<string, boolean>;

  // Appearance
  theme?: string;
  readingMode?: boolean;
  visualDensity?: 'compact' | 'comfortable';
  followSystemTheme?: boolean;

  // Language & Region
  language?: string;
  timezone?: string;
  academicCalendar?: string;

  // Accessibility
  reducedMotion?: boolean;
  fontScale?: number;
  contrast?: 'normal' | 'high';
  screenReaderMode?: boolean;

  // Learning
  dailyGoalMinutes?: number;
  learningPace?: 'gentle' | 'balanced' | 'accelerated';
  studyReminders?: boolean;

  // AI Brain
  aiProviderMode?: 'auto' | 'cloud' | 'local';
  aiAccent?: string;
  aiSpeechSpeed?: string;
  aiPersona?: 'socratic' | 'eli5' | 'exam';
  aiMultimodalSensitivity?: number;
  aiBciEnabled?: boolean;

  // Notifications
  notifEmail?: boolean;
  notifPush?: boolean;
  notifCourseUpdates?: boolean;
  notifStudyGroups?: boolean;
  notifMessages?: boolean;
  notifAiReminders?: boolean;
  notifSecurityAlerts?: boolean;
  notifWeeklyRecap?: boolean;

  // Privacy
  profileVisible?: boolean;
  learningActivityPrivate?: boolean;

  // Security
  twoFactorEnabled?: boolean;
}
