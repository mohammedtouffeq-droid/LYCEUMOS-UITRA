'use client';

import React from 'react';
import Link from 'next/link';
import {LearningCard} from './LearningCard';
import {StatusBadge} from './StatusBadge';

export interface MissionCardProps {
  missionId: string;
  title: string;
  subject: string;
  description: string;
  unitsCount: number;
  estimatedMinutes?: number;
  difficulty?: 'foundation' | 'intermediate' | 'advanced' | 'mastery';
  progressPercent?: number;
  href?: string;
  locked?: boolean;
  className?: string;
}

const DIFFICULTY_MAP: Record<string, {label: string; intent: any}> = {
  foundation: {label: 'Foundation', intent: 'neutral'},
  intermediate: {label: 'Intermediate', intent: 'accent'},
  advanced: {label: 'Advanced', intent: 'warning'},
  mastery: {label: 'Mastery', intent: 'ai'},
};

export function MissionCard({
  missionId,
  title,
  subject,
  description,
  unitsCount,
  estimatedMinutes,
  difficulty = 'foundation',
  progressPercent,
  href = `/curriculum?mission=${missionId}`,
  locked = false,
  className = '',
}: MissionCardProps) {
  const diff = DIFFICULTY_MAP[difficulty] || DIFFICULTY_MAP.foundation;

  return (
    <LearningCard
      eyebrow={subject}
      title={title}
      description={description}
      progressPercent={progressPercent}
      badge={
        <div style={{display: 'flex', gap: 6}}>
          <StatusBadge intent={diff.intent} size="sm">
            {diff.label}
          </StatusBadge>
          {locked && (
            <StatusBadge intent="neutral" size="sm">
              Locked
            </StatusBadge>
          )}
        </div>
      }
      metadata={
        <span>
          {unitsCount} units {estimatedMinutes ? `· ~${estimatedMinutes}m` : ''}
        </span>
      }
      actionSlot={
        locked ? (
          <span style={{fontSize: '0.8rem', color: 'var(--ly-color-text-muted)'}}>Prerequisite req</span>
        ) : (
          <Link
            href={href}
            className="btn btn-ghost compact"
            style={{padding: '4px 10px', fontSize: '0.8rem'}}
          >
            {typeof progressPercent === 'number' && progressPercent > 0 ? 'Continue' : 'Start'} →
          </Link>
        )
      }
      className={`mission-card ${className}`}
    />
  );
}
