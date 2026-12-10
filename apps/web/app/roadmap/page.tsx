'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { logStudyActivity } from '../../lib/masteryStore';
import { downloadTextFile } from '../../lib/workspaceBackup';

export interface RoadmapStep {
  id: string;
  phase: string;
  title: string;
  objective: string;
  estMinutes: number;
  actionLabel: string;
  actionHref: string;
  done: boolean;
}

export interface StudyRoadmap {
  id: string;
  title: string;
  subtitle: string;
  duration: string;
  steps: RoadmapStep[];
}

const ROADMAP_KEY = 'lyceum_active_roadmap_v29';

const CURATED_ROADMAPS: StudyRoadmap[] = [
  {
    id: 'physics-mastery',
    title: 'Physics Board & JEE Mastery',
    subtitle: 'Build unshakeable first-principles intuition from Kinematics and Newton Laws to Thermodynamics and Orbits.',
    duration: '14-Day Intensive',
    steps: [
      {
        id: 'pm-1',
        phase: 'STAGE 01 · MOTION',
        title: 'Projectile Kinematics & Parabolic Flight',
        objective: 'Manipulate launch speed, angle, and planetary gravity live to internalize T, H, and Range R.',
        estMinutes: 20,
        actionLabel: 'Launch Projectile Lab',
        actionHref: '/labs',
        done: false,
      },
      {
        id: 'pm-2',
        phase: 'STAGE 02 · DYNAMICS',
        title: 'Newton Laws, Friction & Free Body Diagrams',
        objective: 'Walk through exact derivations and solve inclined-plane friction numericals with AI Tutor.',
        estMinutes: 25,
        actionLabel: 'Study with AI Tutor',
        actionHref: '/tutor?q=Explain%20Newton%20Laws%20of%20Motion%20with%20a%20worked%20friction%20example',
        done: false,
      },
      {
        id: 'pm-3',
        phase: 'STAGE 03 · LECTURE',
        title: 'Verified Physics Chapter Masterclass',
        objective: 'Watch a curated Physics lecture with split-screen timestamped study notes.',
        estMinutes: 30,
        actionLabel: 'Open Video Cinema',
        actionHref: '/video-lectures?q=physics',
        done: false,
      },
      {
        id: 'pm-4',
        phase: 'STAGE 04 · THERMODYNAMICS',
        title: 'Entropy, Ideal Gas Processes & Carnot Efficiency',
        objective: 'Master First and Second Laws plus isothermal vs adiabatic work equations.',
        estMinutes: 20,
        actionLabel: 'Derive with AI Tutor',
        actionHref: '/tutor?q=Explain%20Laws%20of%20Thermodynamics%20and%20Carnot%20efficiency',
        done: false,
      },
      {
        id: 'pm-5',
        phase: 'STAGE 05 · EXAM PROOF',
        title: 'Physics Diagnostic Drill & Mistake Capture',
        objective: 'Score 85%+ across Foundation, Standard, and Olympiad Physics questions and save misses to Flashcards.',
        estMinutes: 20,
        actionLabel: 'Take Physics Practice',
        actionHref: '/practice?subject=Physics',
        done: false,
      },
    ],
  },
  {
    id: 'python-dsa',
    title: 'Python & Algorithms Engineer',
    subtitle: 'Go from writing clean functions to mastering Big-O complexity, Binary Search, Dynamic Programming, and Graph Search.',
    duration: '21-Day Builder Track',
    steps: [
      {
        id: 'py-1',
        phase: 'STAGE 01 · COMPLEXITY',
        title: 'Asymptotic Big-O & Binary Search Intuition',
        objective: 'Understand why halving a sorted array achieves O(log N) and inspect clean Python implementation.',
        estMinutes: 20,
        actionLabel: 'Study with AI Tutor',
        actionHref: '/tutor?q=Explain%20Big-O%20complexity%20and%20Binary%20Search%20in%20Python',
        done: false,
      },
      {
        id: 'py-2',
        phase: 'STAGE 02 · BUILD',
        title: 'Solve Auto-Graded Coding Quests in CoderX',
        objective: 'Complete Binary Search, Two Sum, and Prime Sieve with 100% automated test pass in CoderX Ultra.',
        estMinutes: 35,
        actionLabel: 'Open CoderX Challenges',
        actionHref: '/codex',
        done: false,
      },
      {
        id: 'py-3',
        phase: 'STAGE 03 · GRAPHS & AI',
        title: 'A* Pathfinding & Perceptron Gradient Descent',
        objective: 'Run and modify the A* Maze Visualizer and Neural Perceptron Trainer inside CoderX.',
        estMinutes: 25,
        actionLabel: 'Launch CoderX Templates',
        actionHref: '/codex',
        done: false,
      },
      {
        id: 'py-4',
        phase: 'STAGE 04 · DYNAMIC PROGRAMMING',
        title: 'Memoization vs Bottom-Up Tabulation',
        objective: 'Master optimal substructure, overlapping subproblems, and O(1) space DP optimization.',
        estMinutes: 25,
        actionLabel: 'Study DP Framework',
        actionHref: '/tutor?q=Explain%20Dynamic%20Programming%20memoization%20and%20tabulation',
        done: false,
      },
      {
        id: 'py-5',
        phase: 'STAGE 05 · CERTIFICATION',
        title: 'Computer Science & Systems Assessment',
        objective: 'Verify mastery across Data Structures, Sorting, SQL B-Trees, HTTP, and Security.',
        estMinutes: 20,
        actionLabel: 'Take CS Practice',
        actionHref: '/practice?subject=Computer%20Science',
        done: false,
      },
    ],
  },
  {
    id: 'calculus-intuition',
    title: 'Calculus & Linear Algebra Visual Mastery',
    subtitle: 'See derivatives, Riemann integrals, Fourier harmonics, and matrices move in 60fps instead of memorizing blindly.',
    duration: '14-Day Visual Track',
    steps: [
      {
        id: 'ca-1',
        phase: 'STAGE 01 · LIMITS',
        title: 'Watch Secant Converge to Instantaneous Tangent',
        objective: 'Drag h toward 0 in STEM Visual Labs and compute exact derivative error live.',
        estMinutes: 20,
        actionLabel: 'Open Calculus Lab',
        actionHref: '/labs',
        done: false,
      },
      {
        id: 'ca-2',
        phase: 'STAGE 02 · RULES',
        title: 'Master Chain Rule & Integration by Parts',
        objective: 'Review the complete differentiation & integration toolkit with worked step-by-step proofs.',
        estMinutes: 25,
        actionLabel: 'Study Calculus Proofs',
        actionHref: '/tutor?q=Explain%20Derivatives%20and%20Chain%20Rule%20with%20worked%20examples',
        done: false,
      },
      {
        id: 'ca-3',
        phase: 'STAGE 03 · FOURIER',
        title: 'Fourier Epicycles & Signal Harmonics',
        objective: 'Watch rotating circular vectors synthesize crisp square and triangle waves at 60fps.',
        estMinutes: 20,
        actionLabel: 'Launch Fourier Lab',
        actionHref: '/labs',
        done: false,
      },
      {
        id: 'ca-4',
        phase: 'STAGE 04 · LINEAR ALGEBRA',
        title: 'Determinants, 3D Rotation Matrices & Eigenvalues',
        objective: 'Explore geometric matrix scaling and test the live 3D Polyhedron Matrix Engine in CoderX.',
        estMinutes: 25,
        actionLabel: 'Study Linear Algebra',
        actionHref: '/tutor?q=Explain%20Matrices%20Determinants%20and%20Eigenvalues%20geometrically',
        done: false,
      },
      {
        id: 'ca-5',
        phase: 'STAGE 05 · EXAM CHECK',
        title: 'Calculus & Linear Algebra Diagnostic',
        objective: 'Pass limits, chain rule, definite integrals, and matrix eigenvalue questions.',
        estMinutes: 20,
        actionLabel: 'Start Practice Quiz',
        actionHref: '/practice?subject=Calculus%20%26%20Linear%20Algebra',
        done: false,
      },
    ],
  },
  {
    id: 'chemistry-core',
    title: 'Chemistry Core & Reactions Blueprint',
    subtitle: 'Master chemical bonding, stoichiometry, pH equilibria, redox mechanics, and thermodynamics.',
    duration: '10-Day Sprint',
    steps: [
      {
        id: 'ch-1',
        phase: 'STAGE 01 · BONDING',
        title: 'Ionic vs Covalent Bonds & VSEPR Geometry',
        objective: 'Understand electron sharing, molecular polarity, and 3D tetrahedral geometry.',
        estMinutes: 20,
        actionLabel: 'Study with AI Tutor',
        actionHref: '/tutor?q=Explain%20Chemical%20Bonding%20Stoichiometry%20and%20Acid%20Base%20pH',
        done: false,
      },
      {
        id: 'ch-2',
        phase: 'STAGE 02 · LECTURE',
        title: 'Curated Chemistry Masterclass + Split Notes',
        objective: 'Watch verified board chemistry classes and capture formulas into your note vault.',
        estMinutes: 30,
        actionLabel: 'Watch Chemistry Lectures',
        actionHref: '/video-lectures?q=chemistry',
        done: false,
      },
      {
        id: 'ch-3',
        phase: 'STAGE 03 · RECALL',
        title: 'Spaced Repetition Formula Lock-In',
        objective: 'Lock Ideal Gas Law, molarity, and redox rules into SM-2 Flashcards.',
        estMinutes: 15,
        actionLabel: 'Open SM-2 Flashcards',
        actionHref: '/flashcards',
        done: false,
      },
      {
        id: 'ch-4',
        phase: 'STAGE 04 · DIAGNOSTIC',
        title: 'Chemistry Exam Readiness Quiz',
        objective: 'Test equilibrium shifts, Gibbs spontaneity, and stoichiometry calculations.',
        estMinutes: 20,
        actionLabel: 'Take Chemistry Practice',
        actionHref: '/practice?subject=Chemistry',
        done: false,
      },
    ],
  },
];

