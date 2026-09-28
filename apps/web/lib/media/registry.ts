/**
 * Lyceum — Universal Learning OS
 * Space Media Registry & Catalog
 * Phase 1 / Task 1.5
 *
 * All assets originate from NASA, ESA, and public-domain astronomical archives.
 * U.S. government works are generally in the public domain (Title 17, U.S. Code).
 */

import type {SpaceMediaAsset} from './types';

export const SPACE_MEDIA_CATALOG: SpaceMediaAsset[] = [
  {
    id: 'earth-blue-marble',
    title: 'Earth · Blue Marble',
    subtitle: 'High-definition composite from satellite radiometry',
    kind: 'image',
    src: '/media/space/earth-pia18033.webp',
    posterSrc: '/media/space/earth-pia18033.webp',
    fallbackGradient: 'radial-gradient(circle at 45% 45%, #2a689b 0%, #0d2847 48%, #030a14 78%)',
    credit: {
      organization: 'NASA / NOAA',
      missionOrTelescope: 'Suomi NPP / VIIRS',
      sourceIdentifier: 'NASA PIA18033',
      license: 'public-domain-nasa',
      licenseUrl: 'https://images.nasa.gov',
    },
    astronomicalSubject: 'Planet Earth',
    position: 'center center',
    filter: 'saturate(1.05) contrast(1.08)',
    lowBandwidthAltText: 'Satellite view of planet Earth illuminated in deep space.',
  },
  {
    id: 'earthrise-apollo8',
    title: 'Earthrise',
    subtitle: 'Iconic Apollo 8 photograph of Earth rising over the lunar limb',
    kind: 'image',
    src: '/media/space/earthrise-as08-14-2383.webp',
    posterSrc: '/media/space/earthrise-as08-14-2383.webp',
    fallbackGradient: 'linear-gradient(155deg, #0b1526 0%, #1a334d 45%, #050b12 85%)',
    credit: {
      organization: 'NASA',
      missionOrTelescope: 'Apollo 8',
      photographerOrPI: 'Bill Anders',
      sourceIdentifier: 'NASA AS08-14-2383',
      license: 'public-domain-nasa',
      licenseUrl: 'https://images.nasa.gov',
    },
    astronomicalSubject: 'Earth and the Lunar Horizon',
    position: '50% 55%',
    filter: 'contrast(1.08) saturate(0.96)',
    lowBandwidthAltText: 'Earth rising above the horizon of the Moon as seen by Apollo 8.',
  },
  {
    id: 'mars-hubble-2016',
    title: 'Mars · Close Approach',
    subtitle: 'Hubble Space Telescope high-resolution planetary portrait',
    kind: 'image',
    src: '/media/space/mars-hubble-2016.webp',
    posterSrc: '/media/space/mars-hubble-2016.webp',
    fallbackGradient: 'radial-gradient(circle at 50% 45%, #c8613d 0%, #682c1e 52%, #180907 82%)',
    credit: {
      organization: 'NASA / ESA',
      missionOrTelescope: 'Hubble Space Telescope (WFC3)',
      photographerOrPI: 'Hubble Heritage Team',
      sourceIdentifier: 'STScI-2016-15',
      license: 'public-domain-nasa',
      licenseUrl: 'https://hubblesite.org',
    },
    astronomicalSubject: 'Mars',
    position: 'center center',
    filter: 'saturate(1.08) contrast(1.08)',
    lowBandwidthAltText: 'High resolution full disc image of Mars showing polar ice cap and desert basins.',
  },
  {
    id: 'jupiter-webb-nircam',
    title: 'Jupiter · Webb NIRCam',
    subtitle: 'Infrared multi-wavelength atmospheric cloud and aurora detail',
    kind: 'image',
    src: '/media/space/jupiter-webb.webp',
    posterSrc: '/media/space/jupiter-webb.webp',
    fallbackGradient: 'radial-gradient(circle at 50% 50%, #c4ab8e 0%, #464b58 55%, #0a0e16 80%)',
    credit: {
      organization: 'NASA / ESA / CSA',
      missionOrTelescope: 'James Webb Space Telescope (NIRCam)',
      photographerOrPI: 'I. de Pater, T. Fouchet',
      sourceIdentifier: 'NASA Webb Jupiter NIRCam',
      license: 'public-domain-nasa',
      licenseUrl: 'https://webbtelescope.org',
    },
    astronomicalSubject: 'Jupiter and its rings',
    position: 'center center',
    filter: 'contrast(1.08) saturate(1.04)',
    lowBandwidthAltText: 'Infrared portrait of Jupiter revealing delicate rings, Great Red Spot, and auroras.',
  },
  {
    id: 'galactic-center-chandra',
    title: 'Galactic Center · X-Ray Panoramic',
    subtitle: 'Supermassive black hole and energetic galactic plane',
    kind: 'image',
    src: '/media/space/galactic-center-chandra.webp',
    posterSrc: '/media/space/galactic-center-chandra.webp',
    fallbackGradient: 'radial-gradient(ellipse at 50% 50%, #7d4474 0%, #201026 50%, #030206 80%)',
    credit: {
      organization: 'NASA / CXC',
      missionOrTelescope: 'Chandra X-ray Observatory',
      photographerOrPI: 'Q.D. Wang et al.',
      sourceIdentifier: 'Chandra Galactic Center Survey',
      license: 'public-domain-nasa',
      licenseUrl: 'https://chandra.harvard.edu',
    },
    astronomicalSubject: 'Milky Way Galactic Center (Sagittarius A*)',
    position: 'center center',
    filter: 'contrast(1.12) saturate(1.12)',
    lowBandwidthAltText: 'High energy X-ray scan of the dense center of the Milky Way galaxy.',
  },
  {
    id: 'sun-sdo-multispectral',
    title: 'Sun · Multi-Wavelength Atmosphere',
    subtitle: 'Extreme ultraviolet solar corona and magnetic loops',
    kind: 'image',
    src: '/media/space/sun-sdo-slices.webp',
    posterSrc: '/media/space/sun-sdo-slices.webp',
    fallbackGradient: 'radial-gradient(circle at 50% 50%, #fdb94e 0%, #bf4d1b 45%, #140905 75%)',
    credit: {
      organization: 'NASA / GSFC',
      missionOrTelescope: 'Solar Dynamics Observatory (AIA)',
      sourceIdentifier: 'SDO Multispectral Slices',
      license: 'public-domain-nasa',
      licenseUrl: 'https://sdo.gsfc.nasa.gov',
    },
    astronomicalSubject: 'The Sun',
    position: 'center center',
    filter: 'contrast(1.1) saturate(1.12)',
    lowBandwidthAltText: 'Composite view of the Sun showing distinct atmospheric temperature layers.',
  },
  {
    id: 'orbital-earth-video',
    title: 'Earth Orbit · Cinematic Flyover',
    subtitle: 'International Space Station orbital timelapse over nighttime city lights',
    kind: 'image',
    src: '/media/space/earth-pia18033.webp',
    posterSrc: '/media/space/earth-pia18033.webp',
    fallbackGradient: 'linear-gradient(135deg, #020712 0%, #09213f 50%, #030810 100%)',
    credit: {
      organization: 'NASA / ISS Crew Earth Observations',
      missionOrTelescope: 'International Space Station (ISS)',
      sourceIdentifier: 'NASA Gateway to Astronaut Photography',
      license: 'public-domain-nasa',
      licenseUrl: 'https://eol.jsc.nasa.gov',
    },
    astronomicalSubject: 'Low Earth Orbit (Nighttime)',
    durationSeconds: 15,
    lowBandwidthAltText: 'Cinematic video flyover of Earth from orbit with gentle auroral and city glows.',
  },
];

export function getSpaceMedia(id: string): SpaceMediaAsset | undefined {
  return SPACE_MEDIA_CATALOG.find(asset => asset.id === id);
}

export function getDefaultSpaceMedia(): SpaceMediaAsset {
  return SPACE_MEDIA_CATALOG[0];
}
