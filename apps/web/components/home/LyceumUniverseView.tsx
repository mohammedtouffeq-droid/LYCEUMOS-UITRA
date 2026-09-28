'use client';

import React from 'react';
import Link from 'next/link';
import Icon from '../Icons';
import { KnowledgeConstellation } from './KnowledgeConstellation';
import { LearningJourneyPreview } from './LearningJourneyPreview';
import { EcosystemNavigator } from './EcosystemNavigator';
import type { HomeSummaryResponse } from '../../lib/home/useHomeDashboard';
import type { NextAction } from '../../lib/learning/useLearningLoop';

interface LyceumUniverseViewProps {
  summary: HomeSummaryResponse;
  nextAction: NextAction | null;
  displayName: string;
}

export function LyceumUniverseView({ summary, nextAction, displayName }: LyceumUniverseViewProps) {
  const activeTopic = nextAction?.topic || summary.continue_learning?.[0]?.title || 'Curriculum Pathway';
  const streak = summary.stats.streak;
  const xp = summary.stats.xp;
  const mastery = summary.stats.mastery;
  const primaryGoal = summary.goals?.[0]?.title || 'Master Core Academic Curriculum';

  return (
    <div className="lyceum-universe-layer" role="region" aria-label="Lyceum Universe View">
      {/* Cinematic Hero */}
      <section
        className="card universe-hero-banner"
        style={{
          position: 'relative',
          overflow: 'hidden',
          padding: '36px 32px',
          borderRadius: 24,
          background: 'linear-gradient(135deg, rgba(12, 18, 38, 0.95), rgba(7, 10, 20, 0.98))',
          border: '1px solid rgba(138, 160, 255, 0.22)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
          marginBottom: 20,
        }}
      >
        <div style={{ position: 'relative', zIndex: 2, maxWidth: 640 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <span
              className="badge"
              style={{
                background: 'rgba(125, 147, 255, 0.15)',
                color: '#b9c7ff',
                borderColor: 'rgba(125, 147, 255, 0.3)',
                padding: '4px 10px',
                fontSize: 11,
                letterSpacing: '0.08em',
              }}
            >
              YOUR LEARNING UNIVERSE
            </span>
            <span className="muted" style={{ fontSize: 12 }}>
              {streak} day streak · {xp} XP
            </span>
          </div>

          <h2 style={{ fontSize: 'clamp(26px, 4vw, 36px)', margin: '0 0 10px', color: '#fff', lineHeight: 1.2 }}>
            Welcome back, {displayName}.
          </h2>

          <p style={{ color: '#c4d2eb', fontSize: 15, lineHeight: 1.6, margin: '0 0 20px' }}>
            Current Focus: <strong style={{ color: '#fff' }}>{activeTopic}</strong>
            <br />
            Target Goal: <span style={{ color: '#9db2ff' }}>{primaryGoal}</span>
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <Link
              href={nextAction?.slug ? `/learning-os?topic=${nextAction.slug}` : '/learning-os'}
              className="btn btn-primary"
              style={{ fontSize: 14, padding: '10px 20px', textDecoration: 'none' }}
            >
              Resume Active Learning →
            </Link>
            <Link
              href="/learning-graph"
              className="btn btn-ghost"
              style={{ fontSize: 14, padding: '10px 18px', textDecoration: 'none' }}
            >
              Inspect Knowledge Graph
            </Link>
          </div>
        </div>

        {/* Ambient Orbital Graphics */}
        <div
          className="hero-orbit-graphic"
          aria-hidden="true"
          style={{
            position: 'absolute',
            right: '5%',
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
              width: 180,
              height: 180,
              borderRadius: '50%',
              border: '1px solid rgba(138, 160, 255, 0.35)',
              display: 'grid',
              placeItems: 'center',
              background: 'radial-gradient(circle, rgba(110, 140, 255, 0.12), transparent 70%)',
            }}
          >
            <div
              style={{
                width: 70,
                height: 70,
                borderRadius: '50%',
                background: 'radial-gradient(circle at 35% 30%, #fff 0%, #819bff 50%, #1a2550 100%)',
                boxShadow: '0 0 35px rgba(125, 153, 255, 0.5)',
                display: 'grid',
                placeItems: 'center',
                color: '#081022',
                fontWeight: 900,
                fontSize: 18,
              }}
            >
              {mastery}%
            </div>
          </div>
        </div>
      </section>

      {/* Visual Knowledge Constellation Preview */}
      <KnowledgeConstellation />

      {/* Learning Journey & Memory Milestones */}
      <div style={{ marginTop: 20 }}>
        <LearningJourneyPreview initialMastery={mastery} />
      </div>

      {/* Everything Lyceum Ecosystem Navigator */}
      <EcosystemNavigator />
    </div>
  );
}
