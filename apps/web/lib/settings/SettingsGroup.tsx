'use client';

import {type ReactNode} from 'react';

export interface SettingsGroupProps {
  title?: string;
  eyebrow?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function SettingsGroup({
  title,
  eyebrow,
  description,
  action,
  children,
  className = '',
}: SettingsGroupProps) {
  return (
    <div className={`card settings-card ${className}`.trim()}>
      {(title || eyebrow || action) && (
        <div className="section-head split-heading" style={{marginBottom: 14}}>
          <div>
            {eyebrow && <span className="eyebrow">{eyebrow}</span>}
            {title && <h3 style={{margin: '4px 0 0', fontSize: 18}}>{title}</h3>}
            {description && <p className="muted" style={{margin: '2px 0 0', fontSize: 13}}>{description}</p>}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
}
