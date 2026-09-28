'use client';

import {usePathname} from 'next/navigation';
import {type ReactNode, useEffect, useRef, useState} from 'react';
import {useI18n, type MessageKey} from '../i18n';
import {api} from '../lib/api';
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

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) {
    const msg = error.message;
    if (
      msg.includes('Login required') ||
      msg.includes('Session expired') ||
      msg.includes('401') ||
      msg.includes('You cannot start another session') ||
      msg.includes('Daily session limit') ||
      msg.includes('cooldown')
    ) {
      return '';
    }
    return msg;
  }
  return fallback;
}

function ShellContent({children}: {children: ReactNode}) {
  const path = usePathname();
  const {t, formatNumber} = useI18n();
  const translateRef = useRef(t);
  const {readingMode, layoutMode} = useShell();
  const [usage, setUsage] = useState<Usage | null>(null);
  const [usageMsg, setUsageMsg] = useState('');

  useEffect(() => {
    translateRef.current = t;
  }, [t]);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    let stopped = false;

    async function start() {
      try {
        const response = await api<Usage>('/api/usage/start', {method: 'POST'});
        if (stopped) return;
        setUsage(response);
        if (response.session_id) {
          timer = setInterval(async () => {
            try {
              const heartbeat = await api<Usage>(`/api/usage/heartbeat/${response.session_id}`, {method: 'POST'});
              if (!stopped) {
                setUsage(heartbeat);
                if (heartbeat.message && !heartbeat.message.includes('cannot start')) {
                  setUsageMsg(heartbeat.message);
                }
              }
            } catch (error: unknown) {
              if (!stopped) {
                const msg = getErrorMessage(error, '');
                if (msg) setUsageMsg(msg);
              }
            }
          }, 30000);
        }
      } catch (error: unknown) {
        if (!stopped) {
          const msg = getErrorMessage(error, '');
          if (msg) setUsageMsg(msg);
        }
      }
    }

    start();
    return () => {
      stopped = true;
      if (timer) clearInterval(timer);
    };
  }, []);

  const activeItem = NAV_ITEMS.find(item => routeIsActive(path, item.href));
  const title = path === '/account' ? t('nav.accountAccess') : activeItem ? t(activeItem.labelKey) : t('app.name');
  const usageState = usage?.premium ? t('shell.premium') : usage?.limited ? t('shell.timedAccess') : t('shell.ready');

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
              statusText={usageState}
              hideSidebarToggle={isMinimal}
            />
          )
        }
        noticeMessage={usageMsg}
        usageBanner={
          usage?.limited ? (
            <div className="usage-banner">
              <span>{t('shell.dailyAccess')}</span>
              <b>
                {t('shell.minutesUsed', {
                  used: formatNumber(Math.floor((usage.used_seconds || 0) / 60)),
                  total: formatNumber(180),
                })}
              </b>
              <span>
                {t('shell.sessionsUsed', {
                  used: formatNumber(usage.session_count || 0),
                  total: formatNumber(4),
                })}
              </span>
            </div>
          ) : undefined
        }
      >
        <div className="page-content">{children}</div>
      </MainContent>

      {!isMinimal && !isImmersive && <MobileBottomNav />}
      <OverlayLayer />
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
