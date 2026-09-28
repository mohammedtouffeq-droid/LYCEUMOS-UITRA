'use client';

import React from 'react';
import Link from 'next/link';
import {StatusBadge} from './StatusBadge';

export interface JourneyCardProps {
  id: string;
  title: string;
  category: string;
  milestonesCount: number;
  completedMilestones: number;
  activeTopic?: string;
  href?: string;
  badge?: string;
  className?: string;
}

export function JourneyCard({
  id,
  title,
  category,
  milestonesCount,
  completedMilestones,
  activeTopic,
  href = `/learning-journey?id=${id}`,
  badge,
  className = '',
}: JourneyCardProps) {
  const percent = milestonesCount > 0 ? Math.round((completedMilestones / milestonesCount) * 100) : 0;

  return (
    <article
      className={`journey-card card ${className}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 'var(--ly-radius-lg, 16px)',
        backgroundColor: 'var(--ly-color-bg-surface, #0f1422)',
        border: '1px solid var(--ly-color-border-subtle, rgba(255,255,255,0.08))',
        padding: 'var(--ly-spacing-lg, 20px)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8}}>
        <span
          className="eyebrow"
          style={{
            fontSize: '0.68rem',
            fontWeight: 800,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: 'var(--ly-color-accent, #6a8cff)',
          }}
        >
          {category}
        </span>
        {badge && (
          <StatusBadge intent="accent" size="sm">
            {badge}
          </StatusBadge>
        )}
      </div>

      <h3
        style={{
          margin: '0 0 6px 0',
          fontSize: 'var(--ly-font-size-lg, 1.15rem)',
          fontWeight: 700,
          color: 'var(--ly-color-text-primary, #ffffff)',
          lineHeight: 1.3,
        }}
      >
        {title}
      </h3>

      {activeTopic && (
        <p
          style={{
            margin: '0 0 12px 0',
            fontSize: 'var(--ly-font-size-sm, 0.875rem)',
            color: 'var(--ly-color-text-muted, #7c8899)',
          }}
        >
          Active checkpoint: <strong style={{color: 'var(--ly-color-text-secondary, #b4becc)'}}>{activeTopic}</strong>
        </p>
      )}

      {/* Progress arc/bar */}
      <div style={{margin: 'auto 0 14px 0'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--ly-color-text-muted, #7c8899)', marginBottom: 4}}>
          <span>Journey completion</span>
          <span>{percent}% ({completedMilestones}/{milestonesCount})</span>
        </div>
        <div
          style={{height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden'}}
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            style={{
              height: '100%',
              width: `${percent}%`,
              background: 'linear-gradient(90deg, var(--ly-color-accent, #6a8cff), #818cf8)',
              borderRadius: 3,
            }}
          />
        </div>
      </div>

      <div style={{display: 'flex', justifyContent: 'flex-end', paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.06)'}}>
        <Link href={href} className="btn btn-primary compact" style={{padding: '5px 12px', fontSize: '0.8rem'}}>
          Resume Journey →
        </Link>
      </div>
    </article>
  );
}
