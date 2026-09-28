'use client';

import React from 'react';
import Link from 'next/link';
import type { NextAction } from '../../lib/learning/useLearningLoop';
import type { HomeContinueItem, HomeActiveLessonSession } from '../../lib/home/useHomeDashboard';

export interface NextActionCardProps {
  nextAction: NextAction | null;
  activeLessonSession?: HomeActiveLessonSession | null;
  continueLearning: HomeContinueItem[];
}

const iconMap: Record<string, string> = {
  revision: '↻',
  practice: '✦',
  goal: '◎',
  explore: '⌁',
  start_lesson: '📖',
  active_lesson_session: '📖',
  repair_prerequisite: '🔧',
  review_due: '↻',
  practice_weakness: '✦',
  curriculum_mastered: '🏆',
};

export function NextActionCard({ nextAction, activeLessonSession, continueLearning }: NextActionCardProps) {
  const getActionHref = (action: NextAction) => {
    switch (action.type) {
      case 'start_lesson':
        return `/learning-os?pack=${encodeURIComponent(action.pack_id)}&topic=${encodeURIComponent(action.slug)}`;
      case 'repair_prerequisite':
      case 'practice_weakness':
        return `/practice?topic=${encodeURIComponent(action.topic)}`;
      case 'review_due':
        return `/practice?topic=${encodeURIComponent(action.topic)}&mode=review`;
      case 'curriculum_mastered':
        return '/curriculum';
      default:
        return '/learning-os';
    }
  };

  const hasActiveSession =
    activeLessonSession && activeLessonSession.status === 'in_progress';

  return (
    <section
      className="dashboard-card card home-section-landmark"
      aria-label="Next Learning Action"
      role="region"
      id="next-learning-action"
    >
      <div className="section-head">
        <div>
          <span className="eyebrow">DETERMINISTIC LEARNING ENGINE</span>
          <h3>Next Recommended Action</h3>
        </div>
        <Link href="/learning-os" className="text-link" aria-label="Open full learning journey">
          Open Journey →
        </Link>
      </div>

      {/* Active Unfinished Lesson Session Resume Banner */}
      {hasActiveSession && (
        <div
          style={{
            padding: '14px 16px',
            borderRadius: 12,
            backgroundColor: 'rgba(99, 102, 241, 0.12)',
            border: '1px solid rgba(99, 102, 241, 0.4)',
            marginBottom: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 800,
                color: '#a5b4fc',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Resume Active Lesson Session
            </span>
            <span style={{ fontSize: 12, color: 'var(--muted, #97a4ba)' }}>
              Step {activeLessonSession.current_step} of {activeLessonSession.total_steps} ({activeLessonSession.progress_percent}%)
            </span>
          </div>

          <div>
            <h4 style={{ margin: '0 0 4px 0', fontSize: 16, color: '#fff' }}>
              {activeLessonSession.topic_title}
            </h4>
            <div style={{ height: 4, width: '100%', borderRadius: 2, backgroundColor: 'rgba(255, 255, 255, 0.1)', overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  width: `${activeLessonSession.progress_percent}%`,
                  backgroundColor: 'var(--color-primary, #6366f1)',
                  borderRadius: 2,
                }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <Link
              href={`/learning-os?pack=${encodeURIComponent(activeLessonSession.pack_id)}&topic=${encodeURIComponent(activeLessonSession.topic_slug)}&step=${activeLessonSession.current_step}`}
              className="btn btn-primary"
              style={{
                minHeight: 44,
                padding: '8px 18px',
                fontSize: 13,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
              aria-label={`Resume lesson ${activeLessonSession.topic_title} at step ${activeLessonSession.current_step}`}
            >
              Resume Step {activeLessonSession.current_step} →
            </Link>
          </div>
        </div>
      )}

      {nextAction ? (
        <div className="next-action-hero-card" style={{ marginBottom: 16 }}>
          {nextAction.why_this_action && (
            <div className="explainability-tag" aria-label={`Engine rationale: ${nextAction.why_this_action}`}>
              <span>◎</span>
              <span>{nextAction.why_this_action.replace(/_/g, ' ')}</span>
            </div>
          )}
          <h4 style={{ margin: '0 0 6px 0', fontSize: 18, color: '#fff' }}>
            {nextAction.title}
          </h4>
          <p className="muted" style={{ margin: '0 0 16px 0', fontSize: 13, lineHeight: 1.5 }}>
            {nextAction.reason}
          </p>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <Link
              href={getActionHref(nextAction)}
              className="btn btn-primary"
              style={{
                minHeight: 44,
                padding: '8px 18px',
                fontSize: 13,
                display: 'inline-flex',
                alignItems: 'center',
              }}
            >
              {nextAction.action_cta || 'Take Action'}
            </Link>
            <Link
              href={`/practice?topic=${encodeURIComponent(nextAction.topic)}`}
              className="btn btn-ghost"
              style={{
                minHeight: 44,
                padding: '8px 14px',
                fontSize: 13,
                display: 'inline-flex',
                alignItems: 'center',
              }}
            >
              Practice Mode
            </Link>
          </div>
        </div>
      ) : null}

      {continueLearning && continueLearning.length > 0 && (
        <div className="stack-list">
          <small className="muted" style={{ fontWeight: 700, letterSpacing: '0.05em' }}>
            ADDITIONAL STUDY RECOMMENDATIONS
          </small>
          {continueLearning.map((item: any, idx) => {
            const isLessonSession = item.type === 'active_lesson_session' || (item.pack_id && item.topic_slug);
            const href = isLessonSession
              ? `/learning-os?pack=${encodeURIComponent(item.pack_id)}&topic=${encodeURIComponent(item.topic_slug)}&step=${item.current_step || 1}`
              : item.note_id
              ? `/practice?note=${item.note_id}`
              : `/practice?topic=${encodeURIComponent(item.title)}`;
            return (
              <Link
                href={href}
                className="learning-row"
                key={`${item.title}-${idx}`}
                aria-label={`Continue studying ${item.title}`}
                style={{ minHeight: 44 }}
              >
                <span className="row-icon">{iconMap[item.type || 'explore'] || '✦'}</span>
                <div>
                  <b>{item.title}</b>
                  <small>{item.reason || 'Curriculum recommendation'}</small>
                </div>
                <span className="arrow" aria-hidden="true">→</span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
