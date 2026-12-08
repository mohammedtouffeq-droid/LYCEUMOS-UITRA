'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useTheme, THEMES, WALLPAPERS, type ThemeId, type WallpaperId } from '../lib/theme';
import {
  computeCurrentStreak,
  getDueFlashcardCount,
  getHeatmapDays,
  getSmartNextAction,
  loadMasteryState,
  type MasteryState,
} from '../lib/masteryStore';

interface StudyGoal {
  id: string;
  text: string;
  done: boolean;
}

const DEFAULT_GOALS: StudyGoal[] = [
  { id: 'g1', text: 'Run an interactive simulation in STEM Visual Labs', done: false },
  { id: 'g2', text: 'Build or debug code inside CoderX Ultra 2.0', done: false },
  { id: 'g3', text: 'Complete one Adaptive Practice or Mock Exam session', done: false },
];

const STUDIOS = [
  {
    href: '/codex',
    tag: 'ENGINEERING IDE',
    title: 'CoderX Ultra 2.0',
    desc: 'Syntax-highlighted IDE, 10 templates, CPython WebAssembly, AI Diff Review, and live preview.',
  },
  {
    href: '/labs',
    tag: '60FPS SIMULATIONS',
    title: 'STEM Visual Labs',
    desc: 'Interactive Calculus limits, Fourier epicycles, Projectile motion, Waves, Orbits & Logic Gates.',
  },
  {
    href: '/tutor',
    tag: 'AI MENTOR',
    title: 'AI Academic Tutor 2.0',
    desc: 'Multi-thread study chat with formatted math, code handoff to CoderX, and 1-click Flashcards.',
  },
  {
    href: '/practice',
    tag: 'EXAM ENGINE',
    title: 'Practice & Mock Exams',
    desc: 'Timed exam mode with question palette, topic diagnostic reports, and AI custom quizzes.',
  },
  {
    href: '/video-lectures',
    tag: 'CINEMA CATALOG',
    title: 'Video Lectures Cinema',
    desc: '1,489 verified multilingual lectures with split-screen timestamped notes & AI takeaways.',
  },
  {
    href: '/flashcards',
    tag: 'ACTIVE RECALL',
    title: 'SM-2 Flashcards',
    desc: 'Spaced-repetition memory engine synced with mistakes from Practice and AI Tutor.',
  },
  {
    href: '/study-timer',
    tag: 'DEEP WORK',
    title: 'Focus Timer & Notes',
    desc: 'Pomodoro sessions with chime telemetry and side-by-side Markdown study vault.',
  },
  {
    href: '/studio',
    tag: 'VECTOR CANVAS',
    title: 'Whiteboard Studio',
    desc: 'Vector shapes, arrows, text, Undo/Redo, SVG & PNG export + Course Player.',
  },
  {
    href: '/settings',
    tag: 'SYSTEM',
    title: 'Themes & API Vault',
    desc: 'Switch 6 monochrome themes and connect free personal Gemini or Groq API keys.',
  },
];

function getGreetingPrefix(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Good morning';
  if (h >= 12 && h < 17) return 'Good afternoon';
  if (h >= 21 || h < 5) return 'Good night';
  return 'Good evening';
}

