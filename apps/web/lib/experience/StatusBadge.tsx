'use client';

import React from 'react';
import type {BadgeIntent} from './types';

export interface StatusBadgeProps {
  intent?: BadgeIntent;
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
  size?: 'sm' | 'md';
}

const INTENT_STYLES: Record<BadgeIntent, {bg: string; text: string; border: string}> = {
  neutral: {
    bg: 'var(--ly-color-bg-surface-elevated, rgba(255,255,255,0.06))',
    text: 'var(--ly-color-text-secondary, #b4becc)',
    border: 'var(--ly-color-border-subtle, rgba(255,255,255,0.1))',
  },
  accent: {
    bg: 'var(--ly-color-accent-subtle, rgba(82,118,245,0.15))',
    text: 'var(--ly-color-accent, #6a8cff)',
    border: 'var(--ly-color-accent-border, rgba(82,118,245,0.35))',
  },
  success: {
    bg: 'rgba(34,197,94,0.12)',
    text: 'var(--ly-color-status-success, #4ade80)',
    border: 'rgba(34,197,94,0.28)',
  },
  warning: {
    bg: 'rgba(234,179,8,0.12)',
    text: 'var(--ly-color-status-warning, #facc15)',
    border: 'rgba(234,179,8,0.28)',
  },
  danger: {
    bg: 'rgba(239,68,68,0.12)',
    text: 'var(--ly-color-status-danger, #f87171)',
    border: 'rgba(239,68,68,0.28)',
  },
  future: {
    bg: 'rgba(168,85,247,0.12)',
    text: '#c084fc',
    border: 'rgba(168,85,247,0.28)',
  },
  ai: {
    bg: 'linear-gradient(135deg, rgba(82,118,245,0.15), rgba(168,85,247,0.15))',
    text: '#93c5fd',
    border: 'rgba(147,197,253,0.35)',
  },
};

export function StatusBadge({
  intent = 'neutral',
  children,
  icon,
  className = '',
  size = 'md',
}: StatusBadgeProps) {
  const styles = INTENT_STYLES[intent] || INTENT_STYLES.neutral;
  const isSmall = size === 'sm';

  return (
    <span
      className={`status-badge ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: isSmall ? '2px 7px' : '3px 10px',
        fontSize: isSmall ? '0.72rem' : '0.8rem',
        fontWeight: 600,
        letterSpacing: '0.02em',
        borderRadius: 'var(--ly-radius-full, 9999px)',
        background: styles.bg,
        color: styles.text,
        border: `1px solid ${styles.border}`,
        lineHeight: 1.2,
      }}
    >
      {icon && <span style={{display: 'inline-flex', fontSize: '0.9em'}}>{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
