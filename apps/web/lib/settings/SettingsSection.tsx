'use client';

import {type ReactNode} from 'react';

export interface SettingsSectionProps {
  title: string;
  eyebrow?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function SettingsSection({
  title,
  eyebrow,
  description,
  actions,
  children,
  className = '',
}: SettingsSectionProps) {
  return (
    <section className={`settings-section ${className}`.trim()} aria-labelledby={`settings-sec-${title.toLowerCase().replace(/\s+/g, '-')}`}>
      <div className="section-head split-heading" style={{marginBottom: 16}}>
        <div>
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          <h2 id={`settings-sec-${title.toLowerCase().replace(/\s+/g, '-')}`} style={{margin: '4px 0 0', fontSize: 24}}>
            {title}
          </h2>
          {description && <p className="muted" style={{margin: '4px 0 0', fontSize: 14}}>{description}</p>}
        </div>
        {actions && <div className="section-actions">{actions}</div>}
      </div>
      <div className="settings-stack">
        {children}
      </div>
    </section>
  );
}
