'use client';

import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {type ReactNode, useRef} from 'react';
import {useI18n} from '../../i18n';
import {useSession} from '../../features/accounts/Session';
import ThemePicker from '../../components/ThemePicker';
import FocusSoundscapes from '../../components/FocusSoundscapes';
import Icon from '../../components/Icons';
import {useShell} from './useShell';


export interface AppHeaderProps {
  title?: string;
  eyebrow?: string;
  statusText?: string;
  actions?: ReactNode;
  children?: ReactNode;
  hideSidebarToggle?: boolean;
  onOpenCommandPalette?: () => void;
}

export function AppHeader({
  title,
  eyebrow,
  actions,
  children,
  hideSidebarToggle = false,
  onOpenCommandPalette,
}: AppHeaderProps) {
  const {t} = useI18n();
  const path = usePathname();
  const {navigation, chooseNavigation, sidebarOpen, setSidebarOpen, isMinimal, setLayoutMode} = useShell();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const {user,rooms}=useSession();
  const currentUsername=user?.username||rooms?.username;

  const displayEyebrow = eyebrow ?? 'LYCEUM LEARNING OS';
  const displayTitle = title ?? 'Lyceum';

  return (
    <header className="topbar" role="banner">
      <div className="top-title">
        {!hideSidebarToggle && !isMinimal && (
          <button
            ref={menuButtonRef}
            className="menu-btn"
            type="button"
            onClick={() => setSidebarOpen(open => !open)}
            aria-label={sidebarOpen ? t('accessibility.closeNavigation') : t('accessibility.openNavigation')}
            aria-expanded={sidebarOpen}
            aria-controls="primary-navigation"
          >
            <Icon name="menu" size={20} />
          </button>
        )}
        {!hideSidebarToggle && !isMinimal && (
          <button className="nav-size" type="button" aria-controls="primary-navigation"
            aria-label={navigation==='wide'?'Collapse sidebar':'Expand sidebar'}
            title={navigation==='wide'?'Collapse sidebar':'Expand sidebar'}
            onClick={()=>chooseNavigation(navigation==='wide'?'rail':'wide')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>
              <path d={navigation==='wide'?'M16 9l-3 3 3 3':'M13 9l3 3-3 3'}/>
            </svg>
          </button>
        )}
        <div className="workspace-heading">
          {displayEyebrow && <span className="eyebrow">{displayEyebrow}</span>}
          <h1>{displayTitle}</h1>
        </div>
      </div>

      <div className="top-actions">
        {actions}
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => onOpenCommandPalette?.()}
          title="Quick Command Palette (Ctrl+K)" aria-label="Quick Jump · Search tools"
          style={{
            padding: '7px 12px',
            borderRadius: 999,
            fontSize: 12.5,
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Icon name="search" size={14} />
          <span className="desktop-only">Quick Jump</span>
          <kbd
            className="desktop-only"
            style={{
              fontSize: 10.5,
              padding: '1px 6px',
              borderRadius: 5,
              border: '1px solid var(--ly-color-border-default)',
              opacity: 0.72,
              fontFamily: 'var(--ly-font-family-mono)',
            }}
          >
            Ctrl K
          </kbd>
        </button>

        <FocusSoundscapes />
        <ThemePicker />

        {!isMinimal && !hideSidebarToggle && (
          <button className="nav-size" type="button" aria-pressed={navigation==='hidden'}
            onClick={()=>chooseNavigation(navigation==='hidden'?'wide':'hidden')}
            title={navigation==='hidden'?'Restore sidebar':'Hide sidebar'}>
            {navigation==='hidden'?'Show sidebar':'Focus'}
          </button>
        )}
        {isMinimal && path !== '/login' &&
          <button type="button" className="btn btn-ghost" onClick={()=>setLayoutMode('default')}>Exit Zen</button>}
        {currentUsername ? (
          <Link
            href="/account"
            className="btn btn-ghost"
            style={{
              padding: '7px 13px',
              borderRadius: 999,
              fontSize: 12.5,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              textDecoration: 'none',
            }}
          >
            <Icon name="user" size={14} />
            <span>@{currentUsername}</span>
          </Link>
        ) : (
          <Link
            href="/login"
            className="btn btn-primary"
            style={{
              padding: '7px 15px',
              borderRadius: 999,
              fontSize: 12.5,
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            Sign In
          </Link>
        )}
      </div>
      {children}
    </header>
  );
}