function buildCustomRoadmap(goal: string, days: string): StudyRoadmap {
  const cleanGoal = goal.trim();
  const q = encodeURIComponent(cleanGoal);
  return {
    id: `custom_${Date.now()}`,
    title: cleanGoal,
    subtitle: `Custom structured mastery plan designed to take you from core principles to exam-ready confidence in ${days}.`,
    duration: days,
    steps: [
      {
        id: `cs1_${Date.now()}`,
        phase: 'STAGE 01 · FIRST PRINCIPLES',
        title: `Core Mental Model & Definitions of ${cleanGoal}`,
        objective: 'Build a crisp conceptual map, key equations, and boundary conditions before solving problems.',
        estMinutes: 20,
        actionLabel: 'Study with AI Tutor',
        actionHref: `/tutor?q=${encodeURIComponent(`Teach me the first principles, core definitions, and key formulas of ${cleanGoal}`)}`,
        done: false,
      },
      {
        id: `cs2_${Date.now()}`,
        phase: 'STAGE 02 · CURATED LECTURE',
        title: `Watch Verified Lecture on ${cleanGoal}`,
        objective: 'Watch an instructor walkthrough and write timestamped summary notes in Split-Screen Cinema.',
        estMinutes: 30,
        actionLabel: 'Find Video Lectures',
        actionHref: `/video-lectures?q=${q}`,
        done: false,
      },
      {
        id: `cs3_${Date.now()}`,
        phase: 'STAGE 03 · VISUAL DIAGRAM',
        title: `Sketch Concept Architecture on Vector Whiteboard`,
        objective: 'Map out cause-and-effect arrows, equations, and system relationships visually from memory.',
        estMinutes: 15,
        actionLabel: 'Open Whiteboard Studio',
        actionHref: '/studio',
        done: false,
      },
      {
        id: `cs4_${Date.now()}`,
        phase: 'STAGE 04 · FEYNMAN TEACH-BACK',
        title: `Prove Mastery via Feynman Teach-Back`,
        objective: 'Explain the concept in your own words without notes and have AI Tutor grade your intuition.',
        estMinutes: 15,
        actionLabel: 'Launch Feynman Mode',
        actionHref: `/tutor?mode=feynman&topic=${q}`,
        done: false,
      },
      {
        id: `cs5_${Date.now()}`,
        phase: 'STAGE 05 · TIMED ASSESSMENT',
        title: `Generate Custom Quiz & Lock Flashcards`,
        objective: 'Run an AI-generated quiz on this exact topic and save any weak spots to SM-2 Flashcards.',
        estMinutes: 20,
        actionLabel: 'Generate Topic Quiz',
        actionHref: `/practice?topic=${q}`,
        done: false,
      },
    ],
  };
}

