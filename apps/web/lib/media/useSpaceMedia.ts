'use client';

import {useState, useEffect, useMemo, useCallback} from 'react';
import {usePrefersReducedMotion} from '../accessibility/usePrefersReducedMotion';
import {SPACE_MEDIA_CATALOG, getSpaceMedia, getDefaultSpaceMedia} from './registry';
import type {SpaceMediaAsset, BandwidthMode} from './types';

const STORAGE_KEY = 'lyceum_space_media_id';
const BANDWIDTH_STORAGE_KEY = 'lyceum_bandwidth_mode';

export interface UseSpaceMediaResult {
  asset: SpaceMediaAsset;
  setAssetId: (id: string) => void;
  catalog: SpaceMediaAsset[];
  bandwidthMode: BandwidthMode;
  setBandwidthMode: (mode: BandwidthMode) => void;
  shouldPlayVideo: boolean;
  prefersReducedMotion: boolean;
  fallbackGradient: string;
}

export function useSpaceMedia(initialAssetId?: string): UseSpaceMediaResult {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [assetId, setAssetIdState] = useState<string>(() => initialAssetId || getDefaultSpaceMedia().id);
  const [bandwidthMode, setBandwidthModeState] = useState<BandwidthMode>('balanced');

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      const storedId = localStorage.getItem(STORAGE_KEY);
      if (storedId && getSpaceMedia(storedId)) {
        setAssetIdState(storedId);
      }
      const storedBw = localStorage.getItem(BANDWIDTH_STORAGE_KEY) as BandwidthMode | null;
      if (storedBw && ['high', 'balanced', 'low', 'offline'].includes(storedBw)) {
        setBandwidthModeState(storedBw);
      } else if ((navigator as any)?.connection?.saveData) {
        setBandwidthModeState('low');
      }
    } catch {}
  }, []);

  const setAssetId = useCallback((id: string) => {
    if (getSpaceMedia(id)) {
      setAssetIdState(id);
      try {
        localStorage.setItem(STORAGE_KEY, id);
      } catch {}
    }
  }, []);

  const setBandwidthMode = useCallback((mode: BandwidthMode) => {
    setBandwidthModeState(mode);
    try {
      localStorage.setItem(BANDWIDTH_STORAGE_KEY, mode);
    } catch {}
  }, []);

  const asset = useMemo(() => {
    return getSpaceMedia(assetId) || getDefaultSpaceMedia();
  }, [assetId]);

  const shouldPlayVideo = useMemo(() => {
    if (prefersReducedMotion) return false;
    if (bandwidthMode === 'low' || bandwidthMode === 'offline') return false;
    return asset.kind === 'video';
  }, [prefersReducedMotion, bandwidthMode, asset.kind]);

  return {
    asset,
    setAssetId,
    catalog: SPACE_MEDIA_CATALOG,
    bandwidthMode,
    setBandwidthMode,
    shouldPlayVideo,
    prefersReducedMotion,
    fallbackGradient: asset.fallbackGradient,
  };
}
