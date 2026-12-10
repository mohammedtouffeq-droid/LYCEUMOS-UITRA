'use client';

import Link from 'next/link';
import {type ReactNode, useRef, useState, useEffect} from 'react';
import {useI18n} from '../../i18n';
import ThemePicker from '../../components/ThemePicker';
import FocusSoundscapes from '../../components/FocusSoundscapes';
import Icon from '../../components/Icons';
import {useShell} from './useShell';
import {computeCurrentStreak, getDueFlashcardCount, loadMasteryState} from '../masteryStore';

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
  const {sidebarOpen, setSidebarOpen, readingMode, toggleReadingMode, isMinimal, setLayoutMode} = useShell();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const [currentUsername, setCurrentUsername] = useState<string | null>(null);
  const [liveStreak, setLiveStreak] = useState<number>(0);
  const [liveDue, setLiveDue] = useState<number>(0);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('lyceum_username');
      if (stored) setCurrentUsername(stored);
      const m = loadMasteryState();
      setLiveStreak(computeCurrentStreak(m.heatmap));
      setLiveDue(getDueFlashcardCount());
    } catch {}
  }, []);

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
        <div>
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
          title="Quick Command Palette (Ctrl+K)"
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

        <Link
          href="/flashcards"
          className="btn btn-ghost desktop-only"
          title="Live Study Streak & SM-2 Due Cards"
          style={{
            padding: '7px 11px',
            borderRadius: 999,
            fontSize: 11.5,
            fontWeight: 700,
            fontFamily: 'var(--ly-font-family-mono)',
            textDecoration: 'none',
          }}
        >
          {liveStreak}D · {liveDue} DUE
        </Link>

        <FocusSoundscapes />
        <ThemePicker />

        <button
          className={isMinimal ? 'btn btn-primary desktop-only' : 'btn btn-ghost desktop-only'}
          type="button"
          onClick={() => setLayoutMode(prev => (prev === 'minimal' ? 'default' : 'minimal'))}
          title="Toggle Zen Fullscreen Mode (Hide Sidebar)"
          style={{
            padding: '7px 12px',
            borderRadius: 999,
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          {isMinimal ? 'Exit Zen' : 'Zen'}
        </button>

        {!isMinimal && (
          <button
            className="btn btn-ghost desktop-only"
            type="button"
            onClick={toggleReadingMode}
            aria-pressed={readingMode}
            style={{
              padding: '7px 12px',
              borderRadius: 999,
              fontSize: 12.5,
              fontWeight: 600,
            }}
          >
            {readingMode ? 'Focus On' : 'Focus'}
          </button>
        )}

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
