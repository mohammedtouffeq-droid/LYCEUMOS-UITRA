'use client';

import React from 'react';
import type {GridColumns} from './types';

export interface ResponsiveGridProps {
  cols?: GridColumns;
  gap?: 'sm' | 'md' | 'lg';
  className?: string;
  children: React.ReactNode;
}

const GAP_STYLES: Record<string, string> = {
  sm: 'var(--ly-spacing-sm, 8px)',
  md: 'var(--ly-spacing-md, 16px)',
  lg: 'var(--ly-spacing-lg, 24px)',
};

export function ResponsiveGrid({
  cols = 3,
  gap = 'md',
  className = '',
  children,
}: ResponsiveGridProps) {
  const getGridTemplate = () => {
    if (cols === 'auto') return 'repeat(auto-fill, minmax(280px, 1fr))';
    if (cols === 'wide-first') return 'repeat(auto-fit, minmax(320px, 1fr))';
    return `repeat(${cols}, minmax(0, 1fr))`;
  };

  return (
    <div
      className={`responsive-grid grid-cols-${cols} ${className}`}
      style={{
        display: 'grid',
        gridTemplateColumns: getGridTemplate(),
        gap: GAP_STYLES[gap] || GAP_STYLES.md,
        width: '100%',
      }}
    >
      {children}
    </div>
  );
}