export default function HomePage() {
  const { theme, setTheme, wallpaper, setWallpaper } = useTheme();
  const [name, setName] = useState<string>('Scholar');
  const [greeting, setGreeting] = useState<string>('Welcome back');
  const [goals, setGoals] = useState<StudyGoal[]>(DEFAULT_GOALS);
  const [newGoal, setNewGoal] = useState<string>('');
  const [mastery, setMastery] = useState<MasteryState>({
    heatmap: {},
    subjects: {},
    events: [],
    focusMinutes: 0,
    coderRuns: 0,
    lecturesWatched: 0,
    simulationsRun: 0,
  });
  const [dueCards, setDueCards] = useState<number>(0);
  const [quizzesSolved, setQuizzesSolved] = useState<number>(0);

  useEffect(() => {
    setGreeting(getGreetingPrefix());
    setMastery(loadMasteryState());
    setDueCards(getDueFlashcardCount());
    try {
      const savedName = localStorage.getItem('lyceum_display_name') || localStorage.getItem('lyceum_username');
      if (savedName) setName(savedName.replace(/^@/, ''));
      setQuizzesSolved(Number(localStorage.getItem('lyceum_practice_completed') || '0'));

      const savedGoals = localStorage.getItem('lyceum_daily_goals_v26');
      if (savedGoals) {
        const parsed = JSON.parse(savedGoals);
        if (Array.isArray(parsed) && parsed.length > 0) setGoals(parsed);
      }
    } catch {}
  }, []);

  function persistGoals(next: StudyGoal[]) {
    setGoals(next);
    try {
      localStorage.setItem('lyceum_daily_goals_v26', JSON.stringify(next));
    } catch {}
  }

  function addGoal(e: React.FormEvent) {
    e.preventDefault();
    const t = newGoal.trim();
    if (!t) return;
    persistGoals([{ id: `g_${Date.now()}`, text: t, done: false }, ...goals]);
    setNewGoal('');
  }

  const streak = useMemo(() => computeCurrentStreak(mastery.heatmap), [mastery.heatmap]);
  const heatmapDays = useMemo(() => getHeatmapDays(mastery.heatmap, 84), [mastery.heatmap]);
  const nextAction = useMemo(() => getSmartNextAction(mastery), [mastery]);
  const subjectList = useMemo(() => Object.values(mastery.subjects), [mastery.subjects]);
  const completedGoals = goals.filter(g => g.done).length;

  const heatOpacity = (level: 0 | 1 | 2 | 3 | 4) => {
    if (level === 0) return 0.08;
    if (level === 1) return 0.28;
    if (level === 2) return 0.5;
    if (level === 3) return 0.76;
    return 1;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Top Executive Cockpit Hero + Smart Next Best Action */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.55fr) minmax(280px, 1fr)', gap: 16 }}>
        <section className="card" style={{ padding: '26px 26px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              LYCEUM OS · WORLD-CLASS UNIFIED LEARNING WORKSPACE
            </div>
            <h2 style={{ fontSize: 'clamp(24px, 3vw, 34px)', fontWeight: 700, letterSpacing: '-0.03em', margin: '8px 0 8px', lineHeight: 1.15 }}>
              {greeting}, {name}
            </h2>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)', maxWidth: 600 }}>
              Code in CoderX Ultra 2.0, explore 60fps STEM simulations, solve proofs with AI Tutor, watch cinema lectures with split notes, and track real mastery across one connected OS.
            </p>
            <div style={{ display: 'flex', gap: 8, marginTop: 18, flexWrap: 'wrap' }}>
              <Link href="/codex" className="btn btn-primary" style={{ padding: '9px 18px', fontSize: 13 }}>
                Open CoderX Ultra 2.0
              </Link>
              <Link href="/labs" className="btn btn-ghost" style={{ padding: '9px 16px', fontSize: 13 }}>
                STEM Visual Labs
              </Link>
              <Link href="/tutor" className="btn btn-ghost" style={{ padding: '9px 16px', fontSize: 13 }}>
                AI Tutor 2.0
              </Link>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(90px, 1fr))', gap: 8 }}>
            {[
              ['Streak', `${streak}d`],
              ['Quizzes', String(quizzesSolved)],
              ['CoderX Runs', String(mastery.coderRuns)],
              ['Due Cards', String(dueCards)],
            ].map(([label, val]) => (
              <div
                key={label}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--ly-color-border-default)',
                  background: 'var(--ly-color-surface-inset)',
                }}
              >
                <div style={{ fontSize: 10.5, color: 'var(--ly-color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{label}</div>
                <div style={{ fontSize: 20, fontWeight: 700, marginTop: 3, fontFamily: 'var(--ly-font-family-mono)' }}>{val}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Smart AI Next Best Action Card */}
        <section className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
          <div>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              NEXT BEST ACTION · {nextAction.eyebrow}
            </div>
            <h3 style={{ fontSize: 20, fontWeight: 700, margin: '8px 0 8px', lineHeight: 1.25 }}>
              {nextAction.title}
            </h3>
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)' }}>
              {nextAction.reason}
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Link href={nextAction.href} className="btn btn-primary" style={{ padding: '10px 16px', fontSize: 13, textAlign: 'center' }}>
              {nextAction.cta}
            </Link>
            <div style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)', textAlign: 'center' }}>
              Press Ctrl+K anywhere to jump across studios or themes
            </div>
          </div>
        </section>
      </div>

      {/* 12-Week Study Activity Heatmap + Subject Mastery Graph */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                12-WEEK STUDY ACTIVITY HEATMAP
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)', marginTop: 2 }}>
                Every code run, quiz answer, simulation, flashcard, lecture, and focus sprint logged live.
              </div>
            </div>
            <span style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 12, color: 'var(--ly-color-text-muted)' }}>
              {mastery.focusMinutes}m focus
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(21, 1fr)',
              gap: 4,
              padding: 12,
              borderRadius: 10,
              background: 'var(--ly-color-surface-inset)',
              border: '1px solid var(--ly-color-border-default)',
            }}
          >
            {heatmapDays.map(day => (
              <div
                key={day.date}
                title={`${day.date}: ${day.count} study unit(s)`}
                style={{
                  aspectRatio: '1',
                  borderRadius: 3,
                  background: 'var(--ly-color-primary-base)',
                  opacity: heatOpacity(day.level),
                }}
              />
            ))}
          </div>

          {mastery.events.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
                RECENT ACTIVITY
              </div>
              {mastery.events.slice(0, 3).map(ev => (
                <div key={ev.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--ly-color-text-secondary)', gap: 8 }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <strong style={{ color: 'var(--ly-color-text-primary)' }}>{ev.studio}:</strong> {ev.summary}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Live Subject Mastery Bars */}
        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              LIVE SUBJECT MASTERY GRAPH
            </div>
            <Link href="/practice" style={{ fontSize: 12, color: 'var(--ly-color-text-secondary)', textDecoration: 'underline' }}>
              Take Exam
            </Link>
          </div>

          {subjectList.length === 0 ? (
            <div style={{ padding: 18, borderRadius: 10, border: '1px solid var(--ly-color-border-default)', background: 'var(--ly-color-surface-inset)', fontSize: 13, color: 'var(--ly-color-text-secondary)', lineHeight: 1.6 }}>
              No diagnostic scores recorded yet. Answer questions in <strong>Practice &amp; Mock Exams</strong> to populate your real-time mastery graph and weak-topic repair loop.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {subjectList.slice(0, 5).map(sm => {
                const pct = Math.round((sm.correct / Math.max(1, sm.attempted)) * 100);
                return (
                  <div key={sm.subject} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                      <span style={{ fontWeight: 600 }}>{sm.subject}</span>
                      <span style={{ fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                        {pct}% ({sm.correct}/{sm.attempted})
                      </span>
                    </div>
                    <div style={{ height: 6, borderRadius: 999, background: 'var(--ly-color-surface-inset)', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: 'var(--ly-color-primary-base)' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Flagship Studios Bento Grid (9 Modules) */}
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            FLAGSHIP STUDIOS ({STUDIOS.length} INTEGRATED MODULES)
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
          {STUDIOS.map(st => (
            <Link
              key={st.href}
              href={st.href}
              className="action-card"
              style={{ padding: 18, borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 7, textDecoration: 'none' }}
            >
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', color: 'var(--ly-color-text-muted)', fontFamily: 'var(--ly-font-family-mono)' }}>
                {st.tag}
              </span>
              <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--ly-color-text-primary)', letterSpacing: '-0.015em' }}>
                {st.title}
              </span>
              <span style={{ fontSize: 13, lineHeight: 1.5, color: 'var(--ly-color-text-secondary)' }}>
                {st.desc}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Bottom Row: Daily Goals + 6-Theme Architectural Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              TODAY&apos;S STUDY GOALS ({completedGoals}/{goals.length})
            </div>
          </div>

          <form onSubmit={addGoal} style={{ display: 'flex', gap: 8 }}>
            <input
              className="input"
              style={{ flex: 1, padding: '8px 12px', fontSize: 13, borderRadius: 9 }}
              value={newGoal}
              onChange={e => setNewGoal(e.target.value)}
              placeholder="Add a focused goal for today..."
            />
            <button type="submit" className="btn btn-primary" style={{ padding: '8px 14px', fontSize: 12 }}>
              Add
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {goals.map(g => (
              <div
                key={g.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '9px 12px',
                  borderRadius: 9,
                  border: '1px solid var(--ly-color-border-default)',
                  background: 'var(--ly-color-surface-inset)',
                }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', flex: 1, fontSize: 13, textDecoration: g.done ? 'line-through' : 'none', opacity: g.done ? 0.55 : 1 }}>
                  <input
                    type="checkbox"
                    checked={g.done}
                    onChange={() => persistGoals(goals.map(x => (x.id === g.id ? { ...x, done: !x.done } : x)))}
                  />
                  <span>{g.text}</span>
                </label>
                <button
                  type="button"
                  aria-label="Remove goal"
                  onClick={() => persistGoals(goals.filter(x => x.id !== g.id))}
                  style={{ background: 'none', border: 'none', color: 'var(--ly-color-text-muted)', cursor: 'pointer', fontSize: 14 }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              STUDY FOCUS WALLPAPERS (8 CALM ATMOSPHERES)
            </div>
            <Link href="/settings" style={{ fontSize: 11.5, color: 'var(--ly-color-text-secondary)', textDecoration: 'underline' }}>
              Intensity
            </Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {WALLPAPERS.map(wp => {
              const active = wallpaper === wp.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => setWallpaper(wp.id as WallpaperId)}
                  style={{
                    padding: 5,
                    borderRadius: 9,
                    cursor: 'pointer',
                    textAlign: 'left',
                    background: active ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-inset)',
                    border: active ? '2px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-default)',
                    color: 'var(--ly-color-text-primary)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <div
                    style={{
                      height: 38,
                      borderRadius: 6,
                      background: wp.image ? `${wp.previewBg} url(${wp.image}) center/cover no-repeat` : wp.previewBg,
                      border: '1px solid rgba(128,128,128,0.2)',
                    }}
                  />
                  <div style={{ fontSize: 10.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {wp.name}
                  </div>
                </button>
              );
            })}
          </div>

          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)', paddingTop: 4 }}>
            ARCHITECTURAL MONOCHROME THEMES (6 PRESETS)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
            {THEMES.map(th => {
              const active = theme === th.id;
              return (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => setTheme(th.id as ThemeId)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '7px 9px',
                    borderRadius: 9,
                    cursor: 'pointer',
                    textAlign: 'left',
                    background: active ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-inset)',
                    border: active ? '1px solid var(--ly-color-border-strong)' : '1px solid var(--ly-color-border-default)',
                    color: 'var(--ly-color-text-primary)',
                  }}
                >
                  <span style={{ width: 16, height: 16, borderRadius: 5, background: th.previewBg, border: `1px solid ${th.previewCard}`, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: th.previewFg }} />
                  </span>
                  <span style={{ fontSize: 11.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{th.name}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
