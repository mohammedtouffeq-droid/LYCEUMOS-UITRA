'use client';

import React from 'react';

export interface MetricCardProps {
  label: string;
  value: string | number;
  note?: string;
  icon?: React.ReactNode;
  trend?: {
    direction: 'up' | 'down' | 'neutral';
    text: string;
  };
  className?: string;
}

export function MetricCard({
  label,
  value,
  note,
  icon,
  trend,
  className = '',
}: MetricCardProps) {
  return (
    <article
      className={`metric-card card ${className}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 'var(--ly-spacing-md, 16px) var(--ly-spacing-lg, 20px)',
        borderRadius: 'var(--ly-radius-lg, 16px)',
        backgroundColor: 'var(--ly-color-bg-surface, #0f1422)',
        border: '1px solid var(--ly-color-border-subtle, rgba(255,255,255,0.08))',
        minWidth: 140,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8}}>
        <small
          style={{
            fontSize: 'var(--ly-font-size-xs, 0.75rem)',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--ly-color-text-muted, #7c8899)',
          }}
        >
          {label}
        </small>
        {icon && <span style={{color: 'var(--ly-color-accent, #6a8cff)', opacity: 0.8}}>{icon}</span>}
      </div>

      <div style={{margin: '4px 0 6px 0'}}>
        <strong
          style={{
            fontSize: 'var(--ly-font-size-2xl, 1.75rem)',
            fontWeight: 800,
            lineHeight: 1.1,
            color: 'var(--ly-color-text-primary, #ffffff)',
            letterSpacing: '-0.02em',
          }}
        >
          {value}
        </strong>
      </div>

      <div style={{display: 'flex', alignItems: 'center', gap: 6}}>
        {trend && (
          <span
            style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              color:
                trend.direction === 'up'
                  ? 'var(--ly-color-status-success, #4ade80)'
                  : trend.direction === 'down'
                  ? 'var(--ly-color-status-danger, #f87171)'
                  : 'var(--ly-color-text-muted, #7c8899)',
            }}
          >
            {trend.direction === 'up' ? '↑' : trend.direction === 'down' ? '↓' : '→'} {trend.text}
          </span>
        )}
        {note && (
          <span
            style={{
              fontSize: 'var(--ly-font-size-xs, 0.75rem)',
              color: 'var(--ly-color-text-muted, #7c8899)',
            }}
          >
            {note}
          </span>
        )}
      </div>
    </article>
  );
}
