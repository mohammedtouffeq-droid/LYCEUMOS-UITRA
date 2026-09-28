'use client';

import {useEffect, useState} from 'react';
import {useI18n} from '../i18n';
import {announceCelestialScene, CELESTIAL_SCENE_EVENT, SCENES, type CelestialSceneChange} from './CelestialStage';

function validSceneId(id: string | null) {
  return id && SCENES.some(scene => scene.id === id) ? id : SCENES[0].id;
}

function preload(url: string) {
  const image = new Image();
  image.src = url;
}

export default function CinematicScenePicker() {
  const {t} = useI18n();
  const [scene, setScene] = useState(SCENES[0].id);

  useEffect(() => {
    try {
      setScene(validSceneId(localStorage.getItem('lyceum_celestial_scene')));
    } catch {
      setScene(SCENES[0].id);
    }

    function onSceneChange(event: Event) {
      const detail = (event as CustomEvent<CelestialSceneChange>).detail;
      if (detail?.id) setScene(validSceneId(detail.id));
    }

    function onStorage(event: StorageEvent) {
      if (event.key === 'lyceum_celestial_scene') setScene(validSceneId(event.newValue));
    }

    window.addEventListener(CELESTIAL_SCENE_EVENT, onSceneChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(CELESTIAL_SCENE_EVENT, onSceneChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  function choose(id: string) {
    setScene(id);
    try {
      localStorage.setItem('lyceum_celestial_scene', id);
    } catch {
      // Scene still changes immediately when browser storage is unavailable.
    }
    announceCelestialScene({id, source: 'picker'});
  }

  const selectedScene = SCENES.find(item => item.id === scene) || SCENES[0];

  return (
    <div className="cinematic-picker-grid" aria-label={t('theme.scenesTitle')}>
      <span className="sr-only" role="status">{t('scene.selected', {name: selectedScene.name})}</span>
      {SCENES.map(item => (
        <button
          key={item.id}
          className={scene === item.id ? 'cinematic-picker-card selected' : 'cinematic-picker-card'}
          onClick={() => choose(item.id)}
          onPointerEnter={() => preload(item.image)}
          onFocus={() => preload(item.image)}
          type="button"
          aria-label={t('scene.select', {name: item.name})}
          aria-pressed={scene === item.id}
        >
          <span
            className={`cinematic-picker-thumb preview-${item.presentation}`}
            aria-hidden="true"
            style={{backgroundImage: `url("${item.image}"), ${item.fallback}`, backgroundPosition: item.position, backgroundSize: item.size, filter: item.filter}}
          />
          <span className="cinematic-picker-copy">
            <strong>{item.name}</strong>
            <small>{item.subtitle}</small>
            <small className="cinematic-picker-credit">{item.credit} · {item.source}</small>
          </span>
          <span className="presentation-badge">{item.presentation === 'full-frame' ? 'Wide' : 'Orb'}</span>
        </button>
      ))}
    </div>
  );
}
