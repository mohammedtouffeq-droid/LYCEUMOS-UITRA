'use client';

import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect, useRef, useState} from 'react';
import {useI18n, type MessageKey} from '../../i18n';
import LanguageSwitcher from '../../components/LanguageSwitcher';
import Icon, {type IconName} from '../../components/Icons';
import {useShell} from './useShell';

export type NavigationItem = {
  href: string;
  labelKey: MessageKey;
  labelOverride?: string;
  icon: IconName;
};

export type NavigationGroup = {
  id: string;
  labelKey: MessageKey;
  labelOverride?: string;
  items: NavigationItem[];
};

export const DEFAULT_NAV_GROUPS: NavigationGroup[] = [
  {
    id: 'student-core',
    labelKey: 'nav.groupLearn',
    labelOverride: 'Core Learning',
    items: [
      {href: '/', labelKey: 'nav.dashboard', labelOverride: 'Home', icon: 'home'},
      {href: '/today', labelKey: 'nav.dashboard', labelOverride: 'Today Plan', icon: 'clock'},
      {href: '/stories', labelKey: 'nav.curriculum', labelOverride: 'Study Stories', icon: 'video'},
      {href: '/learn', labelKey: 'nav.curriculum', labelOverride: 'Learn', icon: 'book'},
      {href: '/knowledge-world', labelKey: 'nav.curriculum', labelOverride: 'Knowledge World', icon: 'network'},
      {href: '/tutor', labelKey: 'nav.aiTutor', labelOverride: 'AI Tutor', icon: 'sparkles'},
    ],
  },
  {
    id: 'practice-labs',
    labelKey: 'nav.groupLearn',
    labelOverride: 'Practice & Labs',
    items: [
      {href: '/practice', labelKey: 'nav.practice', labelOverride: 'Practice', icon: 'check'},
      {href: '/exams', labelKey: 'nav.practice', labelOverride: 'Mock Exams', icon: 'square'},
      {href: '/flashcards', labelKey: 'nav.practice', labelOverride: 'Flashcards', icon: 'layers'},
      {href: '/progress', labelKey: 'nav.dashboard', labelOverride: 'Progress', icon: 'award'},
      {href: '/graphing', labelKey: 'nav.curriculum', labelOverride: 'Graphing Lab', icon: 'compass'},
      {href: '/labs', labelKey: 'nav.curriculum', labelOverride: 'STEM Labs', icon: 'rocket'},
      {href: '/quest', labelKey: 'nav.practice', labelOverride: 'Coding Quest', icon: 'award'},
      {href: '/codex', labelKey: 'nav.curriculum', labelOverride: 'CoderX Lab', icon: 'code'},
      {href: '/whiteboard', labelKey: 'nav.curriculum', labelOverride: 'Whiteboard', icon: 'square'},
    ],
  },
  {
    id: 'community-campus',
    labelKey: 'nav.groupConnect',
    labelOverride: 'Community & Campus',
    items: [
      {href: '/doubt-world', labelKey: 'nav.social', labelOverride: 'Doubts', icon: 'message'},
      {href: '/study-rooms', labelKey: 'nav.studyRooms', labelOverride: 'Study Rooms', icon: 'users'},
      {href: '/arena', labelKey: 'nav.social', labelOverride: 'Arena & Channels', icon: 'award'},
      {href: '/school', labelKey: 'nav.teacher', labelOverride: 'School & Teachers', icon: 'cap'},
      {href: '/parent', labelKey: 'nav.dashboard', labelOverride: 'Parent Digest', icon: 'heart'},
    ],
  },
  {
    id: 'manage',
    labelKey: 'nav.groupManage',
    labelOverride: 'Preferences',
    items: [
      {href: '/onboarding', labelKey: 'nav.controlCenter', labelOverride: 'Study Plan', icon: 'compass'},
      {href: '/settings/timetable', labelKey: 'nav.dashboard', labelOverride: 'Timetable', icon: 'clock'},
      {href: '/settings', labelKey: 'nav.controlCenter', labelOverride: 'Settings', icon: 'sliders'},
      {href: '/account', labelKey: 'nav.accountAccess', labelOverride: 'Account', icon: 'user'},
    ],
  },
];

