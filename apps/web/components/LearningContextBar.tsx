'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  buildContextHref,
  LEARNING_CONTEXT_EVENT,
  loadLearningContext,
  loadStudentProfile,
  readContextFromUrl,
  saveLearningContext,
  type LearningContext,
} from '../lib/studentProfile';

interface LearningContextBarProps {
  currentModule: 'curriculum' | 'video-lectures' | 'tutor' | 'doubt-world' | 'study-rooms' | 'practice' | 'matrices';
  onContextReady?: (ctx: LearningContext) => void;
}

const CONNECTED_LINKS: Array<{
  id: LearningContextBarProps['currentModule'];
  label: string;
  href: string;
}> = [
  { id: 'matrices', label: 'Matrices Journey', href: '/learn/matrices' },
  { id: 'curriculum', label: 'Curriculum', href: '/curriculum' },
  { id: 'video-lectures', label: 'Lectures', href: '/video-lectures' },
  { id: 'tutor', label: 'Tutor', href: '/tutor' },
  { id: 'practice', label: 'Practice', href: '/practice' },
  { id: 'doubt-world', label: 'Doubts', href: '/doubt-world' },
  { id: 'study-rooms', label: 'Study Rooms', href: '/study-rooms' },
];

export default function LearningContextBar({ currentModule, onContextReady }: LearningContextBarProps) {
  const [ctx, setCtx] = useState<LearningContext | null>(null);

  useEffect(() => {
    const urlCtx = readContextFromUrl();
    let active = loadLearningContext();

    if (urlCtx) {
      active = saveLearningContext(urlCtx);
    } else if (!active) {
      const profile = loadStudentProfile();
      if (profile) {
        active = saveLearningContext({
          curriculumId: profile.curriculumId,
          curriculumLabel: `${profile.board} · ${profile.gradeOrYear}`,
          gradeOrYear: profile.gradeOrYear,
          subject: profile.difficultSubjects[0] || profile.subjects[0] || 'Mathematics',
          chapter:
            profile.curriculumId === 'ts-inter-mpc' &&
            (profile.difficultSubjects[0] || profile.subjects[0]) === 'Mathematics'
              ? 'Matrices'
              : '',
          language: profile.language,
        });
      }
    }

    setCtx(active);
    if (active && onContextReady) {
      onContextReady(active);
    }

    const onChange = () => {
      const updated = loadLearningContext();
      setCtx(updated);
    };
    window.addEventListener(LEARNING_CONTEXT_EVENT, onChange);
    return () => window.removeEventListener(LEARNING_CONTEXT_EVENT, onChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!ctx || (!ctx.subject && !ctx.curriculumLabel && !ctx.chapter)) {
    return null;
  }

  return (
    <section
      aria-label="Active learning context"
      data-testid="learning-context-bar"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        padding: '12px 16px',
        marginBottom: '16px',
        borderRadius: '12px',
        border: '1px solid var(--border)',
        background: 'var(--bg-elevated)',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', minWidth: 0 }}>
        <span
          style={{
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: 'var(--text-muted)',
          }}
        >
          Active Context
        </span>
        {ctx.curriculumLabel && (
          <span
            style={{
              fontSize: '12px',
              padding: '3px 9px',
              borderRadius: '999px',
              border: '1px solid var(--border)',
              color: 'var(--text-secondary)',
            }}
          >
            {ctx.curriculumLabel}
          </span>
        )}
        {ctx.subject && (
          <span
            style={{
              fontSize: '12px',
              fontWeight: 600,
              padding: '3px 9px',
              borderRadius: '999px',
              background: 'var(--bg-muted)',
              color: 'var(--text-primary)',
            }}
          >
            {ctx.subject}
            {ctx.chapter ? ` · ${ctx.chapter}` : ''}
          </span>
        )}
        {ctx.language && (
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{ctx.language}</span>
        )}
      </div>

      <nav aria-label="Switch learning module" style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {CONNECTED_LINKS.filter(item => item.id !== currentModule).map(item => (
          <Link
            key={item.id}
            href={buildContextHref(item.href, ctx)}
            style={{
              fontSize: '12px',
              fontWeight: 500,
              padding: '5px 10px',
              borderRadius: '8px',
              border: '1px solid var(--border)',
              color: 'var(--text-primary)',
              textDecoration: 'none',
              background: 'transparent',
            }}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </section>
  );
}
