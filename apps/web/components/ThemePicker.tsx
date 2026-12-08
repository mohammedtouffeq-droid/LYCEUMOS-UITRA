'use client';

import {useEffect, useRef, useState} from 'react';
import {useTheme, THEMES, type ThemeId} from '../lib/theme';

export default function ThemePicker() {
  const [open, setOpen] = useState(false);
  const {theme, setTheme} = useTheme();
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

  function choose(id: ThemeId) {
    setTheme(id);
    setOpen(false);
  }

  const current = THEMES.find(t => t.id === theme) || THEMES[0];

  return (
    <div className="theme-picker" ref={ref}>
      <button
        type="button"
        className="btn btn-ghost theme-button"
        onClick={() => setOpen(o => !o)}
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
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            background: current.previewBg,
            border: '1px solid var(--ly-color-border-strong)',
            display: 'inline-block',
          }}
        />
        <span>{current.name}</span>
      </button>

      {open && (
        <div
          className="theme-panel"
          role="dialog"
          aria-label="Workspace theme switcher"
          style={{
            background: 'var(--ly-color-surface-overlay)',
            border: '1px solid var(--ly-color-border-default)',
            color: 'var(--ly-color-text-primary)',
          }}
        >
          <div className="theme-panel-head">
            <div>
              <b style={{fontSize: 14, letterSpacing: '-0.01em'}}>Workspace Theme</b>
              <span style={{color: 'var(--ly-color-text-muted)'}}>
                Six monochrome architectural themes. Saved automatically.
              </span>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setOpen(false)}
              aria-label="Close"
              style={{fontSize: 18, padding: '2px 8px'}}
            >
              ×
            </button>
          </div>

          <div className="theme-grid">
            {THEMES.map(t => {
              const active = theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  className={active ? 'theme-card selected' : 'theme-card'}
                  onClick={() => choose(t.id)}
                  aria-pressed={active}
                  style={{
                    border: active
                      ? '2px solid var(--ly-color-text-primary)'
                      : '1px solid var(--ly-color-border-default)',
                    background: 'var(--ly-color-surface-subtle)',
                  }}
                >
                  <span
                    className="theme-preview"
                    style={{
                      background: t.previewBg,
                      display: 'flex',
                      border: '1px solid rgba(128,128,128,0.22)',
                      height: 54,
                    }}
                  >
                    <span
                      style={{
                        width: '28%',
                        background: t.previewSide,
                        borderRight: '1px solid rgba(128,128,128,0.2)',
                        padding: 6,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                      }}
                    >
                      <span style={{height: 3, width: '75%', borderRadius: 2, background: t.previewFg, opacity: 0.65}} />
                      <span style={{height: 3, width: '55%', borderRadius: 2, background: t.previewFg, opacity: 0.3}} />
                      <span style={{height: 3, width: '65%', borderRadius: 2, background: t.previewFg, opacity: 0.3}} />
                    </span>
                    <span
                      style={{
                        flex: 1,
                        padding: 7,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                      }}
                    >
                      <span style={{height: 4, width: '52%', borderRadius: 2, background: t.previewFg, opacity: 0.72}} />
                      <span
                        style={{
                          height: 14,
                          width: '100%',
                          borderRadius: 5,
                          background: t.previewCard,
                          border: '1px solid rgba(128,128,128,0.22)',
                        }}
                      />
                    </span>
                  </span>
                  <strong style={{fontSize: 12.5, color: 'var(--ly-color-text-primary)'}}>{t.name}</strong>
                  <small style={{color: 'var(--ly-color-text-muted)'}}>{t.desc}</small>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
