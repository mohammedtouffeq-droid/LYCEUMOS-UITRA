/**
 * Lyceum — Universal Learning OS
 * Mobile Space Media Registry
 * Phase 1 / Task 1.5
 */

import type {MobileSpaceMediaAsset} from './types';

export const MOBILE_SPACE_MEDIA: MobileSpaceMediaAsset[] = [
  {
    id: 'earth-blue-marble',
    title: 'Earth · Blue Marble',
    subtitle: 'Planet Earth from Space',
    fallbackColors: ['#0d2847', '#030a14'],
    credit: {
      organization: 'NASA / NOAA',
      missionOrTelescope: 'Suomi NPP',
      sourceIdentifier: 'PIA18033',
      license: 'Public Domain',
    },
    astronomicalSubject: 'Earth',
  },
  {
    id: 'mars-hubble',
    title: 'Mars · Close Approach',
    subtitle: 'Red Planet Atmosphere',
    fallbackColors: ['#682c1e', '#180907'],
    credit: {
      organization: 'NASA / ESA',
      missionOrTelescope: 'Hubble Space Telescope',
      sourceIdentifier: 'STScI-2016-15',
      license: 'Public Domain',
    },
    astronomicalSubject: 'Mars',
  },
  {
    id: 'jupiter-webb',
    title: 'Jupiter · Webb NIRCam',
    subtitle: 'Infrared Cloud Belts',
    fallbackColors: ['#464b58', '#0a0e16'],
    credit: {
      organization: 'NASA / ESA / CSA',
      missionOrTelescope: 'James Webb Space Telescope',
      sourceIdentifier: 'Webb NIRCam',
      license: 'Public Domain',
    },
    astronomicalSubject: 'Jupiter',
  },
];

export function getMobileSpaceMedia(id: string): MobileSpaceMediaAsset {
  return MOBILE_SPACE_MEDIA.find(m => m.id === id) || MOBILE_SPACE_MEDIA[0];
}
