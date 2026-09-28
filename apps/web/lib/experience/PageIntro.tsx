'use client';

import React from 'react';

export interface PageIntroProps {
  eyebrow?: string;
  title: string;
  description?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export function PageIntro({
  eyebrow,
  title,
  description,
  badge,
  actions,
  className = '',
}: PageIntroProps) {
  return (
    <header
      className={`page-intro ${className}`}
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 'var(--ly-spacing-md, 16px)',
        marginBottom: 'var(--ly-spacing-xl, 32px)',
        paddingBottom: 'var(--ly-spacing-md, 16px)',
        borderBottom: '1px solid var(--ly-color-border-subtle, rgba(255,255,255,0.08))',
      }}
    >
      <div style={{flex: '1 1 320px', maxWidth: '820px'}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8}}>
          {eyebrow && (
            <span
              className="eyebrow"
              style={{
                fontSize: '0.72rem',
                fontWeight: 800,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                color: 'var(--ly-color-accent, #6a8cff)',
              }}
            >
              {eyebrow}
            </span>
          )}
          {badge}
        </div>
        <h1
          style={{
            margin: '0 0 8px 0',
            fontSize: 'var(--ly-font-size-3xl, 2rem)',
            fontWeight: 800,
            lineHeight: 1.2,
            letterSpacing: '-0.02em',
            color: 'var(--ly-color-text-primary, #ffffff)',
          }}
        >
          {title}
        </h1>
        {description && (
          <p
            style={{
              margin: 0,
              fontSize: 'var(--ly-font-size-base, 1rem)',
              lineHeight: 1.6,
              color: 'var(--ly-color-text-secondary, #b4becc)',
            }}
          >
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            alignSelf: 'center',
          }}
        >
          {actions}
        </div>
      )}
    </header>
  );
}
