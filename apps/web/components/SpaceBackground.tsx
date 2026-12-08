'use client';

import React from 'react';
import { useTheme, WALLPAPERS } from '../lib/theme';

export default function SpaceBackground() {
  const { wallpaper, wallpaperIntensity, isLight } = useTheme();
  const cfg = WALLPAPERS.find(w => w.id === wallpaper) || WALLPAPERS[0];

  const photoOpacity =
    wallpaperIntensity === 'subtle'
      ? isLight
        ? 0.14
        : 0.24
      : wallpaperIntensity === 'immersive'
      ? isLight
        ? 0.34
        : 0.56
      : isLight
      ? 0.22
      : 0.38;

  const starOpacity =
    wallpaperIntensity === 'subtle' ? 0.38 : wallpaperIntensity === 'immersive' ? 0.85 : 0.62;

  return (
    <div className="lyceum-matte-backdrop" aria-hidden="true">
      {/* 1. Original Signature Monochrome Deep-Space Starfield (Zero Neon Colors) */}
      {wallpaper === 'starfield' && (
        <div
          className="ly-mono-starfield"
          style={{
            opacity: isLight ? starOpacity * 0.25 : starOpacity,
            filter: isLight ? 'invert(1)' : 'none',
          }}
        >
          <div className="ly-stars-layer ly-stars-sm" />
          <div className="ly-stars-layer ly-stars-md" />
          <div className="ly-stars-layer ly-stars-lg" />
          <div className="ly-lunar-horizon" />
        </div>
      )}

      {/* 2. Photorealistic Curated Study Wallpapers (Zero Cars, Calm Atmospheric Focus) */}
      {cfg.image && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url(${cfg.image})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            opacity: photoOpacity,
            filter: isLight ? 'grayscale(0.95) brightness(1.35) contrast(0.9)' : 'grayscale(0.35) contrast(1.04)',
            transition: 'opacity 0.4s ease, background-image 0.4s ease',
          }}
        />
      )}

      {/* 3. Architectural Fibonacci Blueprint Drafting Surface */}
      {wallpaper === 'blueprint' && (
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          style={{
            position: 'absolute',
            inset: 0,
            opacity: isLight ? 0.14 : wallpaperIntensity === 'immersive' ? 0.32 : 0.2,
          }}
        >
          <defs>
            <pattern id="ly-bp-grid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M 48 0 L 0 0 0 48" fill="none" stroke="currentColor" strokeWidth="0.6" opacity="0.35" />
            </pattern>
          </defs>
          <rect width="1440" height="900" fill="url(#ly-bp-grid)" />
          <g fill="none" stroke="currentColor" strokeWidth="0.9" opacity="0.45">
            <circle cx="1060" cy="440" r="340" strokeDasharray="6 6" />
            <circle cx="1060" cy="440" r="210" />
            <circle cx="1060" cy="440" r="130" strokeDasharray="3 5" />
            <circle cx="1060" cy="440" r="80" />
            <line x1="0" y1="440" x2="1440" y2="440" opacity="0.35" />
            <line x1="1060" y1="0" x2="1060" y2="900" opacity="0.35" />
            <path d="M 1060 440 A 80 80 0 0 1 1140 360 A 130 130 0 0 1 1270 490 A 210 210 0 0 1 1060 700 A 340 340 0 0 1 720 360" strokeWidth="1.2" opacity="0.6" />
          </g>
        </svg>
      )}

      {/* Subtle Edge Contrast Veil ensuring 100% crisp text legibility across all 6 themes */}
      {wallpaper !== 'none' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: isLight
              ? 'radial-gradient(ellipse 85% 65% at 50% 35%, rgba(250,250,250,0.45), rgba(250,250,250,0.82))'
              : 'radial-gradient(ellipse 85% 65% at 50% 35%, rgba(9,9,11,0.28), rgba(9,9,11,0.72))',
          }}
        />
      )}
    </div>
  );
}