export default function StudyRoadmapPage() {
  const [roadmap, setRoadmap] = useState<StudyRoadmap>(CURATED_ROADMAPS[0]);
  const [goalInput, setGoalInput] = useState('');
  const [daysInput, setDaysInput] = useState('14 Days');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(ROADMAP_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.id && Array.isArray(parsed?.steps) && parsed.steps.length > 0) {
          setRoadmap(parsed);
        }
      }
    } catch {}
  }, []);

  function persist(next: StudyRoadmap) {
    setRoadmap(next);
    try {
      localStorage.setItem(ROADMAP_KEY, JSON.stringify(next));
    } catch {}
  }

  function toggleStep(stepId: string) {
    const nextSteps = roadmap.steps.map(s => (s.id === stepId ? { ...s, done: !s.done } : s));
    const toggled = nextSteps.find(s => s.id === stepId);
    if (toggled?.done) {
      logStudyActivity('AI Tutor', `Completed roadmap step: ${toggled.title.slice(0, 34)}`, 2);
    }
    persist({ ...roadmap, steps: nextSteps });
  }

  function generatePersonalPlan(e: React.FormEvent) {
    e.preventDefault();
    if (!goalInput.trim()) return;
    const built = buildCustomRoadmap(goalInput, daysInput);
    persist(built);
    logStudyActivity('AI Tutor', `Created roadmap: ${built.title.slice(0, 34)}`, 2);
    setGoalInput('');
    setSavedNotice('Personal mastery roadmap activated and synced to Command Home.');
    setTimeout(() => setSavedNotice(''), 2600);
  }

  const doneCount = roadmap.steps.filter(s => s.done).length;
  const pct = roadmap.steps.length ? Math.round((doneCount / roadmap.steps.length) * 100) : 0;
  const totalMins = roadmap.steps.reduce((acc, s) => acc + s.estMinutes, 0);
  const estDays = Math.max(1, Number((roadmap.duration.match(/\d+/) || ['14'])[0]));
  const dailyPaceMins = Math.max(15, Math.ceil(totalMins / estDays));

  function exportRoadmapMarkdown() {
    const md = [
      `# ${roadmap.title}`,
      `**Timeframe:** ${roadmap.duration} · **Estimated Total:** ${totalMins} min (~${dailyPaceMins} min/day)`,
      '',
      roadmap.subtitle,
      '',
      '## Mastery Milestones',
      ...roadmap.steps.map(
        (s, idx) => `- [${s.done ? 'x' : ' '}] **${idx + 1}. ${s.title}** (${s.phase} · ~${s.estMinutes} min) — ${s.objective}`
      ),
    ].join('\n');
    downloadTextFile(`${roadmap.id}-roadmap.md`, md, 'text/markdown;charset=utf-8');
    setSavedNotice('Exported executable Markdown study checklist.');
  }

  return (
    <div style={{ maxWidth: 1040, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Editorial Hero + Custom Goal Builder */}
      <section className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
            PERSONAL MASTERY ARCHITECT · ZERO OVERWHELM
          </div>
          <h2 className="ly-editorial" style={{ fontSize: 'clamp(28px, 3.6vw, 40px)', margin: '6px 0 6px', lineHeight: 1.1 }}>
            Turn any ambition into a clear, step-by-step path.
          </h2>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--ly-color-text-secondary)', maxWidth: 680, lineHeight: 1.6 }}>
            Enter any board chapter, competitive exam, or engineering skill. Lyceum builds an executable milestone roadmap connected directly to interactive Labs, Lectures, Tutor, CoderX, and Practice.
          </p>
        </div>

        <form onSubmit={generatePersonalPlan} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            className="input"
            value={goalInput}
            onChange={e => setGoalInput(e.target.value)}
            placeholder="What do you want to master? (e.g. Class 12 Electrostatics, Python DSA, Trigonometry)..."
            style={{ flex: 1, minWidth: 260, padding: '10px 14px', fontSize: 13.5, borderRadius: 10 }}
          />
          <select
            aria-label="Target timeframe"
            className="select"
            value={daysInput}
            onChange={e => setDaysInput(e.target.value)}
            style={{ padding: '10px 12px', fontSize: 13, borderRadius: 10 }}
          >
            <option value="7-Day Sprint">7-Day Sprint</option>
            <option value="14 Days">14 Days</option>
            <option value="21 Days">21 Days</option>
            <option value="30-Day Mastery">30-Day Mastery</option>
          </select>
          <button type="submit" className="btn btn-primary" style={{ padding: '10px 18px', fontSize: 13 }}>
            Build My Roadmap
          </button>
        </form>

        {savedNotice && <div style={{ fontSize: 12.5, color: 'var(--ly-color-text-secondary)' }}>{savedNotice}</div>}

        {/* Curated Flagship Tracks */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)', marginRight: 4 }}>
            Flagship Tracks:
          </span>
          {CURATED_ROADMAPS.map(tr => (
            <button
              key={tr.id}
              type="button"
              className={roadmap.id === tr.id ? 'btn btn-primary' : 'btn btn-ghost'}
              style={{ padding: '5px 12px', fontSize: 12 }}
              onClick={() => persist(tr)}
            >
              {tr.title}
            </button>
          ))}
        </div>
      </section>

      {/* Active Roadmap Progress Card */}
      <section className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
          <div style={{ maxWidth: 680 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 11, fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
              <span>ACTIVE ROADMAP</span>
              <span>·</span>
              <span>{roadmap.duration.toUpperCase()}</span>
              <span>·</span>
              <span>~{totalMins} MIN TOTAL</span>
              <span>·</span>
              <span>PACE ~{dailyPaceMins} MIN/DAY</span>
            </div>
            <h3 style={{ fontSize: 22, fontWeight: 700, margin: '6px 0 4px' }}>{roadmap.title}</h3>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ly-color-text-secondary)', lineHeight: 1.55 }}>{roadmap.subtitle}</p>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
              <button type="button" className="btn btn-ghost" style={{ padding: '5px 11px', fontSize: 11.5 }} onClick={exportRoadmapMarkdown}>
                Export Checklist (.md)
              </button>
              <Link href="/blurting" className="btn btn-ghost" style={{ padding: '5px 11px', fontSize: 11.5, textDecoration: 'none' }}>
                Blurt Recall Test
              </Link>
              <Link href="/oral-exam" className="btn btn-ghost" style={{ padding: '5px 11px', fontSize: 11.5, textDecoration: 'none' }}>
                Oral Defense Check
              </Link>
            </div>
          </div>
          <div style={{ textAlign: 'right', minWidth: 130 }}>
            <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'var(--ly-font-family-mono)' }}>{pct}%</div>
            <div style={{ fontSize: 11.5, color: 'var(--ly-color-text-muted)' }}>
              {doneCount} of {roadmap.steps.length} complete
            </div>
          </div>
        </div>

        <div style={{ height: 6, borderRadius: 999, background: 'var(--ly-color-surface-inset)', overflow: 'hidden' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: 'var(--ly-color-primary-base)', transition: 'width 0.25s ease' }} />
        </div>

        {/* Interactive Milestone Timeline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {roadmap.steps.map((step, index) => (
            <div
              key={step.id}
              style={{
                padding: '16px 18px',
                borderRadius: 12,
                border: step.done ? '1px solid var(--ly-color-border-strong)' : '1px solid var(--ly-color-border-default)',
                background: 'var(--ly-color-surface-inset)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
                flexWrap: 'wrap',
                opacity: step.done ? 0.72 : 1,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, flex: 1, minWidth: 240 }}>
                <input
                  type="checkbox"
                  checked={step.done}
                  onChange={() => toggleStep(step.id)}
                  aria-label={`Mark ${step.title} complete`}
                  style={{ width: 18, height: 18, marginTop: 4, cursor: 'pointer' }}
                />
                <div>
                  <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', fontFamily: 'var(--ly-font-family-mono)', color: 'var(--ly-color-text-muted)' }}>
                    {step.phase} · ~{step.estMinutes} MIN
                  </div>
                  <div
                    style={{
                      fontSize: 15.5,
                      fontWeight: 700,
                      marginTop: 3,
                      textDecoration: step.done ? 'line-through' : 'none',
                    }}
                  >
                    {index + 1}. {step.title}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--ly-color-text-secondary)', marginTop: 3, lineHeight: 1.5 }}>
                    {step.objective}
                  </div>
                </div>
              </div>

              <Link
                href={step.actionHref}
                className={step.done ? 'btn btn-ghost' : 'btn btn-primary'}
                style={{ padding: '8px 15px', fontSize: 12.5, whiteSpace: 'nowrap' }}
              >
                {step.actionLabel}
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
