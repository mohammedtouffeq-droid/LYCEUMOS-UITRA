'use client';

import {type ReactNode} from 'react';

export interface SettingsRowProps {
  label: string;
  help?: ReactNode;
  badge?: string;
  children: ReactNode;
  className?: string;
}

export function SettingsRow({
  label,
  help,
  badge,
  children,
  className = '',
}: SettingsRowProps) {
  return (
    <div className={`setting-row ${className}`.trim()}>
      <div>
        <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
          <b>{label}</b>
          {badge && <span className="badge" style={{fontSize: 10, padding: '2px 7px'}}>{badge}</span>}
        </div>
        {help && <small>{help}</small>}
      </div>
      <div>
        {children}
      </div>
    </div>
  );
}
