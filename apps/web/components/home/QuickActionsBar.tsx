'use client';

import React from 'react';
import Link from 'next/link';

export function QuickActionsBar() {
  const actions = [
    { label: 'Learning OS', href: '/learning-os', icon: '🪐' },
    { label: 'Adaptive Practice', href: '/practice', icon: '✦' },
    { label: 'AI Tutor', href: '/tutor', icon: '💬' },
    { label: 'Curricula (23 Boards)', href: '/curriculum', icon: '📚' },
    { label: 'Exam Sprints', href: '/exam-sprint', icon: '⚡' },
    { label: 'Study Rooms', href: '/study-rooms', icon: '👥' },
    { label: 'Knowledge Graph', href: '/learning-graph', icon: '🕸️' },
  ];

  return (
    <nav
      className="home-section-landmark"
      aria-label="Direct Learning Shortcuts"
      style={{ overflow: 'hidden' }}
    >
      <div className="quick-actions-strip" role="list">
        {actions.map((act) => (
          <Link
            key={act.href}
            href={act.href}
            className="quick-action-pill"
            role="listitem"
            aria-label={`Navigate to ${act.label}`}
          >
            <span aria-hidden="true">{act.icon}</span>
            <span>{act.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
