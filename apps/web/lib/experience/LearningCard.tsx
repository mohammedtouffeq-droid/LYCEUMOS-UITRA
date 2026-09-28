'use client';

import React from 'react';
import type {CardVariant} from './types';

export interface LearningCardProps {
  eyebrow?: string;
  title: string;
  description?: string;
  badge?: React.ReactNode;
  mediaSlot?: React.ReactNode;
  progressPercent?: number;
  metadata?: React.ReactNode;
  actionSlot?: React.ReactNode;
  variant?: CardVariant;
  onClick?: () => void;
  className?: string;
  children?: React.ReactNode;
}

export function LearningCard({
  eyebrow,
  title,
  description,
  badge,
  mediaSlot,
  progressPercent,
  metadata,
  actionSlot,
  variant = 'surface',
  onClick,
  className = '',
  children,
}: LearningCardProps) {
  const isInteractive = Boolean(onClick);

  return (
    <article
      className={`learning-card card ${isInteractive ? 'interactive' : ''} ${className}`}
      onClick={onClick}
      role={isInteractive ? 'button' : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      onKeyDown={
        isInteractive
          ? e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      style={{
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 'var(--ly-radius-lg, 16px)',
        backgroundColor:
          variant === 'elevated'
            ? 'var(--ly-color-bg-surface-elevated, #161c2e)'
            : 'var(--ly-color-bg-surface, #0f1422)',
        border: '1px solid var(--ly-color-border-subtle, rgba(255,255,255,0.08))',
        overflow: 'hidden',
        cursor: isInteractive ? 'pointer' : 'default',
        transition: 'transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease',
      }}
    >
      {/* Top Media / Thumbnail Slot */}
      {mediaSlot && <div className="card-media">{mediaSlot}</div>}

      {/* Card Body */}
      <div style={{padding: 'var(--ly-spacing-lg, 20px)', flex: 1, display: 'flex', flexDirection: 'column'}}>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6}}>
          {eyebrow && (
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
              {eyebrow}
            </span>
          )}
          {badge}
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

        {description && (
          <p
            style={{
              margin: '0 0 14px 0',
              fontSize: 'var(--ly-font-size-sm, 0.875rem)',
              color: 'var(--ly-color-text-secondary, #b4becc)',
              lineHeight: 1.5,
              flex: 1,
            }}
          >
            {description}
          </p>
        )}

        {/* Progress Bar (if provided) */}
        {typeof progressPercent === 'number' && (
          <div style={{margin: '8px 0 12px 0'}}>
            <div style={{display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--ly-color-text-muted, #7c8899)', marginBottom: 4}}>
              <span>Progress</span>
              <span>{Math.round(progressPercent)}%</span>
            </div>
            <div
              style={{
                height: 5,
                borderRadius: 4,
                backgroundColor: 'rgba(255,255,255,0.08)',
                overflow: 'hidden',
              }}
              role="progressbar"
              aria-valuenow={Math.round(progressPercent)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                style={{
                  height: '100%',
                  width: `${Math.min(100, Math.max(0, progressPercent))}%`,
                  backgroundColor: 'var(--ly-color-accent, #6a8cff)',
                  borderRadius: 4,
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>
        )}

        {children}

        {/* Metadata & Actions Footer */}
        {(metadata || actionSlot) && (
          <div
            style={{
              marginTop: 'auto',
              paddingTop: 12,
              borderTop: '1px solid var(--ly-color-border-subtle, rgba(255,255,255,0.06))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              fontSize: '0.8rem',
            }}
          >
            <div style={{color: 'var(--ly-color-text-muted, #7c8899)'}}>{metadata}</div>
            <div>{actionSlot}</div>
          </div>
        )}
      </div>
    </article>
  );
}
