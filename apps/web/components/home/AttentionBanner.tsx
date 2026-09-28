'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Icon from '../Icons';

interface AttentionBannerProps {
  revisionDue?: number;
  weakSubjects?: Array<{ topic: string; mastery?: number }>;
  upcomingExams?: Array<{ id: number; title: string }>;
}

export function AttentionBanner({ revisionDue = 0, weakSubjects = [], upcomingExams = [] }: AttentionBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  // Determine highest priority item
  let priorityItem: {
    type: 'revision' | 'exam' | 'weakness';
    badge: string;
    title: string;
    description: string;
    actionLabel: string;
    actionHref: string;
  } | null = null;

  if (upcomingExams.length > 0) {
    const exam = upcomingExams[0];
    priorityItem = {
      type: 'exam',
      badge: 'ASSESSMENT COMING',
      title: `Upcoming: ${exam.title}`,
      description: 'Scheduled assessment detected. Run a practice sprint to verify your readiness.',
      actionLabel: 'Open Exam Sprint →',
      actionHref: '/exam-sprint',
    };
  } else if (revisionDue > 0) {
    priorityItem = {
      type: 'revision',
      badge: 'RETENTION WINDOW',
      title: `${revisionDue} concept${revisionDue > 1 ? 's' : ''} due for spaced review`,
      description: 'Reviewing before decay compounds your long-term memory retention.',
      actionLabel: 'Review Now →',
      actionHref: '/practice',
    };
  } else if (weakSubjects.length > 0) {
    const weak = weakSubjects[0];
    priorityItem = {
      type: 'weakness',
      badge: 'STRENGTHEN TARGET',
      title: `Reinforce: ${weak.topic}`,
      description: `Current verified mastery is ${weak.mastery ?? 50}%. Targeted questions will bridge this gap.`,
      actionLabel: 'Practice Weak Topic →',
      actionHref: '/practice',
    };
  }

  if (!priorityItem) return null;

  return (
    <aside
      className="attention-banner card"
      role="region"
      aria-label="Priority Learning Attention"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12,
        padding: '12px 18px',
        marginBottom: 16,
        background: 'linear-gradient(135deg, rgba(255, 183, 88, 0.12), rgba(12, 18, 30, 0.85))',
        borderColor: 'rgba(255, 183, 88, 0.35)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 260, flex: 1 }}>
        <span
          className="badge"
          style={{
            background: 'rgba(255, 183, 88, 0.2)',
            color: '#ffc97a',
            borderColor: 'rgba(255, 183, 88, 0.4)',
            fontSize: 10,
            whiteSpace: 'nowrap',
          }}
        >
          {priorityItem.badge}
        </span>
        <div>
          <strong style={{ display: 'block', fontSize: 14, color: '#fff' }}>
            {priorityItem.title}
          </strong>
          <small className="muted" style={{ fontSize: 12 }}>
            {priorityItem.description}
          </small>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Link
          href={priorityItem.actionHref}
          className="btn btn-primary"
          style={{ padding: '7px 14px', fontSize: 13, textDecoration: 'none' }}
        >
          {priorityItem.actionLabel}
        </Link>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="btn btn-ghost"
          aria-label="Dismiss attention item"
          title="Dismiss"
          style={{ padding: '6px 10px', fontSize: 12 }}
        >
          <Icon name="close" size={14} />
        </button>
      </div>
    </aside>
  );
}
