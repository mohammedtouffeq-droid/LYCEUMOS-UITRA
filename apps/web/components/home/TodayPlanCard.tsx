'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { HomeTodayPlan, HomeTodayTask } from '../../lib/home/useHomeDashboard';
import { useAnnounce } from '../../lib/accessibility/LiveRegion';

export interface TodayPlanCardProps {
  todayPlan: HomeTodayPlan | null;
  onUpdateTaskStatus?: (taskId: string, status: string, failureReason?: string) => Promise<boolean>;
}

const statusBadgeStyles: Record<string, { bg: string; color: string; border: string; label: string }> = {
  NOT_STARTED: {
    bg: 'rgba(255, 255, 255, 0.08)',
    color: 'var(--color-text-secondary, #94a3b8)',
    border: 'rgba(255, 255, 255, 0.15)',
    label: 'Ready',
  },
  IN_PROGRESS: {
    bg: 'rgba(99, 102, 241, 0.25)',
    color: '#a5b4fc',
    border: 'rgba(99, 102, 241, 0.5)',
    label: 'In Progress',
  },
  COMPLETED: {
    bg: 'rgba(16, 185, 129, 0.2)',
    color: '#6ee7b7',
    border: 'rgba(16, 185, 129, 0.4)',
    label: 'Completed',
  },
  SKIPPED: {
    bg: 'rgba(255, 255, 255, 0.05)',
    color: '#64748b',
    border: 'rgba(255, 255, 255, 0.1)',
    label: 'Skipped',
  },
  RESCHEDULED: {
    bg: 'rgba(245, 158, 11, 0.15)',
    color: '#fcd34d',
    border: 'rgba(245, 158, 11, 0.35)',
    label: 'Rescheduled',
  },
  OVERDUE: {
    bg: 'rgba(239, 68, 68, 0.15)',
    color: '#fca5a5',
    border: 'rgba(239, 68, 68, 0.35)',
    label: 'Rolled Over',
  },
  BLOCKED: {
    bg: 'rgba(239, 68, 68, 0.25)',
    color: '#f87171',
    border: 'rgba(239, 68, 68, 0.5)',
    label: 'Blocked',
  },
  UNAVAILABLE: {
    bg: 'rgba(100, 116, 139, 0.2)',
    color: '#94a3b8',
    border: 'rgba(100, 116, 139, 0.3)',
    label: 'Unavailable',
  },
};

const typeIconMap: Record<string, string> = {
  lesson: '📖',
  revision: '↻',
  practice: '✦',
  goal: '◎',
  explore: '⌁',
};

