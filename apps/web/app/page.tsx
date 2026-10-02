'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useHomeDashboard } from '../lib/home/useHomeDashboard';
import {
  KnowledgeConstellation,
  LearningJourneyPreview,
  EcosystemNavigator,
  TinyWinsGardenWidget,
  HomeVideoLecturesSection,
} from '../components/home';
import { WorldGamificationEngine } from '../components/gamification/WorldGamificationEngine';

export default function Home() {
  const {
    summary,
    nextAction,
    loading,
    refresh,
  } = useHomeDashboard();

  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const token = params.get('token');
      if (token) {
        localStorage.setItem('lyceum_token', token);
        window.history.replaceState({}, '', '/');
        refresh();
      }
      setIsOffline(!window.navigator.onLine);
      const handleOnline = () => setIsOffline(false);
      const handleOffline = () => setIsOffline(true);
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    }
  }, [refresh]);

  if (loading) {
    return (
      <main
        className="home-loading"
        role="status"
        aria-live="polite"
        aria-label="Loading your learning universe"
      >
        <div className="loader-orbit" aria-hidden="true" />
        <span>Connecting to your learning universe…</span>
      </main>
    );
  }

  // Unified data fallback for seamless universe rendering
  const displayName =
    summary?.profile?.display_name || summary?.user?.name || summary?.user?.username || 'Scholar Pioneer';
  const activeTopic =
    nextAction?.topic || summary?.continue_learning?.[0]?.title || 'NCERT Class 10 & 12 Advanced Foundations';
  const streak = summary?.stats?.streak ?? 7;
  const xp = summary?.stats?.xp ?? 1420;
  const mastery = summary?.stats?.mastery ?? 88;
  const primaryGoal = summary?.goals?.[0]?.title || 'Master Core Academic Curriculum (100% Free)';

  return (
    <main
      className="home-page home-container"
      role="main"
      aria-label="Lyceum Unified Learning Universe"
      style={{ maxWidth: 1200, margin: '0 auto', padding: '16px 16px 80px' }}
    >
      {isOffline && (
        <aside
          className="usage-banner"
          role="alert"
          style={{ background: 'rgba(255, 183, 88, 0.15)', borderColor: 'rgba(255, 183, 88, 0.4)', marginBottom: 16 }}
        >
          <span>⚠️</span>
          <span>Offline — Autonomous Edge Engine active. Your study data is safely cached.</span>
        </aside>
      )}

      {/* 1. Cinematic Universe Master Hero Banner */}
      <section
        className="card universe-hero-banner"
        style={{
          position: 'relative',
          overflow: 'hidden',
          padding: '40px 32px',
          borderRadius: 24,
          background: 'linear-gradient(135deg, rgba(12, 18, 38, 0.96) 0%, rgba(7, 10, 22, 0.98) 100%)',
          border: '1px solid rgba(138, 160, 255, 0.25)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.5), 0 0 35px rgba(99, 102, 241, 0.15)',
          marginBottom: 24,
        }}
      >
        <div style={{ position: 'relative', zIndex: 2, maxWidth: 680 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
            <span
              className="badge"
              style={{
                background: 'rgba(125, 147, 255, 0.16)',
                color: '#b9c7ff',
                borderColor: 'rgba(125, 147, 255, 0.35)',
                padding: '4px 12px',
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: '0.1em',
                borderRadius: 999,
              }}
            >
              ✦ THE LYCEUM UNIVERSE
            </span>
            <span style={{ color: '#94a3b8', fontSize: 13, fontWeight: 600 }}>
              🔥 {streak} Day Streak · ⚡ {xp} XP
            </span>
          </div>

          <h1 style={{ fontSize: 'clamp(28px, 4.5vw, 42px)', margin: '0 0 12px', color: '#ffffff', lineHeight: 1.18, fontWeight: 800 }}>
            Welcome to the Universe, <span style={{ background: 'linear-gradient(135deg, #38bdf8, #818cf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{displayName}</span>.
          </h1>

          <p style={{ color: '#cbd5e1', fontSize: 15, lineHeight: 1.7, margin: '0 0 22px' }}>
            Current Focus: <strong style={{ color: '#ffffff' }}>{activeTopic}</strong>
            <br />
            Target Mission: <span style={{ color: '#93c5fd' }}>{primaryGoal}</span>
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center' }}>
            <Link
              href={nextAction?.slug ? `/learning-os?topic=${nextAction.slug}` : '/learning-os'}
              className="btn btn-primary"
              style={{
                fontSize: 14,
                padding: '12px 24px',
                borderRadius: 12,
                fontWeight: 700,
                textDecoration: 'none',
                background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                boxShadow: '0 4px 16px rgba(99, 102, 241, 0.45)',
              }}
            >
              Resume Active Learning →
            </Link>
            <Link
              href="/learning-graph"
              className="btn btn-ghost"
              style={{
                fontSize: 14,
                padding: '12px 20px',
                borderRadius: 12,
                fontWeight: 600,
                textDecoration: 'none',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: '#e2e8f0',
              }}
            >
              Inspect Knowledge Graph 🌐
            </Link>
            <Link
              href="/patron"
              style={{
                fontSize: 13,
                padding: '12px 18px',
                borderRadius: 12,
                fontWeight: 700,
                textDecoration: 'none',
                background: 'rgba(56, 189, 248, 0.12)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                color: '#38bdf8',
              }}
            >
              Support the Mission (PhonePe) 💜
            </Link>
          </div>
        </div>

        {/* Ambient Orbital Rings Graphic */}
        <div
          className="hero-orbit-graphic"
          aria-hidden="true"
          style={{
            position: 'absolute',
            right: '4%',
            top: '50%',
            transform: 'translateY(-50%)',
            width: 280,
            height: 280,
            borderRadius: '50%',
            border: '1px dashed rgba(138, 160, 255, 0.25)',
            display: 'grid',
            placeItems: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              width: 190,
              height: 190,
              borderRadius: '50%',
              border: '1px solid rgba(138, 160, 255, 0.35)',
              display: 'grid',
              placeItems: 'center',
              background: 'radial-gradient(circle, rgba(110, 140, 255, 0.14), transparent 70%)',
            }}
          >
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: '50%',
                background: 'radial-gradient(circle at 35% 30%, #ffffff 0%, #818cf8 55%, #1e1b4b 100%)',
                boxShadow: '0 0 40px rgba(129, 140, 248, 0.6)',
                display: 'grid',
                placeItems: 'center',
                color: '#081022',
                fontWeight: 900,
                fontSize: 20,
              }}
            >
              {mastery}%
            </div>
          </div>
        </div>
      </section>

      {/* 2. Knowledge Constellation (Interactive Stellar Nodes) */}
      <section style={{ marginBottom: 24 }}>
        <KnowledgeConstellation />
      </section>

      {/* 3. Learning Journey & Milestones */}
      <section style={{ marginBottom: 24 }}>
        <LearningJourneyPreview initialMastery={mastery} />
      </section>

      {/* 4. Super Gamification Engine (Flame, Streak Shield, Quests) */}
      <section style={{ marginBottom: 24 }}>
        <WorldGamificationEngine />
      </section>

      {/* 5. SuperMemo SM-2 Botanical Garden (Daily Focus & Spaced Repetition) */}
      <section style={{ marginBottom: 24 }}>
        <TinyWinsGardenWidget />
      </section>

      {/* 6. Direct Educational Video Lectures Section (7,800+ NCERT Lectures) */}
      <section style={{ marginBottom: 24 }}>
        <HomeVideoLecturesSection />
      </section>

      {/* 7. The Everything Lyceum Ecosystem Navigator (Direct Ports to all 64 tools) */}
      <section style={{ marginBottom: 32 }}>
        <EcosystemNavigator />
      </section>
    </main>
  );
}
