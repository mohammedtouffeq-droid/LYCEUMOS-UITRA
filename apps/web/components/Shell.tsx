'use client';

import {usePathname, useRouter} from 'next/navigation';
import {type ReactNode, useEffect, useRef, useState} from 'react';
import {useI18n} from '../i18n';
import {useTheme, THEMES, WALLPAPERS, type ThemeId, type WallpaperId} from '../lib/theme';
import {exportFullWorkspaceBackup} from '../lib/workspaceBackup';
import {computeCurrentStreak, getDueFlashcardCount, loadMasteryState} from '../lib/masteryStore';
import SpaceBackground from './SpaceBackground';
import GlobalRightMessengerDock from './multiplayer/GlobalRightMessengerDock';
import {SkipToContent} from '../lib/accessibility';
import {
  ShellProvider,
  useShell,
  AppSidebar,
  AppHeader,
  MainContent,
  MobileBottomNav,
  OverlayLayer,
  DEFAULT_NAV_GROUPS,
  routeIsActive,
  type NavigationItem,
  type NavigationGroup,
} from '../lib/shell';

export type Usage = {
  premium?: boolean;
  limited?: boolean;
  used_seconds?: number;
  session_count?: number;
  session_id?: string;
  message?: string;
};

export const NAV_GROUPS = DEFAULT_NAV_GROUPS;
export const NAV_ITEMS: NavigationItem[] = [
  ...NAV_GROUPS.flatMap(group => group.items),
  {href:'/settings',labelKey:'nav.controlCenter',labelOverride:'Settings',icon:'sliders'},
];
export type {NavigationItem, NavigationGroup};

interface CommandEntry {
  id: string;
  label: string;
  group: 'Studio' | 'Action' | 'Theme' | 'Wallpaper';
  hint: string;
  action: () => void;
}

