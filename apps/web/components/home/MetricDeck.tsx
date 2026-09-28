'use client';

import React from 'react';

export interface MetricDeckProps {
  streak: number;
  xp: number;
  mastery: number;
  revisionDue: number;
}

export function MetricDeck({ streak, xp, mastery, revisionDue }: MetricDeckProps) {
  return (
    <section
      className="metric-grid home-section-landmark"
      aria-label="Academic Progress Overview"
      role="region"
    >
      <article className="metric-card card" aria-label={`Current streak: ${streak} days`}>
        <small>Current Streak</small>
        <strong>{streak} {streak === 1 ? 'day' : 'days'}</strong>
        <span>Active consistency</span>
      </article>

      <article className="metric-card card" aria-label={`Total earned XP: ${xp.toLocaleString()}`}>
        <small>Total XP</small>
        <strong>{xp.toLocaleString()}</strong>
        <span>Earned learning XP</span>
      </article>

      <article className="metric-card card" aria-label={`Mastery score: ${mastery}%`}>
        <small>Mastery Score</small>
        <strong>{mastery}%</strong>
        <span>Across evaluated topics</span>
      </article>

      <article className="metric-card card" aria-label={`Revisions due: ${revisionDue} items`}>
        <small>Revision Due</small>
        <strong>{revisionDue}</strong>
        <span>Items ready today</span>
      </article>
    </section>
  );
}
