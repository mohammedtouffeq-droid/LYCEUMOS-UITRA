/**
 * Lyceum — Universal Learning OS
 * Space Media Architecture & Types
 * Phase 1 / Task 1.5
 */

export type MediaKind = 'image' | 'video' | 'spectrum' | 'composite';

export type BandwidthMode = 'high' | 'balanced' | 'low' | 'offline';

export interface MediaCredit {
  organization: string;
  missionOrTelescope: string;
  photographerOrPI?: string;
  sourceIdentifier: string;
  license: 'public-domain-nasa' | 'public-domain-esa' | 'cc-by-4.0' | 'educational-fair-use';
  licenseUrl: string;
}

export interface SpaceMediaAsset {
  id: string;
  title: string;
  subtitle: string;
  kind: MediaKind;
  src: string;
  posterSrc: string;
  fallbackGradient: string;
  credit: MediaCredit;
  astronomicalSubject: string;
  position?: string;
  filter?: string;
  durationSeconds?: number;
  lowBandwidthAltText: string;
}

export interface SpaceMediaConfig {
  activeAssetId: string;
  bandwidthMode: BandwidthMode;
  allowVideoMotion: boolean;
  reducedMotionActive: boolean;
}
