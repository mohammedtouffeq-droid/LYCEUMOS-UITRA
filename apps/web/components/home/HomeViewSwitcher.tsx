'use client';

import React from 'react';
import Icon from '../Icons';

export type HomeViewMode = 'cockpit' | 'universe';

interface HomeViewSwitcherProps {
  currentMode: HomeViewMode;
  onModeChange: (mode: HomeViewMode) => void;
}

export function HomeViewSwitcher({ currentMode, onModeChange }: HomeViewSwitcherProps) {
  return (
    <nav
      className="home-view-switcher"
      aria-label="Home presentation layer"
      role="tablist"
    >
      <button
        type="button"
        role="tab"
        id="tab-cockpit"
        aria-selected={currentMode === 'cockpit'}
        aria-controls="panel-cockpit"
        className={`switcher-pill ${currentMode === 'cockpit' ? 'active' : ''}`}
        onClick={() => onModeChange('cockpit')}
      >
        <span className="switcher-icon" aria-hidden="true">◉</span>
        <span className="switcher-label">Learning Cockpit</span>
      </button>

      <button
        type="button"
        role="tab"
        id="tab-universe"
        aria-selected={currentMode === 'universe'}
        aria-controls="panel-universe"
        className={`switcher-pill ${currentMode === 'universe' ? 'active' : ''}`}
        onClick={() => onModeChange('universe')}
      >
        <Icon name="sparkles" size={14} />
        <span className="switcher-label">Lyceum Universe</span>
      </button>
    </nav>
  );
}
