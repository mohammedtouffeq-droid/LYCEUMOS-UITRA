'use client';

import Link from 'next/link';
import {type ReactNode, useRef, useState, useEffect} from 'react';
import {useI18n} from '../../i18n';
import ThemePicker from '../../components/ThemePicker';
import LanguageSwitcher from '../../components/LanguageSwitcher';
import Icon from '../../components/Icons';
import {useShell} from './useShell';

export interface AppHeaderProps {
  title?: string;
  eyebrow?: string;
  statusText?: string;
  actions?: ReactNode;
  children?: ReactNode;
  hideSidebarToggle?: boolean;
}

export function AppHeader({
  title,
  eyebrow,
  statusText,
  actions,
  children,
  hideSidebarToggle = false,
}: AppHeaderProps) {
  const {t} = useI18n();
  const {sidebarOpen, setSidebarOpen, readingMode, toggleReadingMode, isMinimal} = useShell();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const [currentUsername, setCurrentUsername] = useState<string | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('lyceum_username');
      if (stored) setCurrentUsername(stored);
    } catch {}
  }, []);

  const displayEyebrow = eyebrow ?? t('app.slogan');
  const displayTitle = title ?? t('app.name');
  const displayStatus = statusText ?? t('shell.ready');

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
            <Icon name="menu" size={22} />
          </button>
        )}
        <div>
          {displayEyebrow && <span className="eyebrow">{displayEyebrow}</span>}
          <h1>{displayTitle}</h1>
        </div>
      </div>

      <div className="top-actions">
        {actions}
        <Link
          href="/search"
          className="btn btn-ghost"
          aria-label={t('nav.search')}
          title={t('nav.search')}
          style={{padding: '8px 11px', display: 'inline-flex', alignItems: 'center', gap: 6}}
        >
          <Icon name="search" size={17} />
          <span className="desktop-only" style={{fontSize: 13}}>{t('nav.search')}</span>
        </Link>
        <Link
          href="/social"
          className="btn btn-ghost"
          aria-label={t('nav.peopleMessages')}
          title={t('nav.peopleMessages')}
          style={{padding: '8px 11px', display: 'inline-flex', alignItems: 'center', gap: 6}}
        >
          <Icon name="message" size={17} />
          <span className="desktop-only" style={{fontSize: 13}}>Messages</span>
        </Link>
        {currentUsername ? (
          <Link
            href="/account"
            className="btn btn-ghost"
            style={{
              padding: '6px 12px',
              borderRadius: 999,
              background: 'rgba(59, 130, 246, 0.15)',
              border: '1px solid rgba(59, 130, 246, 0.4)',
              color: '#93c5fd',
              fontSize: 12,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              textDecoration: 'none',
            }}
            title={`Logged in as @${currentUsername} - Click to manage Profile`}
          >
            <span>🎓</span>
            <span>@{currentUsername}</span>
          </Link>
        ) : (
          <Link
            href="/login"
            className="btn btn-brand"
            style={{
              padding: '6px 13px',
              borderRadius: 999,
              background: 'linear-gradient(135deg, #6366f1, #3b82f6)',
              color: '#ffffff',
              fontSize: 12,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              textDecoration: 'none',
              boxShadow: '0 2px 8px rgba(99, 102, 241, 0.35)',
            }}
            title="Log in or choose your Learner Username"
          >
            <span>⚡</span>
            <span>Log In</span>
          </Link>
        )}
        <Link
          href="/app-info"
          className="btn btn-ghost"
          style={{
            padding: '6px 12px',
            borderRadius: 999,
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.4)',
            color: '#34d399',
            fontSize: 12,
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            textDecoration: 'none',
          }}
          title="App Info & Developer Showcase (Md Ahmed)"
        >
          <span>ℹ️</span>
          <span>App Info</span>
        </Link>
        <Link
          href="/patron"
          className="btn btn-ghost desktop-only"
          style={{
            padding: '6px 12px',
            borderRadius: 999,
            background: 'rgba(99,102,241,0.12)',
            border: '1px solid rgba(99,102,241,0.28)',
            color: '#a5b4fc',
            fontSize: 12,
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            textDecoration: 'none',
          }}
          title="100% Free Learning · Sustained by Patrons"
        >
          <span>✦</span>
          <span>100% Free / Patron</span>
        </Link>
        <ThemePicker />
        <LanguageSwitcher />
        {!isMinimal && (
          <button
            className="btn btn-ghost desktop-only"
            type="button"
            aria-pressed={readingMode}
            onClick={toggleReadingMode}
          >
            {t('shell.readingMode')}
          </button>
        )}
        {displayStatus && (
          <div className="status-pill">
            <i aria-hidden="true" /> {displayStatus}
          </div>
        )}
        {children}
      </div>
    </header>
  );
}
