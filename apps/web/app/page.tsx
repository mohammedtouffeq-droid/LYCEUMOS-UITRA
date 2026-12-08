'use client';

import React, {useEffect, useState} from 'react';
import Link from 'next/link';
import {useTheme, THEMES, type ThemeId} from '../lib/theme';

interface StudyGoal {
  id: string;
  text: string;
  done: boolean;
}

const DEFAULT_GOALS: StudyGoal[] = [
  {id: 'g1', text: 'Build and test an algorithm inside CoderX Ultra', done: false},
  {id: 'g2', text: 'Complete one 5-question Practice quiz with explanations', done: false},
  {id: 'g3', text: 'Review 5 spaced-repetition Flashcards before sleep', done: false},
];

const STUDIOS = [
  {
    href: '/codex',
    tag: 'FLAGSHIP IDE',
    title: 'CoderX Ultra IDE',
    desc: 'Multi-file editor, live sandbox preview, console capture, Python runner, static audit, and AI Co-Architect.',
  },
  {
    href: '/tutor',
    tag: 'SOCRATIC AI',
    title: 'AI Academic Tutor',
    desc: 'Step-by-step STEM reasoning, clean math formatting, multilingual support, and diagram photo analysis.',
  },
  {
    href: '/video-lectures',
    tag: '1,489+ LECTURES',
    title: 'Video Lecture Library',
    desc: 'Verified curriculum lectures across CBSE, ICSE, IB, AP, and global boards with instant playback and watch history.',
  },
  {
    href: '/practice',
    tag: 'ADAPTIVE LAB',
    title: 'Practice & Exam Sprint',
    desc: 'Interactive subject quizzes, custom AI topic quiz generator, instant solutions, and timed exam mode.',
  },
  {
    href: '/flashcards',
    tag: 'SM-2 MEMORY',
    title: 'Flashcards Studio',
    desc: 'Active-recall flip decks with spaced-repetition scheduling and custom card creation.',
  },
  {
    href: '/study-timer',
    tag: 'DEEP WORK',
    title: 'Focus Timer & Notes',
    desc: 'Pomodoro countdown timer with completion chime, session history, and persistent study notes vault.',
  },
  {
    href: '/studio',
    tag: 'VISUAL CANVAS',
    title: 'Whiteboard & Course Studio',
    desc: 'Interactive drawing whiteboard, course player, and split-screen study workspace.',
  },
  {
    href: '/settings',
    tag: 'PREFERENCES',
    title: 'Themes & API Keys',
    desc: 'Switch between 6 monochrome themes, set your display name, and connect free Gemini or Groq keys.',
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
  const {theme, setTheme} = useTheme();
  const [name, setName] = useState<string>('Scholar');
  const [greeting, setGreeting] = useState<string>('Welcome back');
  const [goals, setGoals] = useState<StudyGoal[]>(DEFAULT_GOALS);
  const [newGoal, setNewGoal] = useState<string>('');
  const [stats, setStats] = useState({quizzes: 0, focusSessions: 0, cards: 12, coderFiles: 3});

  useEffect(() => {
    setGreeting(getGreetingPrefix());
    try {
      const savedName = localStorage.getItem('lyceum_display_name') || localStorage.getItem('lyceum_username');
      if (savedName) setName(savedName.replace(/^@/, ''));

      const savedGoals = localStorage.getItem('lyceum_daily_goals_v26');
      if (savedGoals) {
        const parsed = JSON.parse(savedGoals);
        if (Array.isArray(parsed) && parsed.length > 0) setGoals(parsed);
      }

      const quizzes = Number(localStorage.getItem('lyceum_practice_completed') || '0');
      const focusSessions = Number(localStorage.getItem('lyceum_focus_sessions_count') || '0');
      const cardsRaw = localStorage.getItem('lyceum_flashcards_v26');
      const cards = cardsRaw ? (JSON.parse(cardsRaw)?.length || 12) : 12;
      const cxRaw = localStorage.getItem('lyceum_coderx_ultra_v26');
      const coderFiles = cxRaw ? Object.keys(JSON.parse(cxRaw)?.files || {}).length || 3 : 3;
      setStats({quizzes, focusSessions, cards, coderFiles});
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
    persistGoals([{id: `g_${Date.now()}`, text: t, done: false}, ...goals]);
    setNewGoal('');
  }

  const completedGoals = goals.filter(g => g.done).length;

  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 22}}>
      {/* Clean Executive Hero */}
      <section className="card" style={{padding: '28px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20, flexWrap: 'wrap'}}>
        <div style={{maxWidth: 640}}>
          <div style={{fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)'}}>
            LYCEUM OS · UNIFIED LEARNING WORKSPACE
          </div>
          <h2 style={{fontSize: 'clamp(24px, 3.2vw, 34px)', fontWeight: 700, letterSpacing: '-0.03em', margin: '8px 0 8px', lineHeight: 1.15}}>
            {greeting}, {name}
          </h2>
          <p style={{margin: 0, fontSize: 14.5, lineHeight: 1.6, color: 'var(--ly-color-text-secondary)'}}>
            Every learning tool unified in one fast, distraction-free workspace. Code in CoderX Ultra, solve concepts with AI Tutor, watch verified lectures, and master exams — 100% free.
          </p>
          <div style={{display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap'}}>
            <Link href="/codex" className="btn btn-primary" style={{padding: '10px 20px', fontSize: 13}}>
              Open CoderX Ultra
            </Link>
            <Link href="/tutor" className="btn btn-ghost" style={{padding: '10px 18px', fontSize: 13}}>
              Ask AI Tutor
            </Link>
            <Link href="/practice" className="btn btn-ghost" style={{padding: '10px 18px', fontSize: 13}}>
              Start Practice Quiz
            </Link>
          </div>
        </div>

        {/* Live Workspace Metrics */}
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(2, minmax(120px, 1fr))', gap: 10, minWidth: 260}}>
          {[
            ['Goals Done', `${completedGoals}/${goals.length}`],
            ['Quizzes Solved', String(stats.quizzes)],
            ['Focus Sessions', String(stats.focusSessions)],
            ['CoderX Files', String(stats.coderFiles)],
          ].map(([label, val]) => (
            <div
              key={label}
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                border: '1px solid var(--ly-color-border-default)',
                background: 'var(--ly-color-surface-inset)',
              }}
            >
              <div style={{fontSize: 11, color: 'var(--ly-color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em'}}>{label}</div>
              <div style={{fontSize: 22, fontWeight: 700, marginTop: 4, fontFamily: 'var(--ly-font-family-mono)'}}>{val}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Flagship Studios Bento Grid */}
      <section>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12}}>
          <div style={{fontSize: 11.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)'}}>
            FLAGSHIP STUDIOS (8 VERIFIED MODULES)
          </div>
          <span style={{fontSize: 12, color: 'var(--ly-color-text-muted)'}}>Press Ctrl+K anywhere to jump</span>
        </div>

        <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14}}>
          {STUDIOS.map(st => (
            <Link
              key={st.href}
              href={st.href}
              className="action-card"
              style={{
                padding: 18,
                borderRadius: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                textDecoration: 'none',
              }}
            >
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  color: 'var(--ly-color-text-muted)',
                  fontFamily: 'var(--ly-font-family-mono)',
                }}
              >
                {st.tag}
              </span>
              <h3 style={{margin: 0, fontSize: 16, fontWeight: 700, letterSpacing: '-0.015em', color: 'var(--ly-color-text-primary)'}}>
                {st.title}
              </h3>
              <p style={{margin: 0, fontSize: 13, lineHeight: 1.55, color: 'var(--ly-color-text-secondary)', minHeight: 0}}>
                {st.desc}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Bottom Split: Daily Goals + Quick Theme Switcher */}
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14}}>
        <section className="card" style={{padding: 20, display: 'flex', flexDirection: 'column', gap: 12}}>
          <div style={{fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)'}}>
            TODAY&apos;S STUDY GOALS
          </div>
          <form onSubmit={addGoal} style={{display: 'flex', gap: 8}}>
            <input
              type="text"
              className="input"
              value={newGoal}
              onChange={e => setNewGoal(e.target.value)}
              placeholder="Add a focused study objective..."
              style={{flex: 1, padding: '8px 12px', fontSize: 13}}
            />
            <button type="submit" className="btn btn-primary" style={{padding: '8px 14px', fontSize: 12}}>
              Add
            </button>
          </form>
          <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
            {goals.map(g => (
              <div
                key={g.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '9px 11px',
                  borderRadius: 10,
                  border: '1px solid var(--ly-color-border-subtle)',
                  background: 'var(--ly-color-surface-inset)',
                }}
              >
                <label style={{display: 'flex', alignItems: 'center', gap: 9, cursor: 'pointer', flex: 1, fontSize: 13, textDecoration: g.done ? 'line-through' : 'none', opacity: g.done ? 0.55 : 1}}>
                  <input
                    type="checkbox"
                    checked={g.done}
                    onChange={() => persistGoals(goals.map(item => (item.id === g.id ? {...item, done: !item.done} : item)))}
                  />
                  <span>{g.text}</span>
                </label>
                <button
                  type="button"
                  aria-label="Remove goal"
                  onClick={() => persistGoals(goals.filter(item => item.id !== g.id))}
                  style={{background: 'transparent', border: 0, color: 'var(--ly-color-text-muted)', cursor: 'pointer', fontSize: 15}}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="card" style={{padding: 20, display: 'flex', flexDirection: 'column', gap: 12}}>
          <div style={{fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)'}}>
            WORKSPACE THEME (6 MONOCHROME PRESETS)
          </div>
          <div style={{display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8}}>
            {THEMES.map(t => {
              const active = theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id as ThemeId)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 10,
                    cursor: 'pointer',
                    textAlign: 'left',
                    background: active ? 'var(--ly-color-surface-active)' : 'var(--ly-color-surface-inset)',
                    border: active ? '2px solid var(--ly-color-text-primary)' : '1px solid var(--ly-color-border-default)',
                    color: 'var(--ly-color-text-primary)',
                  }}
                >
                  <span
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 6,
                      background: t.previewBg,
                      border: '1px solid rgba(128,128,128,0.45)',
                      flexShrink: 0,
                    }}
                  />
                  <div style={{minWidth: 0}}>
                    <div style={{fontSize: 12.5, fontWeight: 600}}>{t.name}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