export function TodayPlanCard({ todayPlan, onUpdateTaskStatus }: TodayPlanCardProps) {
  const { announce } = useAnnounce();
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  const handleStatusChange = async (task: HomeTodayTask, newStatus: string) => {
    if (!onUpdateTaskStatus || updatingTaskId) return;
    setUpdatingTaskId(task.id);
    try {
      const ok = await onUpdateTaskStatus(task.id, newStatus);
      if (ok) {
        announce(`Task "${task.title}" updated to ${newStatus.replace('_', ' ').toLowerCase()}`, 'polite');
      }
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const tasks = todayPlan?.tasks || [];
  const summary = todayPlan?.summary || {
    total: tasks.length,
    completed: tasks.filter((t) => t.status === 'COMPLETED').length,
    in_progress: tasks.filter((t) => t.status === 'IN_PROGRESS').length,
    skipped: tasks.filter((t) => t.status === 'SKIPPED').length,
    remaining: tasks.filter((t) => t.status !== 'COMPLETED' && t.status !== 'SKIPPED').length,
    percent: tasks.length ? Math.round((tasks.filter((t) => t.status === 'COMPLETED').length / tasks.length) * 100) : 0,
  };

  return (
    <section
      className="dashboard-card card home-section-landmark"
      aria-label="Today's Learning Plan"
      role="region"
      id="today-learning-plan"
    >
      <div className="section-head">
        <div>
          <span className="eyebrow">
            TODAY'S LEARNING PLAN · {todayPlan?.date || 'SCHEDULED'}
          </span>
          <h3>Daily Trajectory</h3>
        </div>
        <Link href="/learning-os" className="text-link" aria-label="Open full learning OS schedule">
          Learning OS →
        </Link>
      </div>

      {/* Progress Meter */}
      <div
        className="goal-meter"
        aria-label={`Today's plan progress: ${summary.completed} of ${summary.total} tasks completed (${summary.percent}%)`}
        style={{ marginBottom: 16 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <strong>{summary.percent}%</strong>
          <span style={{ fontSize: 13, color: 'var(--muted, #97a4ba)' }}>
            {summary.completed} of {summary.total} completed · {summary.remaining} remaining
          </span>
        </div>
        <div style={{ marginTop: 6 }}>
          <i style={{ width: `${Math.max(4, summary.percent)}%` }} />
        </div>
      </div>

      {/* Task List */}
      {tasks.length > 0 ? (
        <div className="stack-list" role="list" aria-label="Today's scheduled learning tasks">
          {tasks.map((task) => {
            const badgeStyle = statusBadgeStyles[task.status] || statusBadgeStyles.NOT_STARTED;
            const isTaskUpdating = updatingTaskId === task.id;

            return (
              <div
                key={task.id}
                role="listitem"
                className={`learning-row ${task.status === 'COMPLETED' ? 'task-completed-row' : ''}`}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  padding: '12px 14px',
                  borderRadius: 10,
                  backgroundColor: 'rgba(255, 255, 255, 0.025)',
                  border: task.status === 'IN_PROGRESS'
                    ? '1px solid rgba(99, 102, 241, 0.4)'
                    : task.status === 'BLOCKED'
                    ? '1px solid rgba(239, 68, 68, 0.35)'
                    : '1px solid rgba(255, 255, 255, 0.06)',
                  opacity: task.status === 'SKIPPED' ? 0.6 : 1,
                  transition: 'border-color 0.2s, background-color 0.2s',
                }}
              >
                {/* Header row: type icon, title, priority, status badge */}
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
                    <span
                      style={{ fontSize: 18, lineHeight: 1 }}
                      aria-hidden="true"
                    >
                      {typeIconMap[task.type] || '✦'}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <strong
                        style={{
                          display: 'block',
                          fontSize: 14,
                          color: task.status === 'COMPLETED' ? '#94a3b8' : '#f8fafc',
                          textDecoration: task.status === 'COMPLETED' ? 'line-through' : 'none',
                          wordBreak: 'break-word',
                        }}
                      >
                        {task.title}
                      </strong>
                      {task.reason && (
                        <small
                          style={{
                            display: 'block',
                            color: 'var(--muted, #97a4ba)',
                            fontSize: 12,
                            marginTop: 2,
                            lineHeight: 1.3,
                          }}
                        >
                          {task.reason}
                        </small>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    {task.priority && (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '2px 6px',
                          borderRadius: 4,
                          backgroundColor: task.priority >= 90 ? 'rgba(239, 68, 68, 0.2)' : 'rgba(255, 255, 255, 0.08)',
                          color: task.priority >= 90 ? '#fca5a5' : '#cbd5e1',
                          letterSpacing: '0.05em',
                        }}
                      >
                        P{task.priority}
                      </span>
                    )}

                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        padding: '3px 8px',
                        borderRadius: 6,
                        backgroundColor: badgeStyle.bg,
                        color: badgeStyle.color,
                        border: `1px solid ${badgeStyle.border}`,
                      }}
                    >
                      {badgeStyle.label}
                    </span>
                  </div>
                </div>

                {/* Blocked Advisory if applicable */}
                {task.status === 'BLOCKED' && task.blocked_reason && (
                  <div
                    role="alert"
                    style={{
                      padding: '6px 10px',
                      borderRadius: 6,
                      backgroundColor: 'rgba(239, 68, 68, 0.12)',
                      border: '1px solid rgba(239, 68, 68, 0.25)',
                      color: '#fca5a5',
                      fontSize: 12,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <span aria-hidden="true">⚠️</span>
                    <span>{task.blocked_reason}</span>
                  </div>
                )}

                {/* Bottom action row: estimated time + interactive buttons */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: 4,
                    paddingTop: 6,
                    borderTop: '1px solid rgba(255, 255, 255, 0.04)',
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: 11, color: 'var(--muted, #97a4ba)' }}>
                    ⏱ ~{task.estimated_minutes || 15} min
                  </span>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    {/* Action buttons with minimum 44px mobile touch targets */}
                    {task.status !== 'COMPLETED' && task.status !== 'SKIPPED' && (
                      <Link
                        href={task.target_route || '/learning-os'}
                        className="btn btn-ghost"
                        style={{
                          minHeight: 44,
                          minWidth: 44,
                          padding: '8px 14px',
                          fontSize: 12,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        aria-label={`Launch study for ${task.title}`}
                      >
                        {task.status === 'IN_PROGRESS' ? 'Resume →' : 'Launch →'}
                      </Link>
                    )}

                    {(task.status === 'NOT_STARTED' || task.status === 'OVERDUE') && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(task, 'IN_PROGRESS')}
                        disabled={isTaskUpdating}
                        className="btn btn-primary"
                        style={{
                          minHeight: 44,
                          minWidth: 44,
                          padding: '8px 14px',
                          fontSize: 12,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        aria-label={`Start task: ${task.title}`}
                      >
                        {isTaskUpdating ? 'Updating…' : 'Start'}
                      </button>
                    )}

                    {task.status === 'IN_PROGRESS' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(task, 'COMPLETED')}
                        disabled={isTaskUpdating}
                        className="btn"
                        style={{
                          minHeight: 44,
                          minWidth: 44,
                          padding: '8px 14px',
                          fontSize: 12,
                          backgroundColor: 'rgba(16, 185, 129, 0.25)',
                          color: '#6ee7b7',
                          border: '1px solid rgba(16, 185, 129, 0.45)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 600,
                        }}
                        aria-label={`Mark task completed: ${task.title}`}
                      >
                        {isTaskUpdating ? 'Updating…' : '✓ Complete'}
                      </button>
                    )}

                    {task.status === 'NOT_STARTED' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(task, 'SKIPPED')}
                        disabled={isTaskUpdating}
                        className="btn btn-ghost"
                        style={{
                          minHeight: 44,
                          minWidth: 44,
                          padding: '8px 10px',
                          fontSize: 11,
                          color: '#94a3b8',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        aria-label={`Skip task: ${task.title}`}
                      >
                        Skip
                      </button>
                    )}

                    {task.status === 'COMPLETED' && (
                      <span
                        style={{
                          fontSize: 12,
                          color: '#6ee7b7',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '6px 10px',
                        }}
                      >
                        ✓ Finished
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '24px 16px', color: 'var(--muted, #97a4ba)' }}>
          <p style={{ margin: '0 0 12px 0', fontSize: 13 }}>
            No tasks scheduled for today. Start a curriculum lesson to build today's orbit.
          </p>
          <Link
            href="/learning-os"
            className="btn btn-ghost"
            style={{ minHeight: 44, display: 'inline-flex', alignItems: 'center' }}
          >
            Explore Curriculum →
          </Link>
        </div>
      )}
    </section>
  );
}
