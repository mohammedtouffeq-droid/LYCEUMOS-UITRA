/**
 * Lyceum — Universal Learning OS
 * Global Product Information Architecture & Canonical Navigation Model
 * Phase 1 / Task 1.5
 *
 * Establishes typed product areas mapping cosmic metaphors to functional learning systems.
 */

export type ProductAreaId =
  | 'home'
  | 'learn'
  | 'curriculum'
  | 'practice'
  | 'explore'
  | 'projects'
  | 'progress'
  | 'tutor'
  | 'community'
  | 'account'
  | 'settings';

export type ExperienceMode = 'default' | 'minimal' | 'focused' | 'immersive';

export interface ProductArea {
  id: ProductAreaId;
  title: string;
  subtitle: string;
  cosmicMetaphor: string;
  href: string;
  icon: string;
  defaultExperienceMode: ExperienceMode;
  requiresAuth: boolean;
  platforms: ('web' | 'mobile')[];
  badge?: string;
  description: string;
}

export const PRODUCT_AREAS: Record<ProductAreaId, ProductArea> = {
  home: {
    id: 'home',
    title: 'Home Universe',
    subtitle: 'Your personal learning galaxy',
    cosmicMetaphor: 'Universe & Galaxy overview',
    href: '/',
    icon: 'home',
    defaultExperienceMode: 'default',
    requiresAuth: false,
    platforms: ['web', 'mobile'],
    description: 'Central overview aggregating continuing studies, daily streak, revisions, and celestial staging.',
  },
  learn: {
    id: 'learn',
    title: 'Learn',
    subtitle: 'Universal learning journeys',
    cosmicMetaphor: 'Orbital path & progression',
    href: '/learn',
    icon: 'compass',
    defaultExperienceMode: 'default',
    requiresAuth: false,
    platforms: ['web', 'mobile'],
    description: 'Curriculum explorer bridging school, university, professional skills, and lifelong learning.',
  },
  curriculum: {
    id: 'curriculum',
    title: 'Curriculum',
    subtitle: 'Structured courses and syllabi',
    cosmicMetaphor: 'Exploration missions',
    href: '/curriculum',
    icon: 'book',
    defaultExperienceMode: 'focused',
    requiresAuth: false,
    platforms: ['web', 'mobile'],
    description: 'Comprehensive course catalog, modules, prerequisite graphs, and syllabus tracking.',
  },
  practice: {
    id: 'practice',
    title: 'Practice & Mastery',
    subtitle: 'Spaced repetition & problem sets',
    cosmicMetaphor: 'Orbital drills & stabilization',
    href: '/practice',
    icon: 'check',
    defaultExperienceMode: 'focused',
    requiresAuth: true,
    platforms: ['web', 'mobile'],
    description: 'Adaptive diagnostic questions, revision queues, and skill-level mastery calibration.',
  },
  explore: {
    id: 'explore',
    title: 'Explore & Labs',
    subtitle: 'Multimodal vision and experimental tools',
    cosmicMetaphor: 'Uncharted stellar worlds',
    href: '/search',
    icon: 'search',
    defaultExperienceMode: 'default',
    requiresAuth: false,
    platforms: ['web', 'mobile'],
    description: 'Universal semantic search, computer vision interactive canvas, and emerging educational tools.',
  },
  projects: {
    id: 'projects',
    title: 'Projects & Build',
    subtitle: 'Hands-on practical expeditions',
    cosmicMetaphor: 'Planetary expeditions',
    href: '/completion',
    icon: 'square',
    defaultExperienceMode: 'focused',
    requiresAuth: true,
    platforms: ['web'],
    badge: 'Expeditions',
    description: 'Real-world software engineering, scientific synthesis, and portfolio proof artifacts.',
  },
  progress: {
    id: 'progress',
    title: 'Progress & Graph',
    subtitle: 'Compound mastery & memory moments',
    cosmicMetaphor: 'Stellar cartography',
    href: '/learning-graph',
    icon: 'network',
    defaultExperienceMode: 'default',
    requiresAuth: true,
    platforms: ['web', 'mobile'],
    description: 'Comprehensive prerequisite dependency visualization, XP tracking, and cognitive analytics.',
  },
  tutor: {
    id: 'tutor',
    title: 'AI Brain & Tutor',
    subtitle: 'Socratic guidance & voice tutor',
    cosmicMetaphor: 'Intelligent stellar companion',
    href: '/tutor',
    icon: 'sparkles',
    defaultExperienceMode: 'immersive',
    requiresAuth: true,
    platforms: ['web', 'mobile'],
    badge: 'AI Active',
    description: 'Adaptive Socratic teacher, multi-accent conversational agent, and real-time reasoning partner.',
  },
  community: {
    id: 'community',
    title: 'Community & Rooms',
    subtitle: 'Collaborative peer study rooms',
    cosmicMetaphor: 'Constellations & clusters',
    href: '/study-rooms',
    icon: 'users',
    defaultExperienceMode: 'default',
    requiresAuth: true,
    platforms: ['web', 'mobile'],
    description: 'Live peer study rooms, group pomodoro intervals, and academic discussion forums.',
  },
  account: {
    id: 'account',
    title: 'Identity & Credentials',
    subtitle: 'Verified learner identity',
    cosmicMetaphor: 'Learner coordinates',
    href: '/account',
    icon: 'user',
    defaultExperienceMode: 'minimal',
    requiresAuth: true,
    platforms: ['web', 'mobile'],
    description: 'Public student profile, institutional verification credentials, and verified achievements.',
  },
  settings: {
    id: 'settings',
    title: 'Control Center',
    subtitle: 'Global operating preferences',
    cosmicMetaphor: 'Mission control',
    href: '/settings',
    icon: 'sliders',
    defaultExperienceMode: 'default',
    requiresAuth: false,
    platforms: ['web', 'mobile'],
    description: 'System-wide themes, accessibility options, regional parameters, AI model routing, and security.',
  },
};

export const ORDERED_PRODUCT_AREAS: ProductArea[] = Object.values(PRODUCT_AREAS);

export function getProductArea(id: ProductAreaId): ProductArea {
  return PRODUCT_AREAS[id] || PRODUCT_AREAS.home;
}
