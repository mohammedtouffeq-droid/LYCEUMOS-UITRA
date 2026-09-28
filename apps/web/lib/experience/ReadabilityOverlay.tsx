'use client';

import React from 'react';
import {useTheme} from '../theme';

export interface ReadabilityOverlayProps {
  opacity?: number;
  gradient?: string;
  className?: string;
  children?: React.ReactNode;
}

export function ReadabilityOverlay({
  opacity = 0.75,
  gradient,
  className = '',
  children,
}: ReadabilityOverlayProps) {
  const {isLight} = useTheme();

  const defaultBackground = isLight
    ? 'linear-gradient(180deg, rgba(246,248,252,0.65) 0%, rgba(246,248,252,0.92) 100%)'
    : 'linear-gradient(180deg, rgba(4,6,12,0.45) 0%, rgba(4,6,12,0.85) 100%)';

  return (
    <div
      className={`readability-overlay ${className}`}
      style={{
        position: 'absolute',
        inset: 0,
        background: gradient || defaultBackground,
        opacity,
        pointerEvents: 'none',
        zIndex: 0,
      }}
      aria-hidden="true"
    >
      {children}
    </div>
  );
}
