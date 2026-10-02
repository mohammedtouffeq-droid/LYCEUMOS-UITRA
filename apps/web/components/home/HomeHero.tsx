'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';

export interface HomeHeroProps {
  isGuest: boolean;
  displayName?: string;
}

const NASA_STREAMS = [
  {
    id: 'universe',
    title: 'Deep Universe Flythrough',
    credit: 'NASA Scientific Visualization Studio',
    source: 'NASA SVS 14950 (1080p)',
    video: '/media/space/nasa-universe-flythrough-1080p.mp4',
    poster: '/media/space/galaxy-pia04623.webp',
    badge: 'COSMIC WEB OBSERVATION',
  },
  {
    id: 'earth',
    title: 'Earth Orbit & Atmosphere',
    credit: 'NASA SVS / Kel Elkins / William Putman',
    source: 'NASA SVS 5570 (1080p)',
    video: '/media/space/nasa-earth-spin-1080p.mp4',
    poster: '/media/space/earth-pia18033.webp',
    badge: 'PLANETARY OBSERVATION',
  },
];

export function HomeHero({ isGuest, displayName }: HomeHeroProps) {
  const [streamIndex, setStreamIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const currentStream = NASA_STREAMS[streamIndex];

  useEffect(() => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.play().catch(() => {});
    } else {
      videoRef.current.pause();
    }
  }, [isPlaying, streamIndex]);

  const togglePlayback = () => {
    setIsPlaying(prev => !prev);
  };

  return (
    <section
      className="nasa-cinematic-hero home-section-landmark"
      aria-label="Lyceum Learning Universe Hero"
      role="region"
    >
      {/* 1. Real NASA 1080p Video Canvas Background (Edge-to-Edge, Zero Middle Orb) */}
      <div className="hero-video-backdrop" aria-hidden="true">
        {!videoError ? (
          <video
            ref={videoRef}
            key={currentStream.video}
            className="hero-background-video"
            src={currentStream.video}
            poster={currentStream.poster}
            autoPlay
            loop
            muted
            playsInline
            preload="none"
            onError={() => setVideoError(true)}
          />
        ) : (
          <div
            className="hero-fallback-backdrop"
            style={{ backgroundImage: `url(${currentStream.poster})` }}
          />
        )}

        {/* High-Contrast Gradient Scrim: Guarantees 100% Left-Text Readability */}
        <div className="hero-scrim-left" />
        <div className="hero-scrim-vignette" />
      </div>

      {/* 2. Top Bar: Live NASA Documentary Attributions & Video Switcher */}
      <div className="hero-top-stream-bar">
        <div className="stream-badge-live">
          <span className="live-pulsing-dot" />
          <span>{currentStream.badge}</span>
        </div>

        <div className="stream-switcher-actions">
          <button
            type="button"
            className={`stream-tab-btn ${streamIndex === 0 ? 'active' : ''}`}
            onClick={() => {
              setStreamIndex(0);
              setVideoError(false);
            }}
          >
            Deep Universe
          </button>
          <button
            type="button"
            className={`stream-tab-btn ${streamIndex === 1 ? 'active' : ''}`}
            onClick={() => {
              setStreamIndex(1);
              setVideoError(false);
            }}
          >
            Earth Orbit
          </button>
          <button
            type="button"
            className="stream-ctrl-btn"
            onClick={togglePlayback}
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
            title={isPlaying ? 'Pause NASA Video' : 'Play NASA Video'}
          >
            {isPlaying ? '⏸ Pause' : '▶ Play'}
          </button>
        </div>
      </div>

      {/* 3. Hero Content Column: 100% Left-Aligned, 8pt Grid, High-Contrast */}
      <div className="hero-main-content">
        <div className="hero-eyebrow-tag">
          <span className="eyebrow-accent-line" />
          <span>GLOBAL LEARNING OS · 23 CANONICAL CURRICULA</span>
        </div>

        {isGuest ? (
          <>
            <h1 className="hero-main-title">
              The Unified Learning Cockpit for Serious Education.
            </h1>
            <p className="hero-lead-text">
              One coherent academic system spanning 23 canonical curricula, step-by-step
              multimodal lessons, adaptive practice loops, and structured collaborative study rooms.
            </p>
            <div className="hero-button-row">
              <Link className="btn-brand-primary" href="/visual-engine" style={{background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)', boxShadow: '0 4px 14px rgba(59, 130, 246, 0.4)'}}>
                🎨 3Blue1Brown Visual Engine
              </Link>
              <Link className="btn-brand-ghost" href="/tutor">
                AI Tutor
              </Link>
              <Link className="btn-brand-ghost" href="/video-lectures">
                Hindi Video Classes
              </Link>
              <Link className="btn-brand-ghost" href="/social" style={{borderColor: '#818cf8', color: '#c7d2fe'}}>
                💬 Friends & Chats
              </Link>
              <Link className="btn-brand-ghost" href="/account" style={{borderColor: '#ec4899', color: '#fbcfe8'}}>
                👤 Profile
              </Link>
              <Link className="btn-brand-ghost" href="/login">
                Sign In
              </Link>
            </div>
          </>
        ) : (
          <>
            <h1 className="hero-main-title">
              Welcome back, {displayName || 'Learner'}.
            </h1>
            <p className="hero-lead-text">
              Your real-time academic command center. Curriculum progression, daily practice
              reinforcement, and teacher interactions unified in one continuous mastery loop.
            </p>
            <div className="hero-button-row">
              <Link className="btn-brand-primary" href="/learning-os">
                Continue Learning Journey
              </Link>
              <Link className="btn-brand-ghost" href="/social" style={{borderColor: '#818cf8', color: '#c7d2fe'}}>
                💬 Friends & Chats
              </Link>
              <Link className="btn-brand-ghost" href="/account" style={{borderColor: '#ec4899', color: '#fbcfe8'}}>
                👤 Profile
              </Link>
              <Link className="btn-brand-ghost" href="/tutor">
                AI Tutor
              </Link>
            </div>
          </>
        )}

        {/* 4. Bottom Scientific Metadata Strip */}
        <div className="hero-data-strip">
          <div className="data-cell">
            <span className="data-val">23</span>
            <span className="data-lbl">Curricula</span>
          </div>
          <div className="data-cell">
            <span className="data-val">1080p</span>
            <span className="data-lbl">{currentStream.source}</span>
          </div>
          <div className="data-cell">
            <span className="data-val">Adaptive</span>
            <span className="data-lbl">Mastery Loops</span>
          </div>
          <div className="data-credit-cell">
            <span>{currentStream.credit}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
