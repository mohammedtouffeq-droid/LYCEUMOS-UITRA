'use client';

import React from 'react';

export interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  className = '',
}: SectionHeaderProps) {
  return (
    <div
      className={`section-header ${className}`}
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: 12,
        marginBottom: 'var(--ly-spacing-md, 16px)',
      }}
    >
      <div>
        {eyebrow && (
          <span
            className="eyebrow"
            style={{
              fontSize: '0.68rem',
              fontWeight: 800,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'var(--ly-color-accent, #6a8cff)',
              display: 'block',
              marginBottom: 4,
            }}
          >
            {eyebrow}
          </span>
        )}
        <h2
          style={{
            margin: 0,
            fontSize: 'var(--ly-font-size-xl, 1.35rem)',
            fontWeight: 700,
            letterSpacing: '-0.01em',
            color: 'var(--ly-color-text-primary, #ffffff)',
            lineHeight: 1.3,
          }}
        >
          {title}
        </h2>
        {description && (
          <p
            style={{
              margin: '4px 0 0 0',
              fontSize: 'var(--ly-font-size-sm, 0.875rem)',
              color: 'var(--ly-color-text-muted, #7c8899)',
              lineHeight: 1.5,
            }}
          >
            {description}
          </p>
        )}
      </div>

      {action && <div style={{alignSelf: 'center'}}>{action}</div>}
    </div>
  );
}
