import type {CategoryMetadata, SettingCategory, SettingItem} from './types';

export const SETTING_CATEGORIES: CategoryMetadata[] = [
  {
    id: 'account',
    title: 'Account & Identity',
    description: 'Public profile, display identity, bio, and verification status',
    icon: 'user',
  },
  {
    id: 'appearance',
    title: 'Appearance',
    description: 'Theme palettes, reading mode, visual density, and motion',
    icon: 'eye',
  },
  {
    id: 'language',
    title: 'Language & Region',
    description: 'Interface language, regional timezone, and academic calendar',
    icon: 'globe',
  },
  {
    id: 'accessibility',
    title: 'Accessibility',
    description: 'Reduced motion, font scaling, contrast, and assistive hints',
    icon: 'sparkles',
  },
  {
    id: 'learning',
    title: 'Learning Controls',
    description: 'Study goals, focus sessions, bookmarks, and learning signals',
    icon: 'book',
  },
  {
    id: 'ai',
    title: 'AI Brain',
    description: 'Tutor persona, voice accent, speech pace, and model routing',
    icon: 'brain',
  },
  {
    id: 'notifications',
    title: 'Notifications',
    description: 'Reminders, updates, AI signals, and security alerts',
    icon: 'bell',
  },
  {
    id: 'privacy',
    title: 'Privacy & Visibility',
    description: 'Public visibility, field privacy, ghost mode, and aliases',
    icon: 'lock',
  },
  {
    id: 'security',
    title: 'Security & Access',
    description: 'Two-factor authenticator, sessions, login audit, and password',
    icon: 'shield',
  },
  {
    id: 'data',
    title: 'Data & Rights',
    description: 'Data export previews, account portability, and deletion',
    icon: 'layers',
  },
  {
    id: 'admin',
    title: 'Parent & Institution',
    description: 'Minor safety curfews, creator marketplace, and institutional LTI',
    icon: 'sliders',
    isEnterprise: true,
  },
];

