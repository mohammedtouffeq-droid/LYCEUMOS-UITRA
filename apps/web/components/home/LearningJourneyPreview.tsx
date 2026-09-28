'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '../../lib/api';

interface JourneySkill {
  skill_key: string;
  label: string;
  mastery: number;
  attempts?: number;
}

interface JourneyData {
  overall_mastery?: number;
  skills?: JourneySkill[];
  due_reviews?: any[];
  misconceptions?: any[];
}

interface LearningJourneyPreviewProps {
  initialMastery?: number;
}

export function LearningJourneyPreview({ initialMastery = 0 }: LearningJourneyPreviewProps) {
  const [journey, setJourney] = useState<JourneyData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    async function fetchJourney() {
      try {
        setLoading(true);
        const data = await api<JourneyData>('/api/ai-tutor/pedagogy/memory/journey');
        if (active && data) {
          setJourney(data);
        }
      } catch {
        // Soft fallback without breaking Home
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchJourney();
    return () => {
      active = false;
    };
  }, []);

  const overallMastery = journey?.overall_mastery !== undefined
    ? Math.round(Number(journey.overall_mastery) * 100)
    : initialMastery;

  const skills = (journey?.skills || []).slice(0, 6);
  const dueCount = journey?.due_reviews?.length || 0;

  return (
    <section
      className="card journey-preview-card"
      aria-label="Learning Journey Milestones"
      role="region"
      style={{
        padding: '24px',
        background: 'linear-gradient(145deg, rgba(14, 20, 36, 0.9), rgba(8, 12, 22, 0.95))',
      }}
    >
      <div className="section-head" style={{ marginBottom: 16 }}>
        <div>
          <span className="eyebrow">MILESTONE TRACKER</span>
          <h3 style={{ margin: '4px 0 0', fontSize: 20 }}>Learning Journey & Retention</h3>
        </div>
        <Link
          href="/learning-journey"
          className="btn btn-ghost"
          style={{ fontSize: 12, padding: '6px 12px', textDecoration: 'none' }}
        >
          View Full Memory →
        </Link>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, marginBottom: 18 }}>
        <div className="metric-card card" style={{ padding: '12px 16px', background: 'rgba(255, 255, 255, 0.03)' }}>
          <small className="muted">Overall Mastery</small>
          <strong style={{ fontSize: 24, display: 'block', margin: '4px 0' }}>{overallMastery}%</strong>
          <span style={{ fontSize: 11, color: '#78e2b6' }}>Verified Evidence</span>
        </div>

        <div className="metric-card card" style={{ padding: '12px 16px', background: 'rgba(255, 255, 255, 0.03)' }}>
          <small className="muted">Skills Tracked</small>
          <strong style={{ fontSize: 24, display: 'block', margin: '4px 0' }}>
            {journey?.skills?.length || 0}
          </strong>
          <span style={{ fontSize: 11, color: '#9db2ff' }}>Curriculum Units</span>
        </div>

        <div className="metric-card card" style={{ padding: '12px 16px', background: 'rgba(255, 255, 255, 0.03)' }}>
          <small className="muted">Spaced Reviews</small>
          <strong style={{ fontSize: 24, display: 'block', margin: '4px 0' }}>{dueCount}</strong>
          <span style={{ fontSize: 11, color: dueCount > 0 ? '#ffb758' : 'var(--muted)' }}>
            {dueCount > 0 ? 'Window Active' : 'All Clear'}
          </span>
        </div>
      </div>

      {skills.length > 0 ? (
        <div className="skills-list" style={{ display: 'grid', gap: 8 }}>
          {skills.map(s => (
            <div
              key={s.skill_key}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 12px',
                borderRadius: 8,
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px solid rgba(255, 255, 255, 0.04)',
                fontSize: 13,
              }}
            >
              <span>{s.label}</span>
              <span className="badge" style={{ fontSize: 11 }}>
                {Math.round(Number(s.mastery) * 100)}%
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ padding: '14px', borderRadius: 8, background: 'rgba(255, 255, 255, 0.02)', textAlign: 'center' }}>
          <small className="muted">
            Micro-skills and retention memory calibrate automatically as you learn.
          </small>
        </div>
      )}
    </section>
  );
}
