'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { useI18n } from '../i18n';
import Icon from './Icons';

const SPACE_MEDIA = {
  universeVideo: '/media/space/nasa-universe-flythrough-1080p.mp4',
  earthVideo: '/media/space/nasa-earth-spin-1080p.mp4',
  earth: '/media/space/earth-pia18033.webp',
  earthrise: '/media/space/earthrise-as08-14-2383.webp',
  mars: '/media/space/mars-hubble-2016.webp',
  jupiter: '/media/space/jupiter-webb.webp',
  moon: '/media/space/moon-lro.webp',
  galaxyCenter: '/media/space/galactic-center-chandra.webp',
  milkyWay: '/media/space/milky-way-pia03239.webp',
  galaxy: '/media/space/galaxy-pia04623.webp',
  sun: '/media/space/sun-sdo-slices.webp',
} as const;

export const CELESTIAL_SCENE_EVENT = 'lyceum-celestial-change';
export type CelestialSceneChange = { id: string; source: 'picker' | 'stage' };

export function announceCelestialScene(detail: CelestialSceneChange) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<CelestialSceneChange>(CELESTIAL_SCENE_EVENT, { detail }));
  }
}

type SceneKind = 'planet' | 'scene' | 'galaxy' | 'universe' | 'star';
export type ScenePresentation = 'orb' | 'full-frame';

export type CelestialScene = {
  id: string;
  name: string;
  subtitle: string;
  kind: SceneKind;
  presentation: ScenePresentation;
  image: string;
  video?: string;
  position: string;
  size: string;
  filter: string;
  fallback: string;
  credit: string;
  source: string;
};

export const SCENES: CelestialScene[] = [
  {
    id: 'nasa-universe-flythrough',
    name: 'Deep Universe · Galaxies Flythrough',
    subtitle: 'Cosmic Web of Visible Galaxies',
    kind: 'universe',
    presentation: 'full-frame',
    video: SPACE_MEDIA.universeVideo,
    image: SPACE_MEDIA.galaxy,
    position: '50% 50%',
    size: 'cover',
    filter: 'contrast(1.1) saturate(1.05)',
    fallback: 'radial-gradient(circle at 50% 50%, #0c1527 0%, #03060d 75%)',
    credit: 'NASA Scientific Visualization Studio',
    source: 'NASA SVS 14950 (1080p)',
  },
  {
    id: 'nasa-earth-orbit',
    name: 'Earth · Orbit Visualization',
    subtitle: 'Atmosphere, Clouds & City Lights',
    kind: 'planet',
    presentation: 'orb',
    video: SPACE_MEDIA.earthVideo,
    image: SPACE_MEDIA.earth,
    position: '50% 50%',
    size: 'cover',
    filter: 'saturate(1.08) contrast(1.10)',
    fallback: 'linear-gradient(145deg, #1b5380, #081e38 60%, #030a14)',
    credit: 'NASA SVS / Kel Elkins / William Putman',
    source: 'NASA SVS 5570 (1080p)',
  },
  {
    id: 'earthrise',
    name: 'Earthrise',
    subtitle: 'Apollo 8 photograph',
    kind: 'scene',
    presentation: 'full-frame',
    image: SPACE_MEDIA.earthrise,
    position: '50% 56%',
    size: 'cover',
    filter: 'contrast(1.08) saturate(.95)',
    fallback: 'linear-gradient(160deg,#0b1220,#24405c)',
    credit: 'NASA / Bill Anders / Apollo 8',
    source: 'NASA AS08-14-2383',
  },
  {
    id: 'earth-blue-marble',
    name: 'Earth · Blue Marble',
    subtitle: 'Satellite Composite',
    kind: 'planet',
    presentation: 'orb',
    image: SPACE_MEDIA.earth,
    position: '50% 50%',
    size: 'cover',
    filter: 'saturate(1.06) contrast(1.08)',
    fallback: 'linear-gradient(145deg,#2775a8,#0b315c 58%,#061326)',
    credit: 'NASA / Suomi NPP / VIIRS',
    source: 'NASA PIA18033',
  },
  {
    id: 'mars-hubble',
    name: 'Mars · Hubble',
    subtitle: 'Hubble Space Telescope',
    kind: 'planet',
    presentation: 'orb',
    image: SPACE_MEDIA.mars,
    position: '50% 50%',
    size: 'cover',
    filter: 'saturate(1.08) contrast(1.08)',
    fallback: 'linear-gradient(145deg,#d87348,#74321f 66%,#241513)',
    credit: 'NASA / ESA / Hubble Heritage',
    source: 'NASA Hubble Portrait',
  },
  {
    id: 'jupiter-webb',
    name: 'Jupiter · Webb NIRCam',
    subtitle: 'Infrared Auroras & Cloud Belts',
    kind: 'planet',
    presentation: 'orb',
    image: SPACE_MEDIA.jupiter,
    position: '50% 50%',
    size: 'cover',
    filter: 'contrast(1.08) saturate(1.03)',
    fallback: 'linear-gradient(160deg,#b8a080,#4b5260 62%,#0a111c)',
    credit: 'NASA / ESA / CSA / STScI',
    source: 'NASA Webb Jupiter NIRCam',
  },
  {
    id: 'milky-way',
    name: 'Milky Way · Infrared Plane',
    subtitle: 'Spitzer Space Telescope',
    kind: 'galaxy',
    presentation: 'full-frame',
    image: SPACE_MEDIA.milkyWay,
    position: '50% 50%',
    size: 'cover',
    filter: 'contrast(1.08) saturate(1.12)',
    fallback: 'radial-gradient(ellipse,#8b4f42,transparent 58%),#04050b',
    credit: 'NASA / JPL-Caltech / U. Wisconsin',
    source: 'NASA PIA03239',
  },
  {
    id: 'galactic-center',
    name: 'Galactic Center · X-ray',
    subtitle: 'Chandra High-Energy View',
    kind: 'galaxy',
    presentation: 'full-frame',
    image: SPACE_MEDIA.galaxyCenter,
    position: '50% 50%',
    size: 'cover',
    filter: 'contrast(1.12) saturate(1.12)',
    fallback: 'radial-gradient(ellipse,#7c4a74,#08050d 62%)',
    credit: 'NASA / UMass / D. Wang et al.',
    source: 'NASA Chandra Galactic Center',
  },
];

