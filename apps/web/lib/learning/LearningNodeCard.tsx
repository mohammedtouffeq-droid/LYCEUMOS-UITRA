'use client';

import React from 'react';
import { LearningNode } from './types';
import { StatusBadge } from '../experience/StatusBadge';

interface LearningNodeCardProps {
  node: LearningNode;
  prerequisiteCount?: number;
  blockingCount?: number;
  onClick?: () => void;
  className?: string;
}

/**
 * Standardized card primitive for displaying a learning node across grids, rails,
 * and curriculum outlines.
 */
export function LearningNodeCard({
  node,
  prerequisiteCount = 0,
  blockingCount = 0,
  onClick,
  className = '',
}: LearningNodeCardProps) {
  const getBadgeStatus = (status: string): 'success' | 'warning' | 'danger' | 'neutral' => {
    switch (status) {
      case 'mastered':
        return 'success';
      case 'developing':
        return 'warning';
      case 'gap':
        return 'danger';
      default:
        return 'neutral';
    }
  };

  return (
    <article
      className={`learning-node-card card ${className}`}
      onClick={onClick}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-sm, 10px)',
        padding: 'var(--space-md, 16px)',
        borderRadius: 'var(--radius-lg, 12px)',
        backgroundColor: 'var(--color-surface, rgba(20,25,38,0.7))',
        border: '1px solid var(--color-border-subtle, rgba(255,255,255,0.08))',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'transform 0.2s ease, border-color 0.2s ease',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span
          style={{
            fontSize: 'var(--font-size-xs, 0.75rem)',
            fontWeight: 700,
            textTransform: 'uppercase',
            color: 'var(--color-primary-light, #818cf8)',
          }}
        >
          {node.domain} · {node.kind}
        </span>
        <StatusBadge intent={getBadgeStatus(node.status)}>{node.status}</StatusBadge>
      </div>

      <div>
        <h4 style={{ margin: '4px 0', fontSize: 'var(--font-size-base, 1rem)' }}>{node.title}</h4>
        {node.description && (
          <p
            style={{
              margin: '4px 0 0 0',
              fontSize: 'var(--font-size-xs, 0.75rem)',
              color: 'var(--color-text-secondary, #94a3b8)',
              lineHeight: 1.4,
            }}
          >
            {node.description}
          </p>
        )}
      </div>

      <div
        style={{
          marginTop: 'auto',
          paddingTop: 'var(--space-xs, 8px)',
          borderTop: '1px solid var(--color-border-subtle, rgba(255,255,255,0.06))',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 'var(--font-size-xs, 0.75rem)',
          color: 'var(--color-text-tertiary, #64748b)',
        }}
      >
        <span>
          {prerequisiteCount > 0 ? `${prerequisiteCount} prerequisites` : 'Foundation node'}
          {blockingCount > 0 && ` (${blockingCount} blocking)`}
        </span>
        <strong style={{ color: 'var(--color-text-primary, #f8fafc)' }}>
          {node.mastery !== null && node.mastery !== undefined ? `${node.mastery}%` : 'Unattempted'}
        </strong>
      </div>
    </article>
  );
}
