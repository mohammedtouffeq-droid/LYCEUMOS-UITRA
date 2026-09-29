'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export default function ClassroomSuitePage() {
  const [filter, setFilter] = useState<'all' | 'teacher' | 'student' | 'gamified'>('all');

  const tools = [
    {
      id: 'lesson-planner',
      title: 'AI Lesson Plan Generator',
      tagline: 'Deep 5E Model, Bloom\'s Taxonomy, 3-Tier Differentiation & Printable Plans',
      badge: 'Teacher Superpower',
      badgeColor: '#10b981',
      icon: '📝',
      category: 'teacher',
      href: '/lesson-planner',
      gradient: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(5, 150, 105, 0.05) 100%)',
      borderColor: 'rgba(16, 185, 129, 0.35)',
      highlights: ['CBSE, ICSE, IB, Cambridge standards', '5E Pedagogical Model with Hook & Direct Instruction', 'Instant Markdown, Print & Slide Export'],
      status: 'Ready & Ultra-Fast'
    },
    {
      id: 'ai-slides',
      title: 'AI Slide & Presentation Generator',
      tagline: 'Instant PowerPoint-grade interactive lecture decks with speaker notes & themes',
      badge: 'Classroom Visuals',
      badgeColor: '#3b82f6',
      icon: '📊',
      category: 'teacher',
      href: '/ai-slides',
      gradient: 'linear-gradient(135deg, rgba(59, 130, 246, 0.2) 0%, rgba(37, 99, 235, 0.05) 100%)',
      borderColor: 'rgba(59, 130, 246, 0.35)',
      highlights: ['Interactive Full-Screen Slide Presenter', '4 Modern Aesthetic Themes (Cyber, Academic, Sunset, Arctic)', 'Live Formative Quiz & Speaker Notes embedded'],
      status: 'Interactive Deck Ready'
    },
    {
      id: 'live-quiz',
      title: 'Live Classroom Quiz Arena',
      tagline: 'Kahoot-killer with 6-digit game PIN, real-time sync, speed bonuses & live podium',
      badge: 'Live Multiplayer',
      badgeColor: '#f59e0b',
      icon: '⚡',
      category: 'gamified',
      href: '/live-quiz',
      gradient: 'linear-gradient(135deg, rgba(245, 158, 11, 0.2) 0%, rgba(217, 119, 6, 0.05) 100%)',
      borderColor: 'rgba(245, 158, 11, 0.35)',
      highlights: ['Join with PIN (LYC-xxx) without forced account creation', '4-Color Kahoot cards with 20s countdown timer', 'Dynamic Streak Multipliers & 3D Confetti Podium'],
      status: 'Live Real-Time Engine'
    },
    {
      id: 'class-chat',
      title: 'Safe Class Chat & Q&A',
      tagline: 'Teacher-moderated channels with AI Guardian filtering toxicity, profanity & PII',
      badge: 'Protected Space',
      badgeColor: '#8b5cf6',
      icon: '🛡️',
      category: 'student',
      href: '/class-chat',
      gradient: 'linear-gradient(135deg, rgba(139, 92, 246, 0.2) 0%, rgba(124, 58, 237, 0.05) 100%)',
      borderColor: 'rgba(139, 92, 246, 0.35)',
      highlights: ['#announcements, #doubts & #study-group channels', 'Automated AI quarantine for unsafe content', 'Teacher 1-click Approve/Reject moderation queue'],
      status: 'AI Guardian Active'
    },
    {
      id: 'snap-mark',
      title: 'Snap & Mark AI Grader',
      tagline: 'Upload answer sheet photo -> Instant multi-criterion rubric score & constructive tips',
      badge: 'Vision & Rubric',
      badgeColor: '#ec4899',
      icon: '📸',
      category: 'teacher',
      href: '/snap-mark',
      gradient: 'linear-gradient(135deg, rgba(236, 72, 153, 0.2) 0%, rgba(219, 39, 119, 0.05) 100%)',
      borderColor: 'rgba(236, 72, 153, 0.35)',
      highlights: ['Handwritten answer analysis & OCR extraction', '3-Part Rubric: Accuracy, Methodology & Presentation', 'Line-by-line feedback explaining lost marks'],
      status: 'AI Grader Online'
    },
    {
      id: 'family-digest',
      title: 'Family Digest & Parent Portal',
      tagline: 'Automated weekly mastery digest with dinner-table conversation prompts for parents',
      badge: 'Parent Engagement',
      badgeColor: '#06b6d4',
      icon: '👨‍👩‍👧',
      category: 'student',
      href: '/family-digest',
      gradient: 'linear-gradient(135deg, rgba(6, 182, 212, 0.2) 0%, rgba(8, 145, 178, 0.05) 100%)',
      borderColor: 'rgba(6, 182, 212, 0.35)',
      highlights: ['Weekly Mastery Index & study hours breakdown', '3 Dinner Table conversation starters', '1-Click WhatsApp & Email shareable report cards'],
      status: 'Weekly Digest Ready'
    },
    {
      id: 'learning-walls',
      title: 'Learning Walls & Showcase',
      tagline: 'Digital classroom bulletin board for student projects, hand-drawn diagrams & claps',
      badge: 'Creative Board',
      badgeColor: '#eab308',
      icon: '📌',
      category: 'student',
      href: '/learning-walls',
      gradient: 'linear-gradient(135deg, rgba(234, 179, 8, 0.2) 0%, rgba(202, 138, 4, 0.05) 100%)',
      borderColor: 'rgba(234, 179, 8, 0.35)',
      highlights: ['Pin project cards, discoveries and diagrams', 'Peer reactions (hearts, sparkles, rocket, claps)', 'Tag by subject: Biology, Quantum, Code, STEM'],
      status: 'Live Bulletin Board'
    },
    {
      id: 'arcade',
      title: 'Learning Arcade & Mini-Games',
      tagline: '4 lightning-fast educational reflex games: Formula Rush, Term Blitz & Trivia Cyclone',
      badge: 'Gamified Reflex',
      badgeColor: '#f97316',
      icon: '🕹️',
      category: 'gamified',
      href: '/arcade',
      gradient: 'linear-gradient(135deg, rgba(249, 115, 22, 0.2) 0%, rgba(234, 88, 12, 0.05) 100%)',
      borderColor: 'rgba(249, 115, 22, 0.35)',
      highlights: ['Playable Formula Rush with countdown reflex clock', 'Vocabulary & Scientific Term Blitz', 'XP & Gem rewards synced to student profile'],
      status: 'Playable Mini-Games'
    },
    {
      id: 'quiet-signal',
      title: 'Quiet Signal & Learning Reset',
      tagline: 'Tibetan singing bowls, visual attention waves & 4-7-8 breathing resets for focus',
      badge: 'Classroom Zen',
      badgeColor: '#14b8a6',
      icon: '🧘',
      category: 'teacher',
      href: '/quiet-signal',
      gradient: 'linear-gradient(135deg, rgba(20, 184, 166, 0.2) 0%, rgba(13, 148, 136, 0.05) 100%)',
      borderColor: 'rgba(20, 184, 166, 0.35)',
      highlights: ['Web Audio synthesizer: 432Hz singing bowl & 528Hz chimes', 'Visual \'Eyes On Me\' pulsing focus aura', '60s Guided 4-7-8 Breathing & Brain Gym resets'],
      status: 'Synthesizer Active'
    },
    {
      id: 'tiny-wins-garden',
      title: 'Tiny Wins Garden (Spaced Repetition)',
      tagline: 'SM-2 memory retention engine where watering cards grows seedlings into golden trees',
      badge: 'Spaced Memory',
      badgeColor: '#22c55e',
      icon: '🌱',
      category: 'gamified',
      href: '/tiny-wins-garden',
      gradient: 'linear-gradient(135deg, rgba(34, 197, 94, 0.2) 0%, rgba(22, 163, 74, 0.05) 100%)',
      borderColor: 'rgba(34, 197, 94, 0.35)',
      highlights: ['SuperMemo SM-2 memory curve algorithm', '5 Growth Stages: Seed -> Sprout -> Bud -> Flower -> Golden Tree', 'Daily review queue with watering animations'],
      status: 'SM-2 Engine Active'
    }
  ];

  const filteredTools = tools.filter(t => filter === 'all' || t.category === filter);

  return (
    <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '32px 20px', color: '#f8fafc' }}>
      {/* Top Banner */}
      <div style={{
        background: 'radial-gradient(ellipse at top, rgba(99, 102, 241, 0.25) 0%, rgba(15, 23, 42, 0.95) 70%)',
        border: '1px solid rgba(99, 102, 241, 0.35)',
        borderRadius: '24px',
        padding: '36px 28px',
        marginBottom: '32px',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', background: 'rgba(99, 102, 241, 0.15)', border: '1px solid rgba(99, 102, 241, 0.4)', borderRadius: '999px', fontSize: '13px', fontWeight: 600, color: '#a5b4fc', marginBottom: '16px' }}>
          <span>🌟</span> LYCEUM GLOBAL CLASSROOM SUITE • V23 SUPREMACY
        </div>
        <h1 style={{ fontSize: '36px', fontWeight: 800, margin: '0 0 12px 0', letterSpacing: '-0.02em', background: 'linear-gradient(135deg, #ffffff 0%, #cbd5e1 50%, #818cf8 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Classroom Powerhouse Suite
        </h1>
        <p style={{ fontSize: '16px', color: '#94a3b8', maxWidth: '780px', margin: '0 0 24px 0', lineHeight: 1.6 }}>
          Everything EdulabsAI has—re-engineered to be 10x faster, infinitely richer, and deeply integrated with real Gemini AI. From 5E lesson planning and Kahoot-killer live quizzes to SM-2 spaced repetition gardens.
        </p>

        {/* Filter Pills */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {[
            { id: 'all', label: 'All 10 Master Tools' },
            { id: 'teacher', label: '👩‍🏫 Teacher Tools' },
            { id: 'student', label: '🧑‍🎓 Student & Parent' },
            { id: 'gamified', label: '🎮 Gamified Learning' },
          ].map(f => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id as any)}
              style={{
                padding: '8px 18px',
                borderRadius: '12px',
                border: filter === f.id ? '1px solid #818cf8' : '1px solid rgba(255, 255, 255, 0.1)',
                background: filter === f.id ? 'rgba(99, 102, 241, 0.25)' : 'rgba(255, 255, 255, 0.05)',
                color: filter === f.id ? '#ffffff' : '#94a3b8',
                fontWeight: 600,
                fontSize: '13px',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Tools */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '20px' }}>
        {filteredTools.map(t => (
          <div
            key={t.id}
            style={{
              background: t.gradient,
              border: `1px solid ${t.borderColor}`,
              borderRadius: '20px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              transition: 'transform 0.2s, box-shadow 0.2s',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.25)',
              position: 'relative'
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <span style={{ fontSize: '32px' }}>{t.icon}</span>
                <span style={{
                  padding: '4px 10px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  background: 'rgba(0, 0, 0, 0.3)',
                  border: `1px solid ${t.badgeColor}`,
                  color: t.badgeColor
                }}>
                  {t.badge}
                </span>
              </div>

              <h2 style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 8px 0', color: '#ffffff' }}>
                {t.title}
              </h2>
              <p style={{ fontSize: '13px', color: '#94a3b8', margin: '0 0 16px 0', lineHeight: 1.5 }}>
                {t.tagline}
              </p>

              <div style={{ background: 'rgba(0, 0, 0, 0.25)', borderRadius: '12px', padding: '12px', marginBottom: '20px' }}>
                {t.highlights.map((h, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#cbd5e1', marginBottom: i === t.highlights.length - 1 ? 0 : '6px' }}>
                    <span style={{ color: t.badgeColor, fontSize: '14px' }}>✓</span>
                    <span>{h}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '12px', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
              <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 500 }}>
                ● {t.status}
              </span>
              <Link
                href={t.href}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 18px',
                  background: t.badgeColor,
                  color: '#ffffff',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: 700,
                  textDecoration: 'none',
                  boxShadow: `0 4px 14px ${t.badgeColor}40`
                }}
              >
                Launch Tool →
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
