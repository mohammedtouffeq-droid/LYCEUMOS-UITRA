'use client';

import {type ReactNode} from 'react';

export interface SettingsLayoutProps {
  navigation: ReactNode;
  children: ReactNode;
  searchSlot?: ReactNode;
  className?: string;
}

export function SettingsLayout({
  navigation,
  children,
  searchSlot,
  className = '',
}: SettingsLayoutProps) {
  return (
    <div className={`settings-container ${className}`.trim()}>
      {searchSlot && <div className="settings-search-container" style={{marginBottom: 20}}>{searchSlot}</div>}
      <div className="settings-layout">
        <aside className="settings-nav card" aria-label="Settings categories">
          {navigation}
        </aside>
        <div className="settings-content">
          {children}
        </div>
      </div>
    </div>
  );
}
