'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';

const RESOURCE_DIRECTORY = [
  { title: 'World Syllabus & Textbook Atlas', category: 'Curriculum', desc: '33+ national & international boards with textbook breakdowns and offline packs.', href: '/curriculum' },
  { title: 'Open Faculty & Master Academy ($0)', category: 'Courses', desc: 'World-class independent teacher courses with 0% commission and portable .lyceum.json packs.', href: '/academy' },
  { title: 'Past Papers & 2027 Exam Predictor', category: 'Exams', desc: '2019–2025 board papers, timed clock, step-marking grading, and print/PDF export.', href: '/exams' },
  { title: 'Source Notebook & Audio Podcast', category: 'Cognitive', desc: 'Upload notes for cited briefs, two-host audio overviews, SM-2 cards, and grounded Q&A.', href: '/notebook' },
  { title: 'Handwritten Exam Paper Scanner', category: 'Exams', desc: 'Photo or typed step-marking diagnosis across CBSE, A-Level, AP, and IB rubrics.', href: '/scanner' },
  { title: 'AI Blurting & Blind-Map Graphs', category: 'Cognitive', desc: 'Closed-book blank-page gap analysis plus interactive masked SVG knowledge graphs.', href: '/blurting' },
  { title: 'Voice Socratic Oral Examiner', category: 'Cognitive', desc: 'Live microphone & spoken viva cross-examination with 4-axis rubric scoring.', href: '/oral-exam' },
  { title: '60fps Scientific Graphing & Calculus', category: 'STEM Labs', desc: 'Zero-eval multi-curve plotter with derivative overlay, tangents, integrals & value tables.', href: '/graphing' },
  { title: '60fps STEM Visual Simulations', category: 'STEM Labs', desc: 'Interactive Calculus limits, Fourier epicycles, Orbits, Waves, Projectiles & Logic Gates.', href: '/labs' },
  { title: 'CoderX Ultra 2.0 Engineering IDE', category: 'Engineering', desc: 'Syntax-highlighted workspace, CPython WebAssembly, AI diff review & 8 coding quests.', href: '/codex' },
  { title: 'SM-2 Anti-Burnout Flashcards', category: 'Memory', desc: 'True SM-2 spaced repetition with Catch-Up Shield, keyboard speed review & Anki CSV export.', href: '/flashcards' },
  { title: 'Multilingual Parent Transparency Hub', category: 'Family', desc: '6-language jargon-free weekly progress digests, 12-week streaks & WhatsApp-ready copy.', href: '/parent' },
];

export default function ResourcesPage() {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');

  const categories = ['All', 'Curriculum', 'Courses', 'Exams', 'Cognitive', 'STEM Labs', 'Engineering', 'Memory', 'Family'];
  const items = useMemo(() => {
    const query = q.trim().toLowerCase();
    return RESOURCE_DIRECTORY.filter(item => {
      if (cat !== 'All' && item.category !== cat) return false;
      if (!query) return true;
      return `${item.title} ${item.category} ${item.desc}`.toLowerCase().includes(query);
    });
  }, [q, cat]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <section className="card" style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
          LYCEUM PRO LEARNING LIBRARY · ALL WORKFLOWS UNIFIED
        </div>
        <h1 className="ly-serif" style={{ fontSize: 30, fontWeight: 500, margin: 0, lineHeight: 1.15 }}>
          Every Study Engine, Simulation &amp; Exam Studio in One Index.
        </h1>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            className="input"
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="Filter workflows, exams, labs, podcasts, flashcards..."
            aria-label="Search learning resources"
            style={{ maxWidth: 360 }}
          />
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {categories.map(c => (
              <button
                key={c}
                type="button"
                className={cat === c ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ padding: '5px 11px', fontSize: 11.5 }}
                onClick={() => setCat(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: 12 }}>
        {items.map(item => (
          <article key={item.href} className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 10.5, fontFamily: 'var(--ly-font-family-mono)', fontWeight: 700, color: 'var(--ly-color-text-muted)' }}>
              {item.category.toUpperCase()} · {item.href}
            </div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{item.title}</h3>
            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: 'var(--ly-color-text-secondary)', flex: 1 }}>
              {item.desc}
            </p>
            <Link className="btn btn-ghost" href={item.href} style={{ padding: '7px 12px', fontSize: 12, textDecoration: 'none', alignSelf: 'flex-start' }}>
              Launch Studio
            </Link>
          </article>
        ))}
      </section>
    </div>
  );
}
