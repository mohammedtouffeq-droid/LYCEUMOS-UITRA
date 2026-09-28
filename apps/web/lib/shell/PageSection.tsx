'use client';

import {type ReactNode} from 'react';

export interface PageSectionProps {
  title?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

export function PageSection({
  title,
  subtitle,
  actions,
  children,
  className = '',
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
}: PageSectionProps) {
  const headingId = id && title ? `${id}-heading` : undefined;

  return (
    <section
      id={id}
      className={`page-section section ${className}`.trim()}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby || headingId}
    >
      {(title || actions) && (
        <div className="section-head split-heading">
          <div>
            {title && (
              <h3 id={headingId} className="section-title">
                {title}
              </h3>
            )}
            {subtitle && <p className="section-subtitle muted">{subtitle}</p>}
          </div>
          {actions && <div className="section-actions">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
