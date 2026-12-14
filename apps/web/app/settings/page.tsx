'use client';

import React, {useEffect, useState} from 'react';
import {
  useTheme,
  THEMES,
  WALLPAPERS,
  type ThemeId,
  type WallpaperId,
  type WallpaperIntensity,
} from '../../lib/theme';
import {useShell} from '../../lib/shell';
import {exportFullWorkspaceBackup, importFullWorkspaceBackup} from '../../lib/workspaceBackup';
import {WP_DIM_KEY, WP_DIM_EVENT} from '../../components/SpaceBackground';

export default function SettingsPage() {
  const {theme, setTheme, wallpaper, setWallpaper, wallpaperIntensity, setWallpaperIntensity} = useTheme();
  const {readingMode, toggleReadingMode} = useShell();
  const [displayName, setDisplayName] = useState<string>('');
  const [geminiKey, setGeminiKey] = useState<string>('');
  const [groqKey, setGroqKey] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<string>('');
  const [backupNotice, setBackupNotice] = useState<string>('');
  const [wpDim, setWpDim] = useState<number>(-1);

  function applyDim(v: number) {
    setWpDim(v);
    try {
      localStorage.setItem(WP_DIM_KEY, String(v));
      window.dispatchEvent(new Event(WP_DIM_EVENT));
    } catch {}
  }

  function resetDim() {
    setWpDim(-1);
    try {
      localStorage.removeItem(WP_DIM_KEY);
      window.dispatchEvent(new Event(WP_DIM_EVENT));
    } catch {}
  }

  useEffect(() => {
    try {
      setDisplayName(localStorage.getItem('lyceum_display_name') || localStorage.getItem('lyceum_username') || '');
      setGeminiKey(localStorage.getItem('lyceum_gemini_api_key') || '');
      setGroqKey(localStorage.getItem('lyceum_groq_api_key') || '');
    } catch {}
  }, []);

  function savePreferences(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (displayName.trim()) localStorage.setItem('lyceum_display_name', displayName.trim());
      else localStorage.removeItem('lyceum_display_name');

      if (geminiKey.trim()) localStorage.setItem('lyceum_gemini_api_key', geminiKey.trim());
      else localStorage.removeItem('lyceum_gemini_api_key');

      if (groqKey.trim()) localStorage.setItem('lyceum_groq_api_key', groqKey.trim());
      else localStorage.removeItem('lyceum_groq_api_key');

      setSavedNotice('Settings saved locally on this device.');
      setTimeout(() => setSavedNotice(''), 3000);
    } catch {}
  }

  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 920, margin: '0 auto'}}>
      {/* 6 Monochrome Themes */}
      <section className="card" style={{padding: 22, display: 'flex', flexDirection: 'column', gap: 14}}>
        <div>
          <div style={{fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)'}}>
            APPEARANCE · 6 ARCHITECTURAL THEMES
          </div>
          <p style={{margin: '6px 0 0', fontSize: 13.5, color: 'var(--ly-color-text-secondary)'}}>
            Switch instantly between Obsidian Black, Alabaster White, Midnight Slate, Graphite Carbon, Deep Forest, and Warm Charcoal.
          </p>
        </div>

        <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 12}}>
          {THEMES.map(t => {
            const active = theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id as ThemeId)}
                style={{
                  padding: 12,
                  borderRadius: 12,
                  textAlign: 'left',
                  cursor: 'pointer',
                  background: active ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-inset)',
                  border: active ? '2px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-default)',
                  color: 'var(--ly-color-text-primary)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{height: 54, borderRadius: 8, background: t.previewBg, border: '1px solid rgba(128,128,128,0.25)', display: 'flex', overflow: 'hidden'}}>
                  <div style={{width: '28%', background: t.previewSide, borderRight: '1px solid rgba(128,128,128,0.2)', padding: 6, display: 'flex', flexDirection: 'column', gap: 4}}>
                    <span style={{height: 3, width: '75%', background: t.previewFg, opacity: 0.65, borderRadius: 2}} />
                    <span style={{height: 3, width: '55%', background: t.previewFg, opacity: 0.3, borderRadius: 2}} />
                  </div>
                  <div style={{flex: 1, padding: 8, display: 'flex', flexDirection: 'column', justifyContent: 'space-between'}}>
                    <span style={{height: 4, width: '48%', background: t.previewFg, opacity: 0.7, borderRadius: 2}} />
                    <span style={{height: 14, width: '100%', background: t.previewCard, border: '1px solid rgba(128,128,128,0.22)', borderRadius: 4}} />
                  </div>
                </div>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                  <strong style={{fontSize: 13.5}}>{t.name}</strong>
                  <span className="badge">{active ? 'ACTIVE' : 'SELECT'}</span>
                </div>
                <div style={{fontSize: 12, color: 'var(--ly-color-text-muted)'}}>{t.desc}</div>
              </button>
            );
          })}
        </div>

        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, borderTop: '1px solid var(--ly-color-border-subtle)'}}>
          <div>
            <div style={{fontSize: 13.5, fontWeight: 600}}>Reading Focus Mode</div>
            <div style={{fontSize: 12, color: 'var(--ly-color-text-muted)'}}>Increases line spacing for long study sessions.</div>
          </div>
          <button type="button" className={readingMode ? 'btn btn-primary' : 'btn btn-ghost'} style={{padding: '7px 14px', fontSize: 12}} onClick={toggleReadingMode}>
            {readingMode ? 'Enabled' : 'Disabled'}
          </button>
        </div>
      </section>

      {/* Study-Boosting Ambient Wallpapers (8 Calm Atmospheres, Zero Cars) */}
      <section className="card" style={{padding: 22, display: 'flex', flexDirection: 'column', gap: 14}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10}}>
          <div>
            <div style={{fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)'}}>
              STUDY FOCUS WALLPAPERS · 8 CALM ATMOSPHERES
            </div>
            <p style={{margin: '6px 0 0', fontSize: 13.5, color: 'var(--ly-color-text-secondary)'}}>
              Research-inspired low-distraction environments designed to boost deep focus — from your original Celestial Starfield to quiet libraries, rain windows, and alpine mist.
            </p>
          </div>
          {wallpaper !== 'none' && (
            <div style={{display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap'}}>
              <label style={{display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5}}>
                <span>Dim</span>
                <input
                  type="range"
                  min={0}
                  max={0.8}
                  step={0.02}
                  aria-label="Wallpaper dim strength"
                  value={wpDim < 0 ? 0.3 : wpDim}
                  onChange={e => applyDim(Number(e.target.value))}
                  style={{width: 110}}
                />
                <button type="button" className="btn btn-ghost" style={{padding: '3px 8px', fontSize: 10.5}} onClick={resetDim}>
                  Auto
                </button>
              </label>
              {(['subtle', 'balanced', 'immersive'] as WallpaperIntensity[]).map(lvl => (
                <button
                  key={lvl}
                  type="button"
                  className={wallpaperIntensity === lvl ? 'btn btn-primary' : 'btn btn-ghost'}
                  style={{padding: '5px 11px', fontSize: 11.5, textTransform: 'capitalize'}}
                  onClick={() => setWallpaperIntensity(lvl)}
                >
                  {lvl}
                </button>
              ))}
            </div>
          )}
        </div>

        <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 12}}>
          {WALLPAPERS.map(wp => {
            const active = wallpaper === wp.id;
            return (
              <button
                key={wp.id}
                type="button"
                onClick={() => setWallpaper(wp.id as WallpaperId)}
                style={{
                  padding: 10,
                  borderRadius: 12,
                  textAlign: 'left',
                  cursor: 'pointer',
                  background: active ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-inset)',
                  border: active ? '2px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-default)',
                  color: 'var(--ly-color-text-primary)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div
                  style={{
                    height: 82,
                    borderRadius: 8,
                    background: wp.image ? `${wp.previewBg} url(${wp.image}) center/cover no-repeat` : wp.previewBg,
                    border: '1px solid rgba(128,128,128,0.22)',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      top: 6,
                      left: 6,
                      fontSize: 9.5,
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      padding: '2px 6px',
                      borderRadius: 4,
                      background: 'rgba(9,9,11,0.78)',
                      color: '#f4f4f5',
                    }}
                  >
                    {wp.tag}
                  </span>
                </div>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                  <strong style={{fontSize: 13}}>{wp.name}</strong>
                  <span className="badge" style={{fontSize: 10}}>{active ? 'ACTIVE' : 'USE'}</span>
                </div>
                <div style={{fontSize: 11.5, color: 'var(--ly-color-text-muted)', lineHeight: 1.4}}>{wp.desc}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Profile & Personal Free API Keys */}
      <form onSubmit={savePreferences} className="card" style={{padding: 22, display: 'flex', flexDirection: 'column', gap: 14}}>
        <div style={{fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)'}}>
          PROFILE &amp; FREE PERSONAL AI KEYS (BYOK)
        </div>

        <div>
          <label className="label" style={{display: 'block', marginBottom: 6}}>Display Name (shown on Command Home greeting)</label>
          <input
            type="text"
            className="input"
            value={displayName}
            onChange={e => setDisplayName(e.target.value)}
            placeholder="Enter your name"
          />
        </div>

        <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12}}>
          <div>
            <label className="label" style={{display: 'block', marginBottom: 6}}>Google AI Studio Key (Gemini — $0 Free)</label>
            <input
              type="password"
              className="input"
              autoComplete="off"
              value={geminiKey}
              onChange={e => setGeminiKey(e.target.value)}
              placeholder="Optional: AIza..."
            />
          </div>
          <div>
            <label className="label" style={{display: 'block', marginBottom: 6}}>Groq Cloud Key (Llama 3.3 — $0 Free)</label>
            <input
              type="password"
              className="input"
              autoComplete="off"
              value={groqKey}
              onChange={e => setGroqKey(e.target.value)}
              placeholder="Optional: gsk_..."
            />
          </div>
        </div>

        <div style={{display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between'}}>
          <div style={{display: 'flex', gap: 8, flexWrap: 'wrap'}}>
            <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="btn btn-ghost" style={{padding: '7px 13px', fontSize: 12, textDecoration: 'none'}}>
              Get Free Gemini Key
            </a>
            <a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer" className="btn btn-ghost" style={{padding: '7px 13px', fontSize: 12, textDecoration: 'none'}}>
              Get Free Groq Key
            </a>
          </div>
          <button type="submit" className="btn btn-primary" style={{padding: '9px 20px', fontSize: 13}}>
            Save Preferences
          </button>
        </div>

        {savedNotice && (
          <div style={{fontSize: 12.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-secondary)'}}>
            {savedNotice}
          </div>
        )}
      </form>

      {/* PRO Zero-Cost Data Ownership: Full Workspace Backup & Restore + Keyboard Map */}
      <section className="card" style={{padding: 22, display: 'flex', flexDirection: 'column', gap: 14}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10}}>
          <div>
            <div style={{fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)'}}>
              DATA OWNERSHIP · FULL WORKSPACE BACKUP &amp; RESTORE ($0 LOCAL)
            </div>
            <p style={{margin: '5px 0 0', fontSize: 13, color: 'var(--ly-color-text-secondary)'}}>
              Export every mastery record, SM-2 flashcard, Open Faculty course, blurt note, and syllabus checkmark into one portable JSON file — move devices anytime with zero cloud lock-in.
            </p>
          </div>
          <div style={{display: 'flex', gap: 8, flexWrap: 'wrap'}}>
            <button
              type="button"
              className="btn btn-primary"
              style={{padding: '8px 14px', fontSize: 12}}
              onClick={() => {
                const n = exportFullWorkspaceBackup();
                setBackupNotice(`Exported ${n} Lyceum workspace tables cleanly into JSON backup.`);
              }}
            >
              Export Full Backup (.json)
            </button>
            <label className="btn btn-ghost" style={{padding: '8px 14px', fontSize: 12, cursor: 'pointer'}}>
              Restore Backup (.json)
              <input
                type="file"
                accept=".json"
                style={{display: 'none'}}
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const r = new FileReader();
                  r.onload = () => {
                    const res = importFullWorkspaceBackup(String(r.result || ''));
                    setBackupNotice(res.message);
                  };
                  r.readAsText(file);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>
        {backupNotice && (
          <div style={{fontSize: 12.5, fontFamily: 'var(--ly-font-family-mono)', padding: '8px 11px', borderRadius: 8, border: '1px solid var(--ly-color-border-default)'}}>
            {backupNotice}
          </div>
        )}
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 8, paddingTop: 10, borderTop: '1px solid var(--ly-color-border-subtle)', fontSize: 12}}>
          <div><code>Ctrl+K</code> — Global Command Palette</div>
          <div><code>Zen Button</code> — Hide Sidebar Fullscreen</div>
          <div><code>Space / 1-4</code> — SM-2 Flashcard Speed Review</div>
          <div><code>Drag / Wheel</code> — Pan &amp; Zoom Graphing Canvas</div>
        </div>
      </section>
    </div>
  );
}
