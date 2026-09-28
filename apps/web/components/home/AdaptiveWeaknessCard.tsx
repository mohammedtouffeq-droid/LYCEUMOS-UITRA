'use client';

import React from 'react';
import Link from 'next/link';
import type { HomeWeakSubject } from '../../lib/home/useHomeDashboard';

export interface AdaptiveWeaknessCardProps {
  weakSubjects: HomeWeakSubject[];
}

export function AdaptiveWeaknessCard({ weakSubjects }: AdaptiveWeaknessCardProps) {
  const hasItems = weakSubjects && weakSubjects.length > 0;

  return (
    <section
      className="dashboard-card card home-section-landmark"
      aria-label="Adaptive Weakness Signals"
      role="region"
    >
      <div className="section-head">
        <div>
          <span className="eyebrow">ADAPTIVE SIGNALS</span>
          <h3>Focus & Weak Topics</h3>
        </div>
        <Link href="/practice" className="text-link" aria-label="Practice weak topics">
          Practice →
        </Link>
      </div>

      <div className="weak-list">
        {hasItems ? (
          weakSubjects.map((w, idx) => (
            <Link
              key={`${w.topic}-${idx}`}
              href={`/practice?topic=${encodeURIComponent(w.topic)}`}
              className="weak-row"
              style={{ textDecoration: 'none', color: 'inherit' }}
              aria-label={`Practice weak topic: ${w.topic}, mastery is ${w.mastery}%`}
            >
              <div>
                <b>{w.topic}</b>
                <small>{w.subject || 'Needs reinforcement'}</small>
              </div>
              <strong style={{ color: w.mastery < 50 ? '#ff8080' : '#ffd166' }}>
                {w.mastery}%
              </strong>
            </Link>
          ))
        ) : (
          <div className="empty-inline">
            <span>Answer practice questions to surface target areas for reinforcement.</span>
          </div>
        )}
      </div>
    </section>
  );
}
