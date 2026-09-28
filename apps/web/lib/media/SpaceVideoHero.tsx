'use client';

import React, {useState, useRef, useEffect} from 'react';
import type {SpaceMediaAsset} from './types';
import {useSpaceMedia} from './useSpaceMedia';

export interface SpaceVideoHeroProps {
  asset?: SpaceMediaAsset;
  showCredit?: boolean;
  className?: string;
  children?: React.ReactNode;
}

export function SpaceVideoHero({asset: explicitAsset, showCredit = true, className = '', children}: SpaceVideoHeroProps) {
  const {asset: defaultAsset, shouldPlayVideo, prefersReducedMotion} = useSpaceMedia();
  const activeAsset = explicitAsset || defaultAsset;
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [videoError, setVideoError] = useState(false);

  useEffect(() => {
    if (videoRef.current) {
      if (shouldPlayVideo && !videoError) {
        videoRef.current.play().catch(() => {
          // Handled gracefully: browsers blocking autoplay fall back to poster
        });
      } else {
        videoRef.current.pause();
      }
    }
  }, [shouldPlayVideo, videoError]);

  return (
    <div
      className={`space-video-hero ${className}`}
      style={{
        position: 'relative',
        overflow: 'hidden',
        background: activeAsset.fallbackGradient,
      }}
    >
      {/* Visual Media Layer */}
      {shouldPlayVideo && !videoError ? (
        <video
          ref={videoRef}
          src={activeAsset.src}
          poster={activeAsset.posterSrc}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          onLoadedData={() => setVideoLoaded(true)}
          onError={() => setVideoError(true)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: videoLoaded ? 1 : 0,
            transition: 'opacity 0.6s ease',
            pointerEvents: 'none',
          }}
          aria-hidden="true"
        />
      ) : (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url(${activeAsset.posterSrc})`,
            backgroundPosition: activeAsset.position || 'center',
            backgroundSize: 'cover',
            filter: activeAsset.filter || 'none',
            pointerEvents: 'none',
          }}
          aria-hidden="true"
        />
      )}

      {/* Readability Contrast Scrim Layer */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, rgba(4,6,12,0.45) 0%, rgba(4,6,12,0.85) 100%)',
          pointerEvents: 'none',
        }}
        aria-hidden="true"
      />

      {/* Content Slot */}
      <div style={{position: 'relative', zIndex: 1}}>{children}</div>

      {/* Public Domain Attribution Credit */}
      {showCredit && (
        <aside
          style={{
            position: 'absolute',
            bottom: 8,
            right: 12,
            zIndex: 2,
            fontSize: 10,
            letterSpacing: '0.04em',
            color: 'var(--ly-color-text-muted, rgba(255,255,255,0.5))',
            pointerEvents: 'auto',
          }}
          aria-label="Image source and astronomical attribution"
        >
          <span>
            {activeAsset.credit.organization} · {activeAsset.credit.missionOrTelescope} (
            <a
              href={activeAsset.credit.licenseUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{color: 'inherit', textDecoration: 'underline'}}
            >
              Public Domain
            </a>
            )
          </span>
        </aside>
      )}
    </div>
  );
}
