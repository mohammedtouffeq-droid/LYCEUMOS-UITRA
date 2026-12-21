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
  todayKey,
  type MasteryState,
} from '../lib/masteryStore';

interface StudyGoal {
  id: string;
  text: string;
  done: boolean;
}

interface ActiveRoadmapPreview {
  title: string;
  duration: string;
  done: number;
  total: number;
  nextStepTitle?: string;
  nextStepHref?: string;
}

const DAILY_QUOTES = [
  { text: 'What I cannot create, I do not understand.', author: 'Richard Feynman' },
  { text: 'Nothing in life is to be feared, it is only to be understood.', author: 'Marie Curie' },
  { text: 'An equation for me has no meaning unless it expresses a thought of precision.', author: 'Srinivasa Ramanujan' },
  { text: 'We can only see a short distance ahead, but we can see plenty there that needs to be done.', author: 'Alan Turing' },
  { text: 'Simplicity is the ultimate sophistication.', author: 'Leonardo da Vinci' },
];

const DEFAULT_GOALS: StudyGoal[] = [
  { id: 'g1', text: 'Complete 1 milestone on my Study Roadmap', done: false },
  { id: 'g2', text: 'Pass 1 auto-graded Coding Quest in CoderX Ultra', done: false },
  { id: 'g3', text: 'Prove intuition in Feynman Teach-Back or Practice Exam', done: false },
];

const STUDIOS = [
  {
    href: '/doubt-world',
    tag: '00A · WORLD RANK ARENA',
    title: 'Global Doubt World & Conqueror Rank',
    desc: 'Solve doubts from students across the globe, earn +45 to +150 World Rank RP, and climb from Bronze IV to Conqueror Top 500.',
  },
  {
    href: '/profile',
    tag: '00B · SCHOLAR NETWORK',
    title: 'Public Scholar Profile & Mutual-Follow Chat',
    desc: 'Instagram-grade public profile, mutual-follow Direct Messenger on every page, monochrome stickers, media, 100+ groups & WebRTC calls.',
  },
  {
    href: '/study-rooms',
    tag: '00 · LIVE MULTI-USER',
    title: 'Global Study Rooms & 60s Video Doubts',
    desc: 'Real-time multi-channel study batches, 60-second camera/screen doubt clinics, institute governance, granular group settings & WebRTC live rooms.',
  },
  {
    href: '/curriculum',
    tag: '01 · WORLD ATLAS',
    title: 'Global Syllabus & Books',
    desc: '30+ official country & international boards with textbook chapter breakdowns, formulas, worked examples, and exam traps.',
  },
  {
    href: '/exams',
    tag: '02 · EXAM ENGINE',
    title: 'Past Papers & 2027 Predictor',
    desc: '2019–2025 previous year papers, upcoming exam probability blueprints, live timer, and step-marking auto-grading.',
  },
  {
    href: '/live-class',
    tag: '03 · LIVE VIDEO',
    title: 'Live Online Classrooms',
    desc: 'Zoom-class live video stage with 100%–200% zoom, screen sharing, teaching whiteboard, live polls, and attendance CSV.',
  },
  {
    href: '/community',
    tag: '04 · COLLABORATION',
    title: 'Friends, Groups & Charts',
    desc: 'School study groups, friend chat circles, and monochrome SVG charts comparing study hours & subject mastery.',
  },
  {
    href: '/school-admin',
    tag: '05 · INSTITUTIONS',
    title: 'School & Teacher Admin',
    desc: 'Manage school sections, live roll-call attendance, inline gradebooks with CSV export, syllabus pacing & AI Lesson Copilot.',
  },
  {
    href: '/roadmap',
    tag: '06 · STRATEGY',
    title: 'Personal Study Roadmap',
    desc: 'Turn any board chapter, competitive exam, or coding skill into an executable day-by-day mastery path.',
  },
  {
    href: '/codex',
    tag: '07 · ENGINEERING',
    title: 'CoderX Ultra 2.0',
    desc: 'Syntax-highlighted IDE, 8 auto-graded Coding Quests, CPython WebAssembly, AI Diff Review & 10 templates.',
  },
  {
    href: '/labs',
    tag: '08 · FIRST PRINCIPLES',
    title: 'STEM Visual Labs',
    desc: 'Touch 60fps Calculus limits, Fourier epicycles, Projectile motion, Waves, Orbits & Binary Full Adders.',
  },
  {
    href: '/tutor',
    tag: '09 · AI MENTOR',
    title: 'AI Tutor & Feynman Mode',
    desc: 'Multi-thread study mentor with formatted equations, CoderX code handoff, and Feynman Teach-Back grading.',
  },
  {
    href: '/video-lectures',
    tag: '10 · CINEMA',
    title: 'Video Lectures Cinema',
    desc: '1,489 verified multilingual lectures with split-screen timestamped notes and AI key takeaways.',
  },
  {
    href: '/practice',
    tag: '11 · ASSESSMENT',
    title: 'Practice & Mock Exams',
    desc: 'Timed 15-question mock exams with question palette, topic diagnostic breakdown, and mistake-to-flashcard.',
  },
  {
    href: '/studio',
    tag: '12 · DIAGRAMS',
    title: 'Vector Whiteboard Studio',
    desc: 'Architectural canvas with arrows, shapes, text, Undo/Redo, and crisp SVG + PNG export.',
  },
  {
    href: '/notebook',
    tag: '13 · AUDIO & NOTES',
    title: 'Source Notebook & Podcast',
    desc: 'Upload class notes to generate cited study briefs, two-host audio overviews, SM-2 flashcards & active-recall quizzes.',
  },
  {
    href: '/scanner',
    tag: '14 · STEP MARKING',
    title: 'Handwritten Exam Scanner',
    desc: 'Snap or paste handwritten exam answers for instant CBSE, A-Level, AP & IB step-marking diagnosis and full-marks rewrites.',
  },
  {
    href: '/graphing',
    tag: '15 · CALCULUS ENGINE',
    title: 'Scientific Graphing Lab',
    desc: 'Plot up to 5 equations live at 60fps with tangent lines, Simpson definite integrals, roots/extrema detection & PNG export.',
  },
  {
    href: '/parent',
    tag: '16 · FAMILY HUB',
    title: 'Multilingual Parent Portal',
    desc: 'Jargon-free weekly progress digests in 6 world languages with 12-week study streaks, subject signals & printable reports.',
  },
  {
    href: '/academy',
    tag: '17 · $0 OPEN FACULTY',
    title: 'Open Faculty & Master Courses',
    desc: 'World-class independent teachers publish free video courses & portable .lyceum.json packs with 0% platform cut.',
  },
  {
    href: '/blurting',
    tag: '18 · COGNITIVE SCIENCE',
    title: 'Blurting & Blind-Map Graphs',
    desc: 'Closed-book blank-page recall grader with forgotten-gap SM-2 export plus interactive Blind-Map knowledge graphs.',
  },
  {
    href: '/oral-exam',
    tag: '19 · VIVA DEFENSE',
    title: 'Voice Socratic Oral Examiner',
    desc: 'Live microphone & spoken cross-examination panel grading Clarity, Depth, Evidence, and Coherence in real time.',
  },
];

