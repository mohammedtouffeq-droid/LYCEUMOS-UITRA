'use client';

import { useEffect, useRef, useState } from 'react';
import {
  useTheme,
  THEMES,
  WALLPAPERS,
  type ThemeId,
  type WallpaperId,
  type WallpaperIntensity,
} from '../lib/theme';

export default function ThemePicker() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'themes' | 'wallpapers'>('wallpapers');
  const { theme, setTheme, wallpaper, setWallpaper, wallpaperIntensity, setWallpaperIntensity } = useTheme();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const currentTheme = THEMES.find(t => t.id === theme) || THEMES[0];
  const currentWp = WALLPAPERS.find(w => w.id === wallpaper) || WALLPAPERS[0];

  return (
    <div className="theme-picker" ref={ref}>
      <button
        type="button"
        className="btn btn-ghost theme-button"
        onClick={() => setOpen(o => !o)}
        title="Theme and wallpaper"
        aria-expanded={open}
        aria-haspopup="dialog"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 7,
          padding: '7px 12px',
          fontSize: 12.5,
          fontWeight: 600,
          borderRadius: 999,
        }}
      >
        <svg className="compact-tool-icon" aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 2-2c0-1-1-1.4-1-2.5S15 15 16 15h2a4 4 0 0 0 4-4c0-4-5-8-10-8Z M7 11h.5 M10 7.8h.5 M15 8h.5 M18 11h.5" />
        </svg>
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            background: currentTheme.previewBg,
            border: '1px solid var(--ly-color-border-strong)',
            display: 'inline-block',
          }}
        />
        <span>{currentTheme.name}</span>
      </button>

      {open && (
        <div
          className="theme-panel"
          role="dialog"
          aria-label="Theme and study wallpaper studio"
          style={{
            background: 'var(--ly-color-surface-overlay)',
            border: '1px solid var(--ly-color-border-default)',
            color: 'var(--ly-color-text-primary)',
            width: 'min(420px, 92vw)',
          }}
        >
          <div className="theme-panel-head" style={{ marginBottom: 10 }}>
            <div>
              <b style={{ fontSize: 14, letterSpacing: '-0.01em' }}>Atmosphere &amp; Themes</b>
              <span style={{ color: 'var(--ly-color-text-muted)', display: 'block', fontSize: 11.5 }}>
                {currentTheme.name} · {currentWp.name}
              </span>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setOpen(false)}
              aria-label="Close"
              style={{ fontSize: 18, padding: '2px 8px' }}
            >
              ×
            </button>
          </div>

          {/* Switcher Tabs */}
          <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
            <button
              type="button"
              className={tab === 'wallpapers' ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ flex: 1, padding: '6px 10px', fontSize: 12 }}
              onClick={() => setTab('wallpapers')}
            >
              Study Wallpapers (8)
            </button>
            <button
              type="button"
              className={tab === 'themes' ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ flex: 1, padding: '6px 10px', fontSize: 12 }}
              onClick={() => setTab('themes')}
            >
              Themes (6)
            </button>
          </div>

          {tab === 'wallpapers' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, maxHeight: 300, overflowY: 'auto' }}>
                {WALLPAPERS.map(wp => {
                  const active = wallpaper === wp.id;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => setWallpaper(wp.id as WallpaperId)}
                      style={{
                        padding: 7,
                        borderRadius: 10,
                        textAlign: 'left',
                        cursor: 'pointer',
                        background: 'var(--ly-color-surface-subtle)',
                        border: active ? '2px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-default)',
                        color: 'var(--ly-color-text-primary)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <div
                        style={{
                          height: 52,
                          borderRadius: 6,
                          background: wp.image ? `${wp.previewBg} url(${wp.image}) center/cover no-repeat` : wp.previewBg,
                          border: '1px solid rgba(128,128,128,0.22)',
                          position: 'relative',
                          overflow: 'hidden',
                        }}
                      >
                        <span
                          style={{
                            position: 'absolute',
                            bottom: 4,
                            left: 5,
                            fontSize: 9,
                            fontWeight: 700,
                            letterSpacing: '0.07em',
                            padding: '1px 5px',
                            borderRadius: 4,
                            background: 'rgba(9,9,11,0.75)',
                            color: '#f4f4f5',
                          }}
                        >
                          {wp.tag}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 600, lineHeight: 1.2 }}>{wp.name}</div>
                    </button>
                  );
                })}
              </div>

              {wallpaper !== 'none' && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid var(--ly-color-border-default)', gap: 8 }}>
                  <span style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)' }}>Focus Intensity</span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {(['subtle', 'balanced', 'immersive'] as WallpaperIntensity[]).map(lvl => (
                      <button
                        key={lvl}
                        type="button"
                        className={wallpaperIntensity === lvl ? 'btn btn-primary' : 'btn btn-ghost'}
                        style={{ padding: '3px 9px', fontSize: 11, textTransform: 'capitalize' }}
                        onClick={() => setWallpaperIntensity(lvl)}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="theme-grid">
              {THEMES.map(t => {
                const active = theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={active ? 'theme-card selected' : 'theme-card'}
                    onClick={() => setTheme(t.id as ThemeId)}
                    aria-pressed={active}
                    style={{
                      border: active ? '2px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-default)',
                      background: 'var(--ly-color-surface-subtle)',
                    }}
                  >
                    <span
                      className="theme-preview"
                      style={{
                        background: t.previewBg,
                        display: 'flex',
                        border: '1px solid rgba(128,128,128,0.22)',
                        height: 50,
                      }}
                    >
                      <span
                        style={{
                          width: '28%',
                          background: t.previewSide,
                          borderRight: '1px solid rgba(128,128,128,0.2)',
                          padding: 5,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 3,
                        }}
                      >
                        <span style={{ height: 3, width: '75%', borderRadius: 2, background: t.previewFg, opacity: 0.65 }} />
                        <span style={{ height: 3, width: '55%', borderRadius: 2, background: t.previewFg, opacity: 0.3 }} />
                      </span>
                      <span style={{ flex: 1, padding: 6, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                        <span style={{ height: 4, width: '52%', borderRadius: 2, background: t.previewFg, opacity: 0.72 }} />
                        <span style={{ height: 12, width: '100%', borderRadius: 4, background: t.previewCard, border: '1px solid rgba(128,128,128,0.22)' }} />
                      </span>
                    </span>
                    <b style={{ fontSize: 12.5 }}>{t.name}</b>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
