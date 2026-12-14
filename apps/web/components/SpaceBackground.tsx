'use client';

import React, { useEffect, useState } from 'react';
import { useTheme, WALLPAPERS } from '../lib/theme';

export const WP_DIM_KEY = 'lyceum_wallpaper_dim_v33';
export const WP_DIM_EVENT = 'lyceum-wallpaper-dim';

export default function SpaceBackground() {
  const { wallpaper, wallpaperIntensity, isLight } = useTheme();
  const cfg = WALLPAPERS.find(w => w.id === wallpaper) || WALLPAPERS[0];
  const [userDim, setUserDim] = useState<number | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    function read() {
      try {
        const raw = localStorage.getItem(WP_DIM_KEY);
        setUserDim(raw === null ? null : Math.max(0, Math.min(0.85, Number(raw))));
      } catch {}
    }
    read();
    window.addEventListener(WP_DIM_EVENT, read);
    return () => window.removeEventListener(WP_DIM_EVENT, read);
  }, []);

  useEffect(() => {
    setImgFailed(false);
    if (!cfg.image || typeof window === 'undefined') return;
    const probe = new Image();
    probe.onerror = () => setImgFailed(true);
    probe.src = cfg.image;
  }, [cfg.image]);

  // PRO: photo is shown at (near) full strength; legibility comes from frosted cards + a soft edge vignette,
  // never from burying the picture under a heavy dark veil.
  const photoOpacity =
    wallpaperIntensity === 'subtle'
      ? isLight
        ? 0.32
        : 0.5
      : wallpaperIntensity === 'immersive'
      ? isLight
        ? 0.78
        : 1
      : isLight
      ? 0.55
      : 0.85;

  const defaultDim = wallpaperIntensity === 'subtle' ? 0.55 : wallpaperIntensity === 'immersive' ? 0.22 : 0.36;
  const dim = userDim ?? defaultDim;

  // Some source photos are very dark (library mean luma ~17/255); lift them so they are actually visible.
  const BRIGHT_BOOST: Record<string, number> = { library: 2.6, observatory: 2.2, rain: 1.6, alpine: 1.15, zen: 1 };
  const boost = BRIGHT_BOOST[wallpaper] ?? 1;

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
            filter: isLight
              ? `grayscale(0.7) brightness(${(1.25 * Math.min(boost, 1.6)).toFixed(2)}) contrast(0.95)`
              : `grayscale(0.2) contrast(1.06) brightness(${(1.04 * boost).toFixed(2)})`,
            transition: 'opacity 0.4s ease, background-image 0.4s ease',
          }}
        />
      )}
      {cfg.image && imgFailed && (
        <div style={{ position: 'absolute', inset: 0, background: cfg.previewBg, opacity: 0.9 }} />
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
              ? `radial-gradient(ellipse 90% 75% at 50% 40%, rgba(250,250,250,${(dim * 0.25).toFixed(3)}), rgba(250,250,250,${Math.min(0.9, dim * 1.15).toFixed(3)}))`
              : `radial-gradient(ellipse 90% 75% at 50% 40%, rgba(9,9,11,${(dim * 0.2).toFixed(3)}), rgba(9,9,11,${Math.min(0.9, dim * 1.15).toFixed(3)}))`,
          }}
        />
      )}
    </div>
  );
}
