'use client';

import React from 'react';
import Link from 'next/link';
import Icon from '../Icons';
import type { HomeSummaryResponse } from '../../lib/home/useHomeDashboard';

interface FocusDashboardProps {
  summary: HomeSummaryResponse | null;
  displayName: string;
  isGuest?: boolean;
  onSwitchToDetailed?: () => void;
}

export function FocusDashboard({
  summary,
  displayName,
  isGuest = false,
  onSwitchToDetailed,
}: FocusDashboardProps) {
  const streak = summary?.stats?.streak ?? 1;
  const xp = summary?.stats?.xp ?? 150;
  const mastery = summary?.stats?.mastery ?? 15;
  const nextTopic = summary?.next_action?.title || "Master Trigonometric Identities";
  const subjectName = "Class 10 Mathematics";
  const practiceUrl = `/practice?topic=${encodeURIComponent(nextTopic)}&autoStart=true`;

  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: '16px 12px 64px 12px' }}>
      {/* 1. Sleek Modern Header (Greeting + Streak + XP) */}
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          padding: '16px 20px',
          background: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: 16,
          marginBottom: 20,
        }}
      >
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0, color: '#f8fafc', letterSpacing: '-0.02em' }}>
            Assalamu Alaikum, {displayName} 👋
          </h1>
          <p style={{ margin: '4px 0 0 0', fontSize: 13, color: '#94a3b8' }}>
            Ready for your daily 15-minute academic milestone?
          </p>
        </div>

        {/* Gamification Badges */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div
            title="Daily Active Streak"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'rgba(245, 158, 11, 0.12)',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              color: '#fbbf24',
              padding: '6px 12px',
              borderRadius: 20,
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <span>🔥</span>
            <span>{streak} Days</span>
          </div>

          <div
            title="Total Knowledge XP"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'rgba(56, 189, 248, 0.12)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              color: '#38bdf8',
              padding: '6px 12px',
              borderRadius: 20,
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <span>⚡</span>
            <span>{xp} XP</span>
          </div>
        </div>
      </header>

      {/* 2. Hero Action Card (THE 1 PRIMARY ACTION) */}
      <section
        style={{
          background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.7) 0%, rgba(15, 23, 42, 0.9) 100%)',
          border: '1px solid rgba(56, 189, 248, 0.25)',
          boxShadow: '0 10px 30px -10px rgba(0, 0, 0, 0.5)',
          borderRadius: 20,
          padding: '24px 24px',
          marginBottom: 24,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: -40,
            right: -40,
            width: 140,
            height: 140,
            background: 'radial-gradient(circle, rgba(56, 189, 248, 0.15) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />

        <div style={{ display: 'inline-block', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 12, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12 }}>
          Target Milestone Today
        </div>

        <h2 style={{ fontSize: 24, fontWeight: 800, color: '#ffffff', margin: '0 0 6px 0', letterSpacing: '-0.02em' }}>
          {nextTopic}
        </h2>

        <p style={{ fontSize: 14, color: '#94a3b8', margin: '0 0 20px 0', lineHeight: 1.5 }}>
          {subjectName} · Core chapter proof, division lemma equations and board exam pattern practice.
        </p>

        {/* Progress Bar */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#cbd5e1', marginBottom: 6, fontWeight: 500 }}>
            <span>Chapter Completion</span>
            <span>{mastery}%</span>
          </div>
          <div style={{ width: '100%', height: 8, background: 'rgba(255, 255, 255, 0.1)', borderRadius: 99, overflow: 'hidden' }}>
            <div
              style={{
                width: `${Math.max(mastery, 15)}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #38bdf8 0%, #3b82f6 100%)',
                borderRadius: 99,
                transition: 'width 0.4s ease',
              }}
            />
          </div>
        </div>

        {/* Action Buttons (Duolingo Style Big Action) */}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link
            href="/curriculum"
            style={{
              flex: '1 1 200px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              background: '#2563eb',
              color: '#ffffff',
              padding: '14px 24px',
              borderRadius: 14,
              fontSize: 15,
              fontWeight: 700,
              textDecoration: 'none',
              boxShadow: '0 4px 14px rgba(37, 99, 235, 0.4)',
              transition: 'transform 0.15s ease, background 0.15s ease',
            }}
          >
            <span>Start Lesson</span>
            <Icon name="rocket" size={16} />
          </Link>

          <Link
            href={practiceUrl}
            style={{
              flex: '1 1 160px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              color: '#f8fafc',
              padding: '14px 20px',
              borderRadius: 14,
              fontSize: 14,
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            <span>Practice Quiz (5 MCQs)</span>
            <Icon name="check" size={15} />
          </Link>
        </div>
      </section>

      {/* 3. Daily 3-Step Clean Learning Journey Roadmap */}
      <section style={{ marginBottom: 28 }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9', margin: '0 0 14px 0' }}>
          Today's 3-Step Roadmap
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Step 1 */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '14px 16px',
              background: 'rgba(255, 255, 255, 0.02)',
              border: '1px solid rgba(255, 255, 255, 0.06)',
              borderRadius: 14,
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'rgba(34, 197, 94, 0.15)',
                color: '#4ade80',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 16,
              }}
            >
              ✓
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#f8fafc' }}>
                1. Concept Notes & Video Overview
              </div>
              <div style={{ fontSize: 12, color: '#64748b' }}>Completed · 12 min review</div>
            </div>
            <span style={{ fontSize: 12, color: '#4ade80', fontWeight: 600 }}>Done</span>
          </div>

          {/* Step 2 */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '14px 16px',
              background: 'rgba(56, 189, 248, 0.05)',
              border: '1px solid rgba(56, 189, 248, 0.2)',
              borderRadius: 14,
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'rgba(56, 189, 248, 0.15)',
                color: '#38bdf8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 14,
                fontWeight: 700,
              }}
            >
              2
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#f8fafc' }}>
                2. Adaptive 5-Question Sprint
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>Active · Tests step marking & proofs</div>
            </div>
            <Link
              href={practiceUrl}
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: '#38bdf8',
                textDecoration: 'none',
                padding: '6px 12px',
                background: 'rgba(56, 189, 248, 0.1)',
                borderRadius: 8,
              }}
            >
              Solve Now →
            </Link>
          </div>

          {/* Step 3 */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '14px 16px',
              background: 'rgba(255, 255, 255, 0.01)',
              border: '1px solid rgba(255, 255, 255, 0.04)',
              borderRadius: 14,
              opacity: 0.65,
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'rgba(255, 255, 255, 0.05)',
                color: '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 14,
              }}
            >
              🔒
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#cbd5e1' }}>
                3. Speed Recall & Weak Topic Hardening
              </div>
              <div style={{ fontSize: 12, color: '#64748b' }}>Unlocks after Step 2 completion</div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Subject Quick Launchers */}
      <section style={{ marginBottom: 32 }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9', margin: '0 0 12px 0' }}>
          Explore Academic Subjects
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
          <Link
            href="/curriculum"
            style={{
              padding: '14px',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.07)',
              borderRadius: 14,
              textDecoration: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <span style={{ fontSize: 20 }}>📐</span>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#f8fafc' }}>Mathematics</span>
            <span style={{ fontSize: 11, color: '#64748b' }}>Class 10 CBSE Standard</span>
          </Link>

          <Link
            href="/video-lectures"
            style={{
              padding: '14px',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.07)',
              borderRadius: 14,
              textDecoration: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <span style={{ fontSize: 20 }}>⚡</span>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#f8fafc' }}>Physics & Science</span>
            <span style={{ fontSize: 11, color: '#64748b' }}>16 Languages Video Library</span>
          </Link>

          <Link
            href="/tutor"
            style={{
              padding: '14px',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.07)',
              borderRadius: 14,
              textDecoration: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <span style={{ fontSize: 20 }}>🤖</span>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#f8fafc' }}>AI Academic Tutor</span>
            <span style={{ fontSize: 11, color: '#64748b' }}>Instant Doubt Solver</span>
          </Link>

          <Link
            href="/codex"
            style={{
              padding: '14px',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.07)',
              borderRadius: 14,
              textDecoration: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <span style={{ fontSize: 20 }}>💻</span>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#f8fafc' }}>Codex Studio</span>
            <span style={{ fontSize: 11, color: '#64748b' }}>Python & Web Sandbox</span>
          </Link>
        </div>
      </section>

      {/* 5. Minimal Toggle for Detailed Cockpit */}
      {onSwitchToDetailed && (
        <footer style={{ textAlign: 'center', paddingTop: 16 }}>
          <button
            type="button"
            onClick={onSwitchToDetailed}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#64748b',
              fontSize: 12,
              cursor: 'pointer',
              textDecoration: 'underline',
              padding: '6px 12px',
            }}
          >
            Looking for all 15 panels? Switch to Detailed Cockpit View
          </button>
        </footer>
      )}
    </div>
  );
}