function sceneIndex(id: string | null) {
  const index = SCENES.findIndex(scene => scene.id === id);
  return index < 0 ? 0 : index;
}

export interface CelestialStageProps {
  compact?: boolean;
}

export default function CelestialStage({ compact = false }: CelestialStageProps) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const [locked, setLocked] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [visible, setVisible] = useState(true);
  const [videoError, setVideoError] = useState(false);
  const indexRef = useRef(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scene = SCENES[index] || SCENES[0];

  useEffect(() => {
    try {
      const saved = localStorage.getItem('lyceum_celestial_scene');
      const initialIndex = sceneIndex(saved);
      indexRef.current = initialIndex;
      setIndex(initialIndex);
    } catch {
      indexRef.current = 0;
      setIndex(0);
    }

    function onSceneChange(event: Event) {
      const detail = (event as CustomEvent<CelestialSceneChange>).detail;
      if (!detail?.id || detail.source === 'stage') return;
      const nextIndex = sceneIndex(detail.id);
      indexRef.current = nextIndex;
      setIndex(nextIndex);
      setLocked(true);
    }

    function onStorage(event: StorageEvent) {
      if (event.key !== 'lyceum_celestial_scene') return;
      const nextIndex = sceneIndex(event.newValue);
      indexRef.current = nextIndex;
      setIndex(nextIndex);
      setLocked(true);
    }

    window.addEventListener(CELESTIAL_SCENE_EVENT, onSceneChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(CELESTIAL_SCENE_EVENT, onSceneChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setReducedMotion(motionQuery.matches);
    const syncVisibility = () => setVisible(document.visibilityState === 'visible');
    syncMotion();
    syncVisibility();
    motionQuery.addEventListener('change', syncMotion);
    document.addEventListener('visibilitychange', syncVisibility);
    return () => {
      motionQuery.removeEventListener('change', syncMotion);
      document.removeEventListener('visibilitychange', syncVisibility);
    };
  }, []);

  // Sync video play/pause
  useEffect(() => {
    if (!videoRef.current) return;
    if (reducedMotion || !visible || !isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play().catch(() => {
        // Autoplay may require user gesture on some browsers
      });
    }
  }, [reducedMotion, visible, isPlaying, index]);

  // Auto-advance scenes only if locked is false and reduced motion is off
  useEffect(() => {
    if (locked || reducedMotion || !visible || scene.video) return;
    const timer = window.setInterval(() => {
      const nextIndex = (indexRef.current + 1) % SCENES.length;
      indexRef.current = nextIndex;
      setIndex(nextIndex);
      announceCelestialScene({ id: SCENES[nextIndex].id, source: 'stage' });
    }, 20000);
    return () => window.clearInterval(timer);
  }, [locked, reducedMotion, visible, scene.video]);

  const selectScene = (sceneId: string) => {
    const idx = sceneIndex(sceneId);
    indexRef.current = idx;
    setIndex(idx);
    setLocked(true);
    setVideoError(false);
    try {
      localStorage.setItem('lyceum_celestial_scene', sceneId);
    } catch {}
    announceCelestialScene({ id: sceneId, source: 'stage' });
  };

  const togglePlayback = () => {
    setIsPlaying(prev => !prev);
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play().catch(() => {});
      }
    }
  };

  const style = useMemo(
    () =>
      ({
        '--scene-image': `url("${scene.image}")`,
        '--scene-position': scene.position,
        '--scene-size': scene.size,
        '--scene-filter': scene.filter,
        '--scene-fallback': scene.fallback,
      } as CSSProperties),
    [scene]
  );

  return (
    <figure
      className={`celestial-stage-v2 cinematic-stage presentation-${scene.presentation} ${
        compact ? 'compact-stage' : ''
      }`}
      aria-label={`NASA Celestial View: ${scene.name}`}
    >
      <div className="stage-viewport" aria-hidden="true">
        {scene.video && !videoError && !reducedMotion ? (
          <div className={`scene-video-frame presentation-${scene.presentation}`}>
            <video
              ref={videoRef}
              key={scene.video}
              className="celestial-video-element"
              src={scene.video}
              poster={scene.image}
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              onError={() => setVideoError(true)}
            />
            {scene.presentation === 'orb' && (
              <>
                <div className="scene-atmosphere-orb" />
                <div className="scene-shadow-orb" />
              </>
            )}
          </div>
        ) : (
          <div
            key={scene.id}
            className={`celestial-hero cinematic-scene scene-${scene.kind}`}
            style={style}
          >
            <div className="scene-real-media" />
            <div className="scene-atmosphere" />
            <div className="scene-specular" />
          </div>
        )}
      </div>

      {/* Sleek Stage Header Controls */}
      <div className="stage-top-bar">
        <div className="stage-live-badge">
          <span className="live-dot" />
          <span>{scene.video ? 'NASA LIVE VIDEO' : 'NASA CAPTURE'}</span>
        </div>

        <div className="stage-controls">
          {scene.video && (
            <button
              type="button"
              className="stage-ctrl-btn"
              onClick={togglePlayback}
              aria-label={isPlaying ? 'Pause space video' : 'Play space video'}
              title={isPlaying ? 'Pause NASA Video' : 'Play NASA Video'}
            >
              <Icon name={isPlaying ? 'pause' : 'play'} size={14} />
            </button>
          )}

          <button
            type="button"
            className={`stage-ctrl-btn ${locked ? 'active' : ''}`}
            onClick={() => setLocked(val => !val)}
            aria-pressed={locked}
            aria-label={locked ? t('scene.resume') : t('scene.lock')}
            title={locked ? 'Auto-rotation locked' : 'Lock current view'}
          >
            <Icon name={locked ? 'lock' : 'rotate'} size={14} />
          </button>
        </div>
      </div>

      {/* Stage Bottom Metadata & Quick Switcher */}
      <figcaption className="stage-bottom-bar">
        <div className="scene-info-block">
          <span className="scene-title">{scene.name}</span>
          <span className="scene-credit-line">{scene.credit} · {scene.source}</span>
        </div>

        {/* Quick NASA Stream Selector */}
        <div className="scene-quick-switcher" role="tablist" aria-label="Select NASA Observation">
          <button
            type="button"
            role="tab"
            aria-selected={scene.id === 'nasa-universe-flythrough'}
            className={`scene-pill ${scene.id === 'nasa-universe-flythrough' ? 'active' : ''}`}
            onClick={() => selectScene('nasa-universe-flythrough')}
          >
            Universe Flythrough
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={scene.id === 'nasa-earth-orbit'}
            className={`scene-pill ${scene.id === 'nasa-earth-orbit' ? 'active' : ''}`}
            onClick={() => selectScene('nasa-earth-orbit')}
          >
            Earth Orbit
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={scene.id === 'earthrise'}
            className={`scene-pill ${scene.id === 'earthrise' ? 'active' : ''}`}
            onClick={() => selectScene('earthrise')}
          >
            Earthrise
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={scene.id === 'mars-hubble'}
            className={`scene-pill ${scene.id === 'mars-hubble' ? 'active' : ''}`}
            onClick={() => selectScene('mars-hubble')}
          >
            Mars Hubble
          </button>
        </div>
      </figcaption>
    </figure>
  );
}
