'use client';

import React, {useEffect, useRef, useState} from 'react';
import Link from 'next/link';
import {recordFocusMinutes} from '../../lib/masteryStore';

interface StudyNote {
  id: string;
  title: string;
  body: string;
  updatedAt: string;
}

const NOTES_KEY = 'lyceum_study_notes_v26';
const SESSIONS_KEY = 'lyceum_focus_sessions_count';

const PRESETS = [
  {label: '25m Focus', seconds: 25 * 60},
  {label: '50m Deep Work', seconds: 50 * 60},
  {label: '10m Quick Sprint', seconds: 10 * 60},
  {label: '5m Break', seconds: 5 * 60},
];

function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.9);
  } catch {}
}

export default function FocusTimerNotesPage() {
  const [totalSec, setTotalSec] = useState<number>(25 * 60);
  const [remaining, setRemaining] = useState<number>(25 * 60);
  const [running, setRunning] = useState<boolean>(false);
  const [sessions, setSessions] = useState<number>(0);
  const [customMin, setCustomMin] = useState<string>('15');
  const [sessionGoal, setSessionGoal] = useState<string>('Master 1 textbook chapter + 1 closed-book blurt');
  const [pushMsg, setPushMsg] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState<string>('Ready for deep work.');

  const [notes, setNotes] = useState<StudyNote[]>([
    {
      id: 'n1',
      title: 'Session Revision Notes',
      body: '# Key Concepts\n- Write derivations in your own words.\n- Summarize 3 takeaways after each 25-minute block.\n',
      updatedAt: 'Today',
    },
  ]);
  const [activeNoteId, setActiveNoteId] = useState<string>('n1');
  const completedFlagRef = useRef<boolean>(false);

  useEffect(() => {
    try {
      setSessions(Number(localStorage.getItem(SESSIONS_KEY) || '0'));
      const saved = localStorage.getItem(NOTES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setNotes(parsed);
          setActiveNoteId(parsed[0].id);
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!running) return;
    completedFlagRef.current = false;
    const id = setInterval(() => {
      setRemaining(prev => {
        if (prev <= 1) {
          clearInterval(id);
          setRunning(false);
          if (!completedFlagRef.current) {
            completedFlagRef.current = true;
            playSoftChime();
            recordFocusMinutes(Math.max(1, Math.round(totalSec / 60)), sessionGoal || 'Deep Focus Block');
            setSessions(s => {
              const next = s + 1;
              try {
                localStorage.setItem(SESSIONS_KEY, String(next));
              } catch {}
              return next;
            });
            setStatusMsg('Focus block completed. Great discipline.');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  function saveNotes(next: StudyNote[]) {
    setNotes(next);
    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify(next));
    } catch {}
  }

  function applyPreset(secs: number, label: string) {
    setRunning(false);
    setTotalSec(secs);
    setRemaining(secs);
    setStatusMsg(`${label} loaded.`);
  }

  function addNote() {
    const n: StudyNote = {
      id: `n_${Date.now()}`,
      title: `Study Note ${notes.length + 1}`,
      body: '',
      updatedAt: new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}),
    };
    saveNotes([n, ...notes]);
    setActiveNoteId(n.id);
  }

  function updateActiveNote(field: 'title' | 'body', value: string) {
    const now = new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
    saveNotes(notes.map(n => (n.id === activeNoteId ? {...n, [field]: value, updatedAt: now} : n)));
  }

  function deleteNote(id: string) {
    if (notes.length <= 1) return;
    const next = notes.filter(n => n.id !== id);
    saveNotes(next);
    if (activeNoteId === id) setActiveNoteId(next[0].id);
  }

  const activeNote = notes.find(n => n.id === activeNoteId) || notes[0];
  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');
  const pct = totalSec > 0 ? Math.round(((totalSec - remaining) / totalSec) * 100) : 0;

  return (
    <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16}}>
      {/* Left: Deep Focus Pomodoro Timer */}
      <section className="card" style={{padding: 24, display: 'flex', flexDirection: 'column', gap: 18}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <div style={{fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)'}}>
            DEEP FOCUS TIMER
          </div>
          <span className="badge">Sessions Done: {sessions}</span>
        </div>

        <div style={{textAlign: 'center', padding: '12px 0'}}>
          <input
            className="input"
            value={sessionGoal}
            onChange={e => setSessionGoal(e.target.value)}
            placeholder="Define your single measurable focus objective..."
            style={{marginBottom: 14, textAlign: 'center', fontSize: 12.5, padding: '8px 12px'}}
          />
          <div style={{fontSize: 'clamp(52px, 8vw, 72px)', fontWeight: 700, letterSpacing: '-0.04em', fontFamily: 'var(--ly-font-family-mono)', lineHeight: 1}}>
            {mm}:{ss}
          </div>
          <div style={{fontSize: 12.5, color: 'var(--ly-color-text-muted)', marginTop: 10}}>{statusMsg}</div>
        </div>

        <div className="bar">
          <i style={{width: `${pct}%`}} />
        </div>

        <div style={{display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap'}}>
          <button type="button" className="btn btn-primary" style={{padding: '10px 26px', fontSize: 13.5}} onClick={() => setRunning(r => !r)}>
            {running ? 'Pause' : remaining === 0 ? 'Restart' : 'Start Focus'}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            style={{padding: '10px 18px', fontSize: 13}}
            onClick={() => {
              setRunning(false);
              setRemaining(totalSec);
              setStatusMsg('Timer reset.');
            }}
          >
            Reset
          </button>
        </div>

        <div style={{display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center'}}>
          {PRESETS.map(p => (
            <button
              key={p.label}
              type="button"
              className={totalSec === p.seconds ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{padding: '6px 12px', fontSize: 11.5}}
              onClick={() => applyPreset(p.seconds, p.label)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={e => {
            e.preventDefault();
            const m = Math.max(1, Math.min(180, Number(customMin) || 15));
            applyPreset(m * 60, `${m}m Custom`);
          }}
          style={{display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center'}}
        >
          <input
            type="number"
            min={1}
            max={180}
            value={customMin}
            onChange={e => setCustomMin(e.target.value)}
            className="input"
            style={{width: 90, padding: '7px 10px', fontSize: 12.5, textAlign: 'center'}}
          />
          <button type="submit" className="btn btn-ghost" style={{padding: '7px 14px', fontSize: 12}}>
            Set Custom Minutes
          </button>
        </form>
      </section>

      {/* Right: Persistent Study Notes Vault */}
      <section className="card" style={{padding: 20, display: 'flex', flexDirection: 'column', gap: 12}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap'}}>
          <div style={{fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)'}}>
            STUDY NOTES VAULT ({notes.length})
          </div>
          <button type="button" className="btn btn-primary" style={{padding: '5px 12px', fontSize: 11.5}} onClick={addNote}>
            + New Note
          </button>
        </div>

        <div style={{display: 'flex', gap: 6, flexWrap: 'wrap'}}>
          {notes.map(n => (
            <div
              key={n.id}
              onClick={() => setActiveNoteId(n.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 10px',
                borderRadius: 999,
                fontSize: 12,
                cursor: 'pointer',
                background: n.id === activeNoteId ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-inset)',
                border: n.id === activeNoteId ? '1px solid var(--ly-color-border-strong)' : '1px solid var(--ly-color-border-default)',
              }}
            >
              <span>{n.title || 'Untitled'}</span>
              {notes.length > 1 && (
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    deleteNote(n.id);
                  }}
                  style={{background: 'transparent', border: 0, color: 'inherit', opacity: 0.6, cursor: 'pointer'}}
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>

        {activeNote && (
          <>
            <input
              type="text"
              className="input"
              value={activeNote.title}
              onChange={e => updateActiveNote('title', e.target.value)}
              placeholder="Note title..."
              style={{padding: '9px 12px', fontSize: 14, fontWeight: 600}}
            />
            <textarea
              className="textarea"
              value={activeNote.body}
              onChange={e => updateActiveNote('body', e.target.value)}
              placeholder="Write formulas, lecture summaries, or exam checklists here — saved automatically..."
              style={{flex: 1, minHeight: 280, padding: 12, fontFamily: 'var(--ly-font-family-mono)', fontSize: 13, lineHeight: 1.6}}
            />
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: 'var(--ly-color-text-muted)', flexWrap: 'wrap', gap: 8}}>
              <span>
                {activeNote.body.trim() ? activeNote.body.trim().split(/\s+/).length : 0} words · Last edit: {activeNote.updatedAt}
              </span>
              <div style={{display: 'flex', gap: 6, flexWrap: 'wrap'}}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{padding: '4px 10px', fontSize: 11.5}}
                  onClick={() => {
                    try {
                      const key = 'lyceum_source_notebook_v31';
                      const existing = JSON.parse(localStorage.getItem(key) || '[]');
                      const doc = {
                        id: `src-note-${Date.now()}`,
                        title: activeNote.title || 'Focus Sprint Note',
                        subject: 'Focus Notes',
                        content: activeNote.body || activeNote.title,
                        wordCount: (activeNote.body || '').split(/\s+/).filter(Boolean).length,
                        addedAt: 'From Focus Studio',
                      };
                      localStorage.setItem(key, JSON.stringify([doc, ...(Array.isArray(existing) ? existing : [])].slice(0, 20)));
                      setPushMsg('Sent note to Source Notebook! Open /notebook to generate podcast & quiz.');
                    } catch {}
                  }}
                >
                  Send to Source Notebook
                </button>
                <Link href="/blurting" className="btn btn-ghost" style={{padding: '4px 10px', fontSize: 11.5, textDecoration: 'none'}}>
                  Blurt Test
                </Link>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{padding: '4px 10px', fontSize: 11.5}}
                  onClick={() => {
                    const blob = new Blob([`# ${activeNote.title}\n\n${activeNote.body}`], {type: 'text/markdown;charset=utf-8'});
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${(activeNote.title || 'note').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  Export .md
                </button>
              </div>
            </div>
            {pushMsg && <div style={{fontSize: 12, color: 'var(--ly-color-text-secondary)'}}>{pushMsg}</div>}
          </>
        )}
      </section>
    </div>
  );
}