export const SETTING_ITEMS: SettingItem[] = [
  // Account
  {
    id: 'account.display_name',
    category: 'account',
    label: 'Display Name',
    description: 'The name shown to peers, teachers, and in study rooms',
    scope: 'remote',
    keywords: ['name', 'profile', 'handle', 'username'],
    platforms: ['web', 'mobile'],
  },
  {
    id: 'account.bio',
    category: 'account',
    label: 'Bio & Learning Interests',
    description: 'A brief description of your educational goals and subjects',
    scope: 'remote',
    keywords: ['bio', 'interests', 'about', 'summary'],
    platforms: ['web', 'mobile'],
  },
  {
    id: 'account.verification',
    category: 'account',
    label: 'Student / Educator Verification',
    description: 'Institutional trust verification via academic credentials',
    scope: 'remote',
    badge: 'Verified Identity',
    keywords: ['verify', 'student', 'teacher', 'institution', 'badge'],
    platforms: ['web', 'mobile'],
  },

  // Appearance
  {
    id: 'appearance.theme',
    category: 'appearance',
    label: 'Theme Palette',
    description: 'Select between Midnight, Graphite, White Nebula, Aurora, and Blue Orbit',
    scope: 'local',
    badge: 'Task 1.1 Foundation',
    keywords: ['theme', 'dark mode', 'light mode', 'cinematic', 'color', 'midnight'],
    platforms: ['web', 'mobile'],
  },
  {
    id: 'appearance.reading_mode',
    category: 'appearance',
    label: 'Reading Mode',
    description: 'Enhanced typography line-height and distraction-free layout',
    scope: 'local',
    keywords: ['reading', 'typography', 'focus', 'clean', 'distraction'],
    platforms: ['web'],
  },
  {
    id: 'appearance.auto_theme',
    category: 'appearance',
    label: 'Follow System Appearance',
    description: 'Automatically adapt interface palette to operating system light/dark settings via Task 1.1 theme system',
    scope: 'local',
    badge: 'Task 1.1 Theme',
    keywords: ['system', 'auto', 'os', 'light', 'dark', 'theme'],
    platforms: ['web', 'mobile'],
  },

  // Language & Region
  {
    id: 'language.interface_language',
    category: 'language',
    label: 'Interface Language',
    description: 'Primary language across Web and Mobile (English, हिन्दी, اردو)',
    scope: 'local',
    badge: 'i18n Ready',
    keywords: ['language', 'locale', 'hindi', 'urdu', 'english', 'translation'],
    platforms: ['web', 'mobile'],
  },
  {
    id: 'language.timezone',
    category: 'language',
    label: 'Timezone & Academic Calendar',
    description: 'Used by study reminder services and streak calculation',
    scope: 'remote',
    keywords: ['timezone', 'calendar', 'time', 'region', 'schedule'],
    platforms: ['web', 'mobile'],
  },
  {
    id: 'language.rtl',
    category: 'language',
    label: 'Right-to-Left (RTL) Layout',
    description: 'Bidirectional layout direction automatically triggered for Urdu and RTL locales',
    scope: 'local',
    badge: 'Task 1.1 Architecture',
    keywords: ['rtl', 'direction', 'urdu', 'arabic', 'bidi'],
    platforms: ['web', 'mobile'],
  },

  // Accessibility
  {
    id: 'accessibility.reduced_motion',
    category: 'accessibility',
    label: 'Reduce Motion',
    description: 'Pauses celestial drifting backgrounds and minimizes UI transitions',
    scope: 'local',
    badge: 'Task 1.2 Foundation',
    keywords: ['motion', 'animation', 'space', 'drift', 'vestibular'],
    platforms: ['web', 'mobile'],
  },
  {
    id: 'accessibility.font_scale',
    category: 'accessibility',
    label: 'Font Scaling',
    description: 'Scale interface text size proportionally for high readability',
    scope: 'remote',
    keywords: ['font', 'text', 'size', 'scale', 'zoom', 'large'],
    platforms: ['web', 'mobile'],
  },
  {
    id: 'accessibility.contrast',
    category: 'accessibility',
    label: 'High Contrast Mode',
    description: 'Increases contrast ratios and border definitions across cards and controls',
    scope: 'remote',
    keywords: ['contrast', 'high contrast', 'wcag', 'readability'],
    platforms: ['web', 'mobile'],
  },
  {
    id: 'accessibility.screen_reader',
    category: 'accessibility',
    label: 'Screen Reader Assistance',
    description: 'Enables enhanced aria-live announcements and descriptive hints',
    scope: 'remote',
    keywords: ['screen reader', 'aria', 'live region', 'assistive', 'voiceover'],
    platforms: ['web', 'mobile'],
  },

  // Learning
  {
    id: 'learning.pomodoro',
    category: 'learning',
    label: 'Pomodoro Focus Sessions',
    description: 'Server-backed 25-minute timed study intervals with habit tracking',
    scope: 'remote',
    keywords: ['pomodoro', 'focus', 'timer', 'study', 'habits'],
    platforms: ['web'],
  },
  {
    id: 'learning.bookmarks',
    category: 'learning',
    label: 'Saved Bookmarks',
    description: 'Courses, practice units, and lessons saved for quick access',
    scope: 'remote',
    keywords: ['bookmarks', 'saved', 'favorites', 'courses'],
    platforms: ['web', 'mobile'],
  },
  {
    id: 'learning.signals',
    category: 'learning',
    label: 'Adaptive Learning Signals',
    description: 'Logged behavior events that shape personalized study recommendations',
    scope: 'remote',
    keywords: ['signals', 'adaptive', 'recommendations', 'progress'],
    platforms: ['web'],
  },

  // AI Brain
  {
    id: 'ai.provider_mode',
    category: 'ai',
    label: 'AI Model Provider Mode',
    description: 'Choose automatic model selection, cloud AI, or low-latency local execution',
    scope: 'remote',
    keywords: ['ai', 'model', 'cloud', 'local', 'onnx', 'runtime'],
    platforms: ['web'],
  },
  {
    id: 'ai.persona',
    category: 'ai',
    label: 'AI Tutor Persona',
    description: 'Socratic questioning, simplified (ELI5), or strict exam orientation',
    scope: 'remote',
    keywords: ['persona', 'socratic', 'tutor', 'style', 'eli5'],
    platforms: ['web', 'mobile'],
  },
  {
    id: 'ai.voice_accent',
    category: 'ai',
    label: 'AI Voice Accent & Speech Rate',
    description: 'Speech synthesis voice accent and playback speed (0.5x to 2.0x)',
    scope: 'remote',
    keywords: ['voice', 'speech', 'accent', 'audio', 'tts'],
    platforms: ['web', 'mobile'],
  },
  {
    id: 'ai.multimodal_sensitivity',
    category: 'ai',
    label: 'Multimodal Vision Sensitivity',
    description: 'Threshold sensitivity for diagram and handwritten formula recognition',
    scope: 'remote',
    keywords: ['multimodal', 'vision', 'camera', 'ocr', 'diagram'],
    platforms: ['web'],
  },

  // Notifications
  {
    id: 'notifications.channels',
    category: 'notifications',
    label: 'Notification Channels',
    description: 'Configure email and push delivery for study alerts and recaps',
    scope: 'remote',
    keywords: ['notifications', 'email', 'push', 'alerts'],
    platforms: ['web', 'mobile'],
  },
  {
    id: 'notifications.learning_reminders',
    category: 'notifications',
    label: 'AI Tutor & Goal Reminders',
    description: 'Gentle nudges when micro-goals or practice sessions are due',
    scope: 'remote',
    keywords: ['reminders', 'nudges', 'goals', 'practice'],
    platforms: ['web', 'mobile'],
  },

  // Privacy
  {
    id: 'privacy.profile_visible',
    category: 'privacy',
    label: 'Profile Visibility',
    description: 'Allow other learners to discover your profile and mutual study connections',
    scope: 'remote',
    keywords: ['visibility', 'public', 'private', 'discovery'],
    platforms: ['web', 'mobile'],
  },
  {
    id: 'privacy.ghost_mode',
    category: 'privacy',
    label: 'Ghost Mode',
    description: 'Hide presence, last seen, and read receipts from specific connections',
    scope: 'remote',
    badge: 'Connection-Specific',
    keywords: ['ghost', 'stealth', 'online', 'receipts', 'presence'],
    platforms: ['web'],
  },
  {
    id: 'privacy.aliases',
    category: 'privacy',
    label: 'Incognito Aliases',
    description: 'Switch between personal, institutional, or anonymous study identities',
    scope: 'remote',
    keywords: ['alias', 'incognito', 'anonymous', 'pseudonym'],
    platforms: ['web'],
  },

  // Security
  {
    id: 'security.2fa',
    category: 'security',
    label: 'Authenticator App 2FA',
    description: 'TOTP two-factor authentication compatible with standard authenticator apps',
    scope: 'remote',
    badge: 'Server Backed',
    keywords: ['2fa', 'totp', 'mfa', 'authenticator', 'security', 'backup codes'],
    platforms: ['web', 'mobile'],
  },
  {
    id: 'security.sessions',
    category: 'security',
    label: 'Active Sessions & Devices',
    description: 'View authenticated browser sessions with one-click logout everywhere',
    scope: 'remote',
    keywords: ['sessions', 'devices', 'logout', 'tokens', 'ip'],
    platforms: ['web', 'mobile'],
  },
  {
    id: 'security.login_audit',
    category: 'security',
    label: 'Login Audit History',
    description: 'Chronological record of recent successful and failed sign-in attempts',
    scope: 'remote',
    keywords: ['audit', 'history', 'logins', 'suspicious'],
    platforms: ['web'],
  },

  // Data
  {
    id: 'data.export',
    category: 'data',
    label: 'Data Portability & Export',
    description: 'Preview and download your personal learning records, notes, and activity data',
    scope: 'remote',
    keywords: ['export', 'data', 'download', 'backup', 'gdpr'],
    platforms: ['web'],
  },
  {
    id: 'data.delete_account',
    category: 'data',
    label: 'Account Deletion Workflow',
    description: 'Permanent removal of learner account requires a dedicated destructive workflow (not connected)',
    scope: 'future',
    isFuture: true,
    badge: 'Future / Dedicated destructive workflow required',
    keywords: ['delete', 'destroy', 'account', 'forget', 'privacy'],
    platforms: ['web'],
  },

  // Admin / Institutional
  {
    id: 'admin.minor_curfew',
    category: 'admin',
    label: 'Family & Minor Safety Curfew',
    description: 'Parent-supervised study time limits and curfew windows',
    scope: 'remote',
    badge: 'Parent Policy',
    keywords: ['parent', 'curfew', 'minor', 'safety', 'limits'],
    platforms: ['web'],
  },
  {
    id: 'admin.enterprise_lti',
    category: 'admin',
    label: 'Institutional LTI & LMS Integrations',
    description: 'Canvas, Blackboard, and Moodle interoperability compliance boundary',
    scope: 'future',
    badge: 'Future / Boundary',
    keywords: ['lti', 'lms', 'canvas', 'blackboard', 'school', 'enterprise'],
    platforms: ['web'],
  },
];

export function getCategoryMetadata(id: SettingCategory): CategoryMetadata | undefined {
  return SETTING_CATEGORIES.find(c => c.id === id);
}

export function getItemsByCategory(category: SettingCategory): SettingItem[] {
  return SETTING_ITEMS.filter(item => item.category === category);
}

export function searchSettings(query: string, platform?: 'web' | 'mobile'): SettingItem[] {
  const clean = query.trim().toLowerCase();
  if (!clean) return [];

  return SETTING_ITEMS.filter(item => {
    if (platform && !item.platforms.includes(platform)) return false;
    return (
      item.label.toLowerCase().includes(clean) ||
      item.description.toLowerCase().includes(clean) ||
      item.category.toLowerCase().includes(clean) ||
      item.keywords.some(k => k.toLowerCase().includes(clean))
    );
  });
}
