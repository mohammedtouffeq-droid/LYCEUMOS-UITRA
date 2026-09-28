'use client';

import React from 'react';
import Link from 'next/link';
import type { HomeGoal } from '../../lib/home/useHomeDashboard';
import { useAnnounce } from '../../lib/accessibility/LiveRegion';

export interface GoalProgressCardProps {
  goals: HomeGoal[];
  masteryPercentage: number;
  onCompleteGoal?: (id: string | number) => Promise<boolean>;
}

export function GoalProgressCard({
  goals,
  masteryPercentage,
  onCompleteGoal,
}: GoalProgressCardProps) {
  const { announce } = useAnnounce();

  // Filter out any virtual starter-goal so we know if the user actually has a real goal set
  const realGoals = goals.filter((g) => g.id !== 'starter-goal');
  const hasRealGoals = realGoals.length > 0;

  const handleComplete = async (goalId: string | number, title: string) => {
    if (!onCompleteGoal) return;
    const ok = await onCompleteGoal(goalId);
    if (ok) {
      announce(`Goal completed: ${title}`, 'polite');
    }
  };

  const clampedMastery = Math.min(100, Math.max(0, masteryPercentage));

  return (
    <section
      className="dashboard-card card home-section-landmark"
      aria-label="Academic Target Goals"
      role="region"
    >
      <div className="section-head">
        <div>
          <span className="eyebrow">ACADEMIC TARGETS</span>
          <h3>Today's Goals</h3>
        </div>
        <Link href="/learning-os" className="text-link" aria-label="Manage targets in learning OS">
          Manage →
        </Link>
      </div>

      <div className="goal-meter" aria-label={`Curriculum mastery: ${clampedMastery}%`}>
        <strong>{clampedMastery}%</strong>
        <span>Curriculum Mastery Evidence</span>
        <div>
          <i style={{ width: `${Math.max(6, clampedMastery)}%` }} />
        </div>
      </div>

      <div className="stack-list" style={{ marginTop: 14 }}>
        {hasRealGoals ? (
          realGoals.map((g) => (
            <div
              className="mini-goal"
              key={String(g.id)}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 12px',
                borderRadius: '10px',
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid var(--line)',
              }}
            >
              <div>
                <b style={{ display: 'block', fontSize: 14 }}>{g.title}</b>
                <span className="muted" style={{ fontSize: 12 }}>
                  {g.target_date ? `Target: ${g.target_date}` : 'Active Target'}
                </span>
              </div>
              {onCompleteGoal && g.status !== 'completed' && (
                <button
                  type="button"
                  onClick={() => handleComplete(g.id, g.title)}
                  className="btn btn-ghost"
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  aria-label={`Mark goal ${g.title} as completed`}
                >
                  Complete ✓
                </button>
              )}
            </div>
          ))
        ) : (
          <div
            className="onboarding-goal-prompt"
            style={{
              padding: '16px',
              borderRadius: '12px',
              background: 'rgba(157, 178, 255, 0.08)',
              border: '1px dashed rgba(157, 178, 255, 0.3)',
              textAlign: 'center',
            }}
          >
            <p style={{ margin: '0 0 10px 0', fontSize: 13, color: '#c4d4ff' }}>
              Set your first academic target to focus your daily practice.
            </p>
            <Link
              href="/learning-os"
              className="btn btn-primary"
              style={{ padding: '6px 14px', fontSize: 12 }}
            >
              Configure Target
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
