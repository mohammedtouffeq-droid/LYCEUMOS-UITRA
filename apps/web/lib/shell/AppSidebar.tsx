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
  icon: IconName;
};

export type NavigationGroup = {
  id: string;
  labelKey: MessageKey;
  items: NavigationItem[];
};

export const DEFAULT_NAV_GROUPS: NavigationGroup[] = [
  {
    id: 'learn',
    labelKey: 'nav.groupLearn',
    items: [
      {href: '/', labelKey: 'nav.dashboard', icon: 'home'},
      {href: '/studio', labelKey: 'nav.studio', icon: 'sparkles'},
      {href: '/tutor', labelKey: 'nav.aiTutor', icon: 'sparkles'},
      {href: '/codex', labelKey: 'nav.codex', icon: 'terminal'},
      {href: '/visual-engine', labelKey: 'nav.visualEngine', icon: 'sparkles'},
      {href: '/app-info', labelKey: 'nav.appInfo', icon: 'info'},
      {href: '/video-lectures', labelKey: 'nav.videoLectures', icon: 'video'},
      {href: '/exam-generator', labelKey: 'nav.examGenerator', icon: 'award'},
      {href: '/voice-agent', labelKey: 'nav.voiceAgent', icon: 'mic'},
      {href: '/tiny-wins-garden', labelKey: 'nav.tinyWins', icon: 'heart'},
      {href: '/study-timer', labelKey: 'nav.studyTimer', icon: 'clock'},
      {href: '/learning-os', labelKey: 'nav.learningOS', icon: 'sparkles'},
      {href: '/curriculum', labelKey: 'nav.curriculum', icon: 'book'},
      {href: '/practice', labelKey: 'nav.practice', icon: 'check'},
      {href: '/study-rooms', labelKey: 'nav.studyRooms', icon: 'users'},
      {href: '/whiteboard', labelKey: 'nav.whiteboard', icon: 'compass'},
      {href: '/course-player', labelKey: 'nav.coursePlayer', icon: 'video'},
      {href: '/p2p-study-room', labelKey: 'nav.p2pStudyRoom', icon: 'users'},
      {href: '/flashcards', labelKey: 'nav.flashcards', icon: 'layers'},
      {href: '/crdt-sync', labelKey: 'nav.crdtSync', icon: 'rocket'},
      {href: '/social', labelKey: 'nav.peopleMessages', icon: 'message'},
    ],
  },
  {
    id: 'classroom',
    labelKey: 'nav.groupClassroom',
    items: [
      {href: '/classroom-suite', labelKey: 'nav.classroomSuite', icon: 'sparkles'},
      {href: '/class-chat', labelKey: 'nav.classChat', icon: 'message'},
      {href: '/lesson-planner', labelKey: 'nav.lessonPlanner', icon: 'book'},
      {href: '/ai-slides', labelKey: 'nav.aiSlides', icon: 'layers'},
      {href: '/live-quiz', labelKey: 'nav.liveQuiz', icon: 'award'},
      {href: '/snap-mark', labelKey: 'nav.snapMark', icon: 'eye'},
      {href: '/family-digest', labelKey: 'nav.familyDigest', icon: 'user'},
      {href: '/learning-walls', labelKey: 'nav.learningWalls', icon: 'compass'},
      {href: '/arcade', labelKey: 'nav.arcade', icon: 'rocket'},
      {href: '/quiet-signal', labelKey: 'nav.quietSignal', icon: 'bell'},
      {href: '/tiny-wins-garden', labelKey: 'nav.tinyWins', icon: 'heart'},
      {href: '/project-packs', labelKey: 'nav.projectPacks', icon: 'layers'},
    ],
  },
  {
    id: 'intelligence',
    labelKey: 'nav.groupIntelligence',
    items: [
      {href: '/learning-graph', labelKey: 'nav.learningGraph', icon: 'network'},
      {href: '/learning-core', labelKey: 'nav.memoryEngine', icon: 'brain'},
    ],
  },
  {
    id: 'explore',
    labelKey: 'nav.groupExplore',
    items: [
      {href: '/search', labelKey: 'nav.universalSearch', icon: 'search'},
      {href: '/study-tools', labelKey: 'nav.studyTools', icon: 'layers'},
      {href: '/resources', labelKey: 'nav.resources', icon: 'book'},
    ],
  },
  {
    id: 'manage',
    labelKey: 'nav.groupManage',
    items: [
      {href: '/settings', labelKey: 'nav.controlCenter', icon: 'sliders'},
      {href: '/app-info', labelKey: 'nav.appInfo', icon: 'info'},
      {href: '/account', labelKey: 'nav.accountAccess', icon: 'gear'},
      {href: '/support', labelKey: 'nav.support', icon: 'help'},
      {href: '/patron', labelKey: 'nav.patron', icon: 'sparkles'},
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

  const activeGroup = groups.find(group => group.items.some(item => routeIsActive(path, item.href)));
  // Always expand all groups by default so that every single option is visible on the left side
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    () => new Set(groups.map(group => group.id)),
  );

  const drawerRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Close drawer on navigation on mobile, keeping all categories expanded and visible
  useEffect(() => {
    setSidebarOpen(false);
  }, [path, setSidebarOpen]);

  // Handle focus trapping and keyboard navigation when drawer is open on mobile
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
          <span className="brand-mark">
            <Icon name="sparkles" size={19} />
          </span>
          <div className="brand-copy" id="lyceum-brand">
            <b>{t('app.name')}</b>
            <small>{t('app.tagline')}</small>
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
                  <span>{t(group.labelKey)}</span>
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
                        <Icon name={item.icon} />
                        <span>{t(item.labelKey)}</span>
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
          <Link
            href="/account"
            className={path === '/account' ? 'active' : ''}
            aria-current={path === '/account' ? 'page' : undefined}
            onClick={() => setSidebarOpen(false)}
          >
            <Icon name="gear" size={16} /> {t('nav.accountAccess')}
          </Link>
          <Link
            href="/login"
            className={path === '/login' ? 'active' : ''}
            aria-current={path === '/login' ? 'page' : undefined}
            onClick={() => setSidebarOpen(false)}
            style={{display: 'flex', alignItems: 'center', gap: 6, color: '#38bdf8', fontWeight: 600}}
          >
            <Icon name="user" size={16} /> Sign In / Switch Account
          </Link>
          <LanguageSwitcher className="select sidebar-language" showLanguageName />
          <span>{t('shell.offlineFirst')}</span>
        </div>
      </aside>
    </>
  );
}