export const INSTITUTIONAL_NAV_GROUP: NavigationGroup = {
  id: 'institutional',
  labelKey: 'nav.groupConnect',
  labelOverride: 'Educator & Institution',
  items: [
    {href: '/school', labelKey: 'nav.teacher', labelOverride: 'School & Teacher Console', icon: 'cap'},
    {href: '/parent', labelKey: 'nav.dashboard', labelOverride: 'Parent Digest', icon: 'heart'},
  ],
};

export function routeIsActive(path: string, href: string) {
  return href === '/' ? path === href : path === href || path.startsWith(`${href}/`);
}

export interface AppSidebarProps {
  groups?: NavigationGroup[];
  headerSlot?: React.ReactNode;
  footerSlot?: React.ReactNode;
}

export function AppSidebar({groups = DEFAULT_NAV_GROUPS, headerSlot, footerSlot}: AppSidebarProps) {
  const path = usePathname();
  const {t} = useI18n();
  const {sidebarOpen, setSidebarOpen, isMinimal} = useShell();

  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    () => new Set(groups.map(group => group.id)),
  );

  const drawerRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setSidebarOpen(false);
  }, [path, setSidebarOpen]);

  useEffect(() => {
    if (!sidebarOpen) return;

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => closeButtonRef.current?.focus());

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setSidebarOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !drawerRef.current) return;

      const focusable = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter(element => element.offsetParent !== null);

      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [sidebarOpen, setSidebarOpen]);

  function toggleGroup(id: string) {
    setExpandedGroups(current => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  if (isMinimal) {
    return null;
  }

  return (
    <>
      {sidebarOpen && (
        <button
          className="drawer-overlay"
          type="button"
          tabIndex={-1}
          onClick={() => setSidebarOpen(false)}
          aria-label={t('accessibility.closeNavigation')}
        />
      )}
      <aside
        ref={drawerRef}
        id="primary-navigation"
        className={sidebarOpen ? 'sidebar open' : 'sidebar'}
        aria-label={t('accessibility.primaryNavigation')}
        role={sidebarOpen ? 'dialog' : undefined}
        aria-modal={sidebarOpen || undefined}
        aria-labelledby="lyceum-brand"
        suppressHydrationWarning
      >
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="12 2 20 7 20 17 12 22 4 17 4 7 12 2" />
              <circle cx="12" cy="12" r="2.6" />
            </svg>
          </span>
          <div className="brand-copy" id="lyceum-brand">
            <b>LYCEUM</b>
            <small>Learning OS</small>
          </div>
          <button
            ref={closeButtonRef}
            className="nav-close"
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label={t('accessibility.closeNavigation')}
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        {headerSlot}

        <nav className="sidebar-nav" aria-label={t('accessibility.primaryNavigation')} suppressHydrationWarning>
          {groups.map(group => {
            const expanded = expandedGroups.has(group.id);
            return (
              <section className="nav-group" key={group.id}>
                <button
                  className="nav-group-toggle"
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={`nav-group-${group.id}`}
                  onClick={() => toggleGroup(group.id)}
                >
                  <span>{group.labelOverride || t(group.labelKey)}</span>
                  <Icon name="chevron" size={14} />
                </button>
                <div
                  className={expanded ? 'nav-group-links expanded' : 'nav-group-links'}
                  id={`nav-group-${group.id}`}
                >
                  {group.items.map(item => {
                    const active = routeIsActive(path, item.href);
                    return (
                      <Link
                        onClick={() => setSidebarOpen(false)}
                        className={active ? 'active' : ''}
                        aria-current={active ? 'page' : undefined}
                        key={item.href}
                        href={item.href}
                      >
                        <Icon name={item.icon} size={16} />
                        <span>{item.labelOverride || t(item.labelKey)}</span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </nav>

        {footerSlot}

        <div className="sidebar-bottom">
          <LanguageSwitcher className="select sidebar-language" showLanguageName />
          <span style={{fontSize: 11, letterSpacing: '0.02em', opacity: 0.65}}>
            Lyceum OS · 100% Free
          </span>
        </div>
      </aside>
    </>
  );
}
