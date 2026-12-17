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
    id: 'workspace',
    labelKey: 'nav.groupLearn',
    labelOverride: 'Core Workspace',
    items: [
      {href: '/', labelKey: 'nav.dashboard', labelOverride: 'Command Home', icon: 'home'},
      {href: '/curriculum', labelKey: 'nav.curriculum', labelOverride: 'World Syllabus & Books', icon: 'book'},
      {href: '/academy', labelKey: 'nav.courses', labelOverride: 'Open Faculty Academy', icon: 'cap'},
      {href: '/exams', labelKey: 'nav.practice', labelOverride: 'Past & Predicted Exams', icon: 'award'},
      {href: '/notebook', labelKey: 'nav.studio', labelOverride: 'Source Notebook & Audio', icon: 'mic'},
      {href: '/scanner', labelKey: 'nav.practice', labelOverride: 'Exam Paper Scanner', icon: 'eye'},
      {href: '/blurting', labelKey: 'nav.flashcards', labelOverride: 'Blurting & Blind-Maps', icon: 'layers'},
      {href: '/oral-exam', labelKey: 'nav.aiTutor', labelOverride: 'Socratic Oral Examiner', icon: 'message'},
      {href: '/roadmap', labelKey: 'nav.studio', labelOverride: 'Study Roadmap', icon: 'compass'},
      {href: '/tutor', labelKey: 'nav.aiTutor', labelOverride: 'AI Tutor', icon: 'sparkles'},
      {href: '/codex', labelKey: 'nav.codex', labelOverride: 'CoderX Ultra', icon: 'terminal'},
    ],
  },
  {
    id: 'studios',
    labelKey: 'nav.groupExplore',
    labelOverride: 'Learning Studios',
    items: [
      {href: '/graphing', labelKey: 'nav.studio', labelOverride: 'Graphing & Calculus Lab', icon: 'network'},
      {href: '/labs', labelKey: 'nav.studio', labelOverride: 'STEM Visual Labs', icon: 'compass'},
      {href: '/video-lectures', labelKey: 'nav.videoLectures', labelOverride: 'Video Lectures', icon: 'video'},
      {href: '/practice', labelKey: 'nav.practice', labelOverride: 'Practice Arena', icon: 'check'},
      {href: '/flashcards', labelKey: 'nav.flashcards', labelOverride: 'Flashcards', icon: 'layers'},
      {href: '/study-timer', labelKey: 'nav.studyTimer', labelOverride: 'Focus & Notes', icon: 'clock'},
      {href: '/studio', labelKey: 'nav.studio', labelOverride: 'Whiteboard Studio', icon: 'square'},
    ],
  },
  {
    id: 'schools',
    labelKey: 'nav.groupConnect',
    labelOverride: 'Multiplayer & Schools',
    items: [
      {href: '/profile', labelKey: 'nav.accountAccess', labelOverride: 'Scholar Profile & Rank', icon: 'user'},
      {href: '/doubt-world', labelKey: 'nav.social', labelOverride: 'Global Doubt World (RP)', icon: 'award'},
      {href: '/study-rooms', labelKey: 'nav.studyRooms', labelOverride: 'Global Study Rooms', icon: 'users'},
      {href: '/live-class', labelKey: 'nav.studyRooms', labelOverride: 'Live Classrooms', icon: 'video'},
      {href: '/community', labelKey: 'nav.social', labelOverride: 'Peer Progress Charts', icon: 'network'},
      {href: '/school-admin', labelKey: 'nav.teacher', labelOverride: 'School & Teacher Admin', icon: 'cap'},
      {href: '/parent', labelKey: 'nav.parent', labelOverride: 'Parent & Family Portal', icon: 'heart'},
    ],
  },
  {
    id: 'manage',
    labelKey: 'nav.groupManage',
    labelOverride: 'System',
    items: [
      {href: '/settings', labelKey: 'nav.controlCenter', labelOverride: 'Themes & Settings', icon: 'sliders'},
      {href: '/account', labelKey: 'nav.accountAccess', labelOverride: 'Account', icon: 'user'},
    ],
  },
];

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
