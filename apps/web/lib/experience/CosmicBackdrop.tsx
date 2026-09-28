'use client';

import React from 'react';
import {useTheme} from '../theme';
import {usePrefersReducedMotion} from '../accessibility/usePrefersReducedMotion';
import {ReadabilityOverlay} from './ReadabilityOverlay';

export interface CosmicBackdropProps {
  density?: 'sparse' | 'normal' | 'dense';
  showAtmosphere?: boolean;
  showStars?: boolean;
  overlayOpacity?: number;
  className?: string;
  children?: React.ReactNode;
}

export function CosmicBackdrop({
  density = 'normal',
  showAtmosphere = true,
  showStars = true,
  overlayOpacity,
  className = '',
  children,
}: CosmicBackdropProps) {
  const {theme, isLight, isCinematic} = useTheme();
  const prefersReducedMotion = usePrefersReducedMotion();

  return (
    <div
      className={`cosmic-backdrop ${className}`}
      style={{
        position: 'relative',
        width: '100%',
        minHeight: '100%',
        backgroundColor: 'var(--ly-color-bg-canvas, #07090e)',
        overflow: 'hidden',
      }}
    >
      {/* 1. Atmospheric Ambient Glow Layer */}
      {showAtmosphere && (
        <div
          className="cosmic-atmosphere"
          style={{
            position: 'absolute',
            inset: 0,
            background: isLight
              ? 'radial-gradient(ellipse at 50% 15%, rgba(68,110,245,0.06) 0%, transparent 70%)'
              : isCinematic
              ? 'radial-gradient(ellipse at 50% 10%, rgba(38,62,118,0.22) 0%, rgba(7,9,14,0.02) 65%), radial-gradient(circle at 85% 85%, rgba(14,24,46,0.25) 0%, transparent 50%)'
              : 'radial-gradient(ellipse at 50% 15%, rgba(20,28,45,0.2) 0%, transparent 60%)',
            pointerEvents: 'none',
          }}
          aria-hidden="true"
        />
      )}

      {/* 2. Starfield Layer (CSS Token Driven) */}
      {showStars && !isLight && (
        <div
          className={`cosmic-stars ${prefersReducedMotion ? 'reduced-motion' : ''}`}
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'radial-gradient(1px 1px at 25px 35px, rgba(255,255,255,0.7), transparent), ' +
              'radial-gradient(1px 1px at 75px 120px, rgba(255,255,255,0.5), transparent), ' +
              'radial-gradient(1.5px 1.5px at 150px 80px, rgba(255,255,255,0.8), transparent), ' +
              'radial-gradient(1px 1px at 220px 190px, rgba(255,255,255,0.4), transparent), ' +
              'radial-gradient(1.5px 1.5px at 290px 45px, rgba(255,255,255,0.65), transparent)',
            backgroundSize: density === 'sparse' ? '380px 380px' : density === 'dense' ? '180px 180px' : '280px 280px',
            opacity: isCinematic ? 0.65 : 0.35,
            pointerEvents: 'none',
          }}
          aria-hidden="true"
        />
      )}

      {/* 3. Readability Protection Overlay */}
      <ReadabilityOverlay opacity={overlayOpacity} />

      {/* 4. Foreground Content */}
      <div style={{position: 'relative', zIndex: 1, width: '100%'}}>{children}</div>
    </div>
  );
}