function ShellContent({children}: {children: ReactNode}) {
  const path = usePathname();
  const router = useRouter();
  const {t} = useI18n();
  const {setTheme, setWallpaper} = useTheme();
  const {navigation, readingMode, toggleReadingMode, layoutMode, setLayoutMode} = useShell();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [streakDays, setStreakDays] = useState(0);
  const [dueCount, setDueCount] = useState(0);
  const cmdInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen(prev => !prev);
      } else if (e.key === 'Escape' && cmdOpen) {
        setCmdOpen(false);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cmdOpen]);

  useEffect(() => {
    if (cmdOpen) {
      setCmdQuery('');
      setSelectedIdx(0);
      try {
        const st = loadMasteryState();
        setStreakDays(computeCurrentStreak(st.heatmap));
        setDueCount(getDueFlashcardCount());
      } catch {}
      setTimeout(() => cmdInputRef.current?.focus(), 30);
    }
  }, [cmdOpen]);

  const activeItem = NAV_ITEMS.find(item => routeIsActive(path, item.href));
  const title =
    path === '/account'
      ? 'Account'
      : activeItem?.labelOverride || (activeItem ? t(activeItem.labelKey) : 'Lyceum');

  const commands: CommandEntry[] = [
    ...NAV_ITEMS.map(item => ({
      id: `nav-${item.href}`,
      label: item.labelOverride || t(item.labelKey),
      group: 'Studio' as const,
      hint: item.href,
      action: () => {
        setCmdOpen(false);
        router.push(item.href);
      },
    })),
    {
      id: 'nav-graphing',
      label: 'Graphing & Calculus Lab',
      group: 'Studio',
      hint: 'Plot a function or explore derivatives',
      action: () => {
        setCmdOpen(false);
        router.push('/graphing');
      },
    },
    {
      id: 'act-zen',
      label: layoutMode === 'minimal' ? 'Exit Zen Fullscreen Mode (Show Sidebar)' : 'Activate Zen Fullscreen Mode (Hide Sidebar)',
      group: 'Action',
      hint: 'Distraction-free monochrome workspace on current studio',
      action: () => {
        setLayoutMode(prev => (prev === 'minimal' ? 'default' : 'minimal'));
        setCmdOpen(false);
      },
    },
    {
      id: 'act-reading',
      label: readingMode ? 'Disable Reading Focus Spacing' : 'Enable Reading Focus Spacing',
      group: 'Action',
      hint: 'Generous line height for long textbook chapters',
      action: () => {
        toggleReadingMode();
        setCmdOpen(false);
      },
    },
    {
      id: 'act-backup',
      label: 'Export Full Lyceum Workspace Backup (.json)',
      group: 'Action',
      hint: 'Download all mastery, flashcards, courses & notes ($0 local ownership)',
      action: () => {
        exportFullWorkspaceBackup();
        setCmdOpen(false);
      },
    },
    {
      id: 'act-print',
      label: 'Print / Save Current Studio Report as PDF',
      group: 'Action',
      hint: 'Clean editorial print output',
      action: () => {
        setCmdOpen(false);
        setTimeout(() => window.print(), 120);
      },
    },
    ...THEMES.map(th => ({
      id: `theme-${th.id}`,
      label: `Theme: ${th.name}`,
      group: 'Theme' as const,
      hint: th.desc,
      action: () => {
        setTheme(th.id as ThemeId);
        setCmdOpen(false);
      },
    })),
    ...WALLPAPERS.map(wp => ({
      id: `wp-${wp.id}`,
      label: `Wallpaper: ${wp.name}`,
      group: 'Wallpaper' as const,
      hint: wp.desc,
      action: () => {
        setWallpaper(wp.id as WallpaperId);
        setCmdOpen(false);
      },
    })),
  ];

  const q = cmdQuery.trim().toLowerCase();
  const filteredCommands = q
    ? commands.filter(c => c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q) || c.group.toLowerCase().includes(q))
    : commands;

  useEffect(() => {
    setSelectedIdx(0);
  }, [cmdQuery]);

  const shellClasses = [
    'app-shell',
    readingMode ? 'reading-mode' : '',
    layoutMode === 'minimal' ? 'minimal-mode' : '',
    layoutMode === 'immersive' ? 'immersive-mode' : '',
    layoutMode === 'focused' ? 'focused-mode' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const isMinimal = layoutMode === 'minimal';
  const isImmersive = layoutMode === 'immersive';

  return (
    <div className={shellClasses} data-navigation={navigation}>
      <SkipToContent />
      <SpaceBackground />

      {!isMinimal && <AppSidebar groups={NAV_GROUPS} />}

      <MainContent
        pageOwnsLandmark={path === '/'}
        headerSlot={
          !isImmersive && (
            <AppHeader
              title={title}
              hideSidebarToggle={isMinimal}
              onOpenCommandPalette={() => setCmdOpen(true)}
            />
          )
        }
        noticeMessage=""
        usageBanner={undefined}
      >
        <div className="page-content" data-studio={path}>{children}</div>
      </MainContent>

      {!isMinimal && !isImmersive && <MobileBottomNav />}
      <GlobalRightMessengerDock />
      <OverlayLayer />

      {cmdOpen && (
        <div
          className="ly-cmd-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Lyceum Command Palette"
          onClick={e => {
            if (e.target === e.currentTarget) setCmdOpen(false);
          }}
        >
          <div className="ly-cmd-modal">
            <div className="ly-cmd-head">
              <input
                ref={cmdInputRef}
                data-testid="pro-command-input"
                type="text"
                value={cmdQuery}
                onChange={e => setCmdQuery(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setSelectedIdx(i => (i + 1) % Math.max(1, filteredCommands.length));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setSelectedIdx(i => (i - 1 + Math.max(1, filteredCommands.length)) % Math.max(1, filteredCommands.length));
                  } else if (e.key === 'Enter' && filteredCommands[selectedIdx]) {
                    filteredCommands[selectedIdx].action();
                  }
                }}
                placeholder="Jump to Open Faculty, Blurting, Oral Exam, Graphing, Scanner, CoderX, or run action..."
                className="ly-cmd-input"
              />
              <button
                type="button"
                className="btn btn-ghost"
                style={{padding: '4px 10px', fontSize: 11}}
                onClick={() => setCmdOpen(false)}
              >
                ESC
              </button>
            </div>
            <div className="ly-cmd-list">
              {filteredCommands.map((cmd, idx) => (
                <button
                  key={cmd.id}
                  type="button"
                  className="ly-cmd-item"
                  style={
                    idx === selectedIdx
                      ? {background: 'var(--ly-color-surface-active)', borderColor: 'var(--ly-color-text-primary)'}
                      : undefined
                  }
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={cmd.action}
                >
                  <div>
                    <div className="ly-cmd-title">{cmd.label}</div>
                    <div className="ly-cmd-hint">{cmd.hint}</div>
                  </div>
                  <span className="ly-cmd-tag">{cmd.group}</span>
                </button>
              ))}
              {filteredCommands.length === 0 && (
                <div style={{padding: 20, textAlign: 'center', fontSize: 13, color: 'var(--ly-color-text-muted)'}}>
                  No matching studio, action, or theme.
                </div>
              )}
            </div>
            <div
              style={{
                padding: '8px 14px',
                borderTop: '1px solid var(--ly-color-border-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 11,
                fontFamily: 'var(--ly-font-family-mono)',
                color: 'var(--ly-color-text-muted)',
              }}
            >
              <span>UP/DOWN Navigate · ENTER Launch · ESC Close</span>
              <span>STREAK {streakDays}d · {dueCount} CARDS DUE</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Shell({children}: {children: ReactNode}) {
  // The school route has its own session. Keep guest identity, chat and navigation separate.
  const path = usePathname();
  if (path === '/school') return <main id="main-content">{children}</main>;
  return (
    <ShellProvider>
      <ShellContent>{children}</ShellContent>
    </ShellProvider>
  );
}
