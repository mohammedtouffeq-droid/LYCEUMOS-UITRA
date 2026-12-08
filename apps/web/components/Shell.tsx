'use client';

import {usePathname, useRouter} from 'next/navigation';
import {type ReactNode, useEffect, useRef, useState} from 'react';
import {useI18n} from '../i18n';
import {useTheme, THEMES, WALLPAPERS, type ThemeId, type WallpaperId} from '../lib/theme';
import SpaceBackground from './SpaceBackground';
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
export const NAV_ITEMS = NAV_GROUPS.flatMap(group => group.items);
export type {NavigationItem, NavigationGroup};

interface CommandEntry {
  id: string;
  label: string;
  group: 'Studio' | 'Theme' | 'Wallpaper';
  hint: string;
  action: () => void;
}

function ShellContent({children}: {children: ReactNode}) {
  const path = usePathname();
  const router = useRouter();
  const {t} = useI18n();
  const {setTheme, setWallpaper} = useTheme();
  const {readingMode, layoutMode} = useShell();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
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
    ? commands.filter(c => c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q))
    : commands;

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
    <div className={shellClasses}>
      <SkipToContent />
      <SpaceBackground />

      {!isMinimal && <AppSidebar groups={NAV_GROUPS} />}

      <MainContent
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
        <div className="page-content">{children}</div>
      </MainContent>

      {!isMinimal && !isImmersive && <MobileBottomNav />}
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
                type="text"
                value={cmdQuery}
                onChange={e => setCmdQuery(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && filteredCommands[0]) {
                    filteredCommands[0].action();
                  }
                }}
                placeholder="Jump to CoderX, AI Tutor, Lectures, Practice, or switch theme..."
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
              {filteredCommands.map(cmd => (
                <button
                  key={cmd.id}
                  type="button"
                  className="ly-cmd-item"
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
                  No matching studio or theme.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Shell({children}: {children: ReactNode}) {
  return (
    <ShellProvider>
      <ShellContent>{children}</ShellContent>
    </ShellProvider>
  );
}
