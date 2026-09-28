'use client';

import React from 'react';
import Link from 'next/link';

export function QuickActionsBar() {
  const actions = [
    { label: 'ℹ️ App Info (Md Ahmed)', href: '/app-info', icon: 'ℹ️' },
    { label: '100/100 Exam & MCQ Generator', href: '/exam-generator', icon: '🏆' },
    { label: 'Study Timer & Oral Recitation', href: '/study-timer', icon: '⏱️' },
    { label: 'AI Voice Help Agent', href: '/voice-agent', icon: '🎙️' },
    { label: 'AI Tutor & Multimodal', href: '/tutor', icon: '✨' },
    { label: 'Video Lectures', href: '/video-lectures', icon: '🎥' },
    { label: 'Global Learning OS', href: '/learning-os', icon: '🪐' },
    { label: 'Curricula (23 Boards)', href: '/curriculum', icon: '📚' },
    { label: 'Adaptive Practice', href: '/practice', icon: '🎯' },
    { label: 'Study Rooms', href: '/study-rooms', icon: '👥' },
    { label: 'Knowledge Graph', href: '/learning-graph', icon: '🌐' },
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
