/**
 * Lyceum — Universal Learning OS
 * Mobile Product Areas Parity
 * Phase 1 / Task 1.5
 */

export type MobileProductAreaId =
  | 'home'
  | 'curriculum'
  | 'practice'
  | 'tutor'
  | 'progress'
  | 'study-rooms'
  | 'settings';

export interface MobileProductArea {
  id: MobileProductAreaId;
  title: string;
  subtitle: string;
  icon: string;
  tabLabel: string;
}

export const MOBILE_PRODUCT_AREAS: MobileProductArea[] = [
  {id: 'home', title: 'Home Universe', subtitle: 'Learning Overview', icon: 'home', tabLabel: 'Home'},
  {id: 'curriculum', title: 'Curriculum', subtitle: 'Syllabus & Packs', icon: 'book', tabLabel: 'Learn'},
  {id: 'practice', title: 'Practice', subtitle: 'Drills & Mastery', icon: 'check', tabLabel: 'Practice'},
  {id: 'tutor', title: 'AI Tutor', subtitle: 'Socratic Companion', icon: 'sparkles', tabLabel: 'Tutor'},
  {id: 'progress', title: 'Progress', subtitle: 'Mastery Analytics', icon: 'network', tabLabel: 'Progress'},
  {id: 'study-rooms', title: 'Study Rooms', subtitle: 'Collaborative Study', icon: 'users', tabLabel: 'Rooms'},
  {id: 'settings', title: 'Control Center', subtitle: 'Preferences & Themes', icon: 'sliders', tabLabel: 'Settings'},
];

export function getMobileProductArea(id: string): MobileProductArea | undefined {
  return MOBILE_PRODUCT_AREAS.find(a => a.id === id);
}