function getGreetingPrefix(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Good morning';
  if (h >= 12 && h < 17) return 'Good afternoon';
  if (h >= 21 || h < 5) return 'Quiet night';
  return 'Good evening';
}

function getScholarRank(xp: number): { rank: string; nextXp: number; level: number } {
  if (xp >= 1500) return { rank: 'Luminary', nextXp: 3000, level: 5 };
  if (xp >= 800) return { rank: 'Polymath', nextXp: 1500, level: 4 };
  if (xp >= 350) return { rank: 'Architect', nextXp: 800, level: 3 };
  if (xp >= 100) return { rank: 'Apprentice', nextXp: 350, level: 2 };
  return { rank: 'Initiate', nextXp: 100, level: 1 };
}

export default function HomePage() {
  const { theme, setTheme, wallpaper, setWallpaper } = useTheme();
  const [name, setName] = useState<string>('Scholar');
  const [greeting, setGreeting] = useState<string>('Welcome back');
  const [quoteIdx, setQuoteIdx] = useState<number>(0);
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
  const [questsSolved, setQuestsSolved] = useState<number>(0);
  const [activeRoadmap, setActiveRoadmap] = useState<ActiveRoadmapPreview | null>(null);

  useEffect(() => {
    setGreeting(getGreetingPrefix());
    setQuoteIdx(new Date().getDate() % DAILY_QUOTES.length);
    setMastery(loadMasteryState());
    setDueCards(getDueFlashcardCount());
    try {
      const savedName = localStorage.getItem('lyceum_display_name') || localStorage.getItem('lyceum_username');
      if (savedName) setName(savedName.replace(/^@/, ''));
      setQuizzesSolved(Number(localStorage.getItem('lyceum_practice_completed') || '0'));

      const solvedRaw = localStorage.getItem('lyceum_codex_solved_v29');
      if (solvedRaw) {
        const arr = JSON.parse(solvedRaw);
        if (Array.isArray(arr)) setQuestsSolved(arr.length);
      }

      const savedGoals = localStorage.getItem('lyceum_daily_goals_v26');
      if (savedGoals) {
        const parsed = JSON.parse(savedGoals);
        if (Array.isArray(parsed) && parsed.length > 0) setGoals(parsed);
      }

      const rmRaw = localStorage.getItem('lyceum_active_roadmap_v29');
      if (rmRaw) {
        const rm = JSON.parse(rmRaw);
        if (rm?.title && Array.isArray(rm?.steps)) {
          const done = rm.steps.filter((s: any) => s.done).length;
          const next = rm.steps.find((s: any) => !s.done);
          setActiveRoadmap({
            title: rm.title,
            duration: rm.duration || 'Mastery Track',
            done,
            total: rm.steps.length,
            nextStepTitle: next?.title,
            nextStepHref: next?.actionHref || '/roadmap',
          });
        }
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

  const totalUnits = useMemo(
    () => Object.values(mastery.heatmap).reduce((a, b) => a + b, 0),
    [mastery.heatmap]
  );
  const scholarXp = totalUnits * 20 + questsSolved * 60 + quizzesSolved * 40;
  const rankInfo = getScholarRank(scholarXp);

  const todayUnits = mastery.heatmap[todayKey()] || 0;
  const dailyGoalPct = Math.min(100, Math.round((todayUnits / 6) * 100));
  const ringCircumference = 2 * Math.PI * 38;
  const ringOffset = ringCircumference * (1 - dailyGoalPct / 100);

  const completedGoals = goals.filter(g => g.done).length;
  const dailyQuote = DAILY_QUOTES[quoteIdx] || DAILY_QUOTES[0];

  const missions = [
    {
      title: 'Explore a 60fps STEM Visual Simulation',
      xp: '+40 XP',
      done: mastery.simulationsRun > 0,
      href: '/labs',
    },
    {
      title: 'Pass an Auto-Graded Coding Quest in CoderX',
      xp: '+60 XP',
      done: questsSolved > 0 || mastery.coderRuns > 0,
      href: '/codex',
    },
    {
      title: 'Complete a Practice Quiz or Feynman Teach-Back',
      xp: '+50 XP',
      done: quizzesSolved > 0 || subjectList.length > 0,
      href: '/tutor?mode=feynman',
    },
  ];

  const heatOpacity = (level: 0 | 1 | 2 | 3 | 4) => {
    if (level === 0) return 0.08;
    if (level === 1) return 0.28;
    if (level === 2) return 0.5;
    if (level === 3) return 0.76;
    return 1;
  };

  return (
    <div className="scholar-desk" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Editorial Scholar Sanctuary Hero + Geometric Focus Ring */}
      <section
        className="card scholar-cover"
        style={{
          padding: '28px 28px',
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.65fr) minmax(240px, 0.9fr)',
          gap: 24,
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="badge" style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 10.5, letterSpacing: '0.1em' }}>
              RANK {rankInfo.level} · {rankInfo.rank.toUpperCase()}
            </span>
            <span style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)', fontFamily: 'var(--ly-font-family-mono)' }}>
              {scholarXp} XP · {streak} DAY STREAK
            </span>
          </div>

          <div>
            <h2
              className="ly-editorial"
              style={{
                fontSize: 'clamp(32px, 4.2vw, 48px)',
                margin: '0 0 6px',
                lineHeight: 1.06,
              }}
            >
              {greeting}, {name}. Ready to master something real?
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: 13.5,
                fontStyle: 'italic',
                color: 'var(--ly-color-text-secondary)',
                lineHeight: 1.55,
              }}
            >
              &ldquo;{dailyQuote.text}&rdquo; — {dailyQuote.author}
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
            <Link href="/roadmap" className="btn btn-primary" style={{ padding: '10px 18px', fontSize: 13 }}>
              Start Study Roadmap
            </Link>
            <Link href="/academy" className="btn btn-ghost" style={{ padding: '10px 15px', fontSize: 13 }}>
              Open Faculty ($0)
            </Link>
            <Link href="/blurting" className="btn btn-ghost" style={{ padding: '10px 15px', fontSize: 13 }}>
              Blurt &amp; Blind-Map
            </Link>
            <Link href="/oral-exam" className="btn btn-ghost" style={{ padding: '10px 15px', fontSize: 13 }}>
              Oral Viva Panel
            </Link>
            <Link href="/scanner" className="btn btn-ghost" style={{ padding: '10px 15px', fontSize: 13 }}>
              Exam Scanner
            </Link>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
            <span>PRO COGNITIVE LOOP:</span>
            <Link href="/curriculum" style={{ color: 'inherit' }}>1. Encode (Syllabus)</Link>
            <span>-&gt;</span>
            <Link href="/notebook" style={{ color: 'inherit' }}>2. Synthesize (Audio/Map)</Link>
            <span>-&gt;</span>
            <Link href="/blurting" style={{ color: 'inherit' }}>3. Retrieve (Blurt)</Link>
            <span>-&gt;</span>
            <Link href="/oral-exam" style={{ color: 'inherit' }}>4. Defend (Viva)</Link>
          </div>
        </div>

        {/* Minimalist Geometric Daily Focus Ring + Next Action */}
        <div
          className="scholar-orbit"
          style={{
            padding: 18,
            borderRadius: 14,
            border: '1px solid var(--ly-color-border-default)',
            background: 'var(--ly-color-surface-inset)',
            display: 'flex',
            alignItems: 'center',
            gap: 16,
          }}
        >
          <svg width="92" height="92" viewBox="0 0 92 92" style={{ flexShrink: 0 }}>
            <circle cx="46" cy="46" r="38" fill="none" stroke="var(--ly-color-border-default)" strokeWidth="6" />
            <circle
              cx="46"
              cy="46"
              r="38"
              fill="none"
              stroke="var(--ly-color-primary-base)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
              transform="rotate(-90 46 46)"
              style={{ transition: 'stroke-dashoffset 0.5s ease' }}
            />
            <text
              x="46"
              y="45"
              textAnchor="middle"
              fill="var(--ly-color-text-primary)"
              fontSize="16"
              fontWeight="700"
              fontFamily="var(--ly-font-family-mono)"
            >
              {dailyGoalPct}%
            </text>
            <text
              x="46"
              y="60"
              textAnchor="middle"
              fill="var(--ly-color-text-muted)"
              fontSize="8.5"
              letterSpacing="1"
              fontFamily="var(--ly-font-family-mono)"
            >
              TODAY
            </text>
          </svg>

          <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', color: 'var(--ly-color-text-muted)', textTransform: 'uppercase' }}>
              {nextAction.eyebrow}
            </div>
            <div style={{ fontSize: 14.5, fontWeight: 700, lineHeight: 1.25 }}>{nextAction.title}</div>
            <Link href={nextAction.href} style={{ fontSize: 12, fontWeight: 600, textDecoration: 'underline', marginTop: 2 }}>
              {nextAction.cta} →
            </Link>
          </div>
        </div>
      </section>

      {/* Active Roadmap + Daily 3-Quest Missions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))', gap: 16 }}>
        {/* Active Personal Roadmap Pulse */}
        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              ACTIVE STUDY ROADMAP
            </span>
            <Link href="/roadmap" style={{ fontSize: 11.5, color: 'var(--ly-color-text-secondary)', textDecoration: 'underline' }}>
              Customize Path
            </Link>
          </div>

          {activeRoadmap ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <div style={{ fontSize: 18, fontWeight: 700 }}>{activeRoadmap.title}</div>
                <div style={{ fontSize: 12, color: 'var(--ly-color-text-muted)', marginTop: 2 }}>
                  {activeRoadmap.duration} · {activeRoadmap.done}/{activeRoadmap.total} milestones complete
                </div>
              </div>
              <div style={{ height: 5, borderRadius: 999, background: 'var(--ly-color-surface-inset)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.round((activeRoadmap.done / Math.max(1, activeRoadmap.total)) * 100)}%`,
                    height: '100%',
                    background: 'var(--ly-color-primary-base)',
                  }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', paddingTop: 4 }}>
                <span style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)' }}>
                  Next: <strong style={{ color: 'var(--ly-color-text-primary)' }}>{activeRoadmap.nextStepTitle || 'All milestones complete!'}</strong>
                </span>
                <Link href={activeRoadmap.nextStepHref || '/roadmap'} className="btn btn-primary" style={{ padding: '7px 14px', fontSize: 12 }}>
                  Continue →
                </Link>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ly-color-text-secondary)', lineHeight: 1.55 }}>
                Pick a flagship track (Physics Board/JEE, Python &amp; DSA, Calculus Visual Mastery, Chemistry) or type any chapter to generate your step-by-step plan.
              </p>
              <Link href="/roadmap" className="btn btn-primary" style={{ padding: '8px 16px', fontSize: 12.5, alignSelf: 'flex-start' }}>
                Generate My Study Roadmap
              </Link>
            </div>
          )}
        </section>

        {/* Daily 3-Quest Study Missions */}
        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              DAILY MASTERY MISSIONS
            </span>
            <span style={{ fontSize: 11.5, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
              {dueCards > 0 ? `${dueCards} flashcards due` : 'Tip: Turn on Focus Audio above'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {missions.map(m => (
              <Link
                key={m.title}
                href={m.href}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: m.done ? '1px solid var(--ly-color-border-strong)' : '1px solid var(--ly-color-border-default)',
                  background: 'var(--ly-color-surface-inset)',
                  textDecoration: 'none',
                  color: 'var(--ly-color-text-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  opacity: m.done ? 0.65 : 1,
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 600, textDecoration: m.done ? 'line-through' : 'none' }}>
                  {m.title}
                </span>
                <span className="badge" style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 10.5 }}>
                  {m.done ? 'DONE' : m.xp}
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* 10 Integrated Flagship Studios Grid */}
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            FLAGSHIP STUDIOS ({STUDIOS.length} CONNECTED WORKSPACES)
          </div>
          <span style={{ fontSize: 12, color: 'var(--ly-color-text-muted)' }}>Press Ctrl+K anywhere to jump</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 250px), 1fr))', gap: 12 }}>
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

      {/* 12-Week Study Momentum Heatmap + Live Subject Mastery */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))', gap: 16 }}>
        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              12-WEEK STUDY MOMENTUM HEATMAP
            </div>
            <span style={{ fontFamily: 'var(--ly-font-family-mono)', fontSize: 11.5, color: 'var(--ly-color-text-muted)' }}>
              {mastery.focusMinutes}m focus · {mastery.coderRuns} runs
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {mastery.events.slice(0, 3).map(ev => (
                <div key={ev.id} style={{ fontSize: 12, color: 'var(--ly-color-text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  <strong style={{ color: 'var(--ly-color-text-primary)' }}>{ev.studio}:</strong> {ev.summary}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Personal Goals + Subject Mastery */}
        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
              TODAY&apos;S GOALS ({completedGoals}/{goals.length})
            </div>
            {subjectList.length > 0 && (
              <Link href="/practice" style={{ fontSize: 11.5, color: 'var(--ly-color-text-secondary)', textDecoration: 'underline' }}>
                {subjectList.length} Subjects Tracked
              </Link>
            )}
          </div>

          <form onSubmit={addGoal} style={{ display: 'flex', gap: 8 }}>
            <input
              className="input"
              style={{ flex: 1, padding: '8px 12px', fontSize: 13, borderRadius: 9 }}
              value={newGoal}
              onChange={e => setNewGoal(e.target.value)}
              placeholder="Write one focused promise for today..."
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
                  padding: '8px 11px',
                  borderRadius: 9,
                  border: '1px solid var(--ly-color-border-default)',
                  background: 'var(--ly-color-surface-inset)',
                }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: 9, cursor: 'pointer', flex: 1, fontSize: 13, textDecoration: g.done ? 'line-through' : 'none', opacity: g.done ? 0.55 : 1 }}>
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
      </div>

      {/* Study Focus Wallpapers (8) + Monochrome Themes (6) Strip */}
      <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            STUDY FOCUS WALLPAPERS (8 CALM ATMOSPHERES) &amp; 6 MONOCHROME THEMES
          </div>
          <Link href="/settings" style={{ fontSize: 11.5, color: 'var(--ly-color-text-secondary)', textDecoration: 'underline' }}>
            Adjust Intensity &amp; API Keys
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))', gap: 8 }}>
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
                    height: 44,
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

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 6 }}>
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
                  gap: 8,
                  padding: '7px 10px',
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
                <span style={{ fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{th.name}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
