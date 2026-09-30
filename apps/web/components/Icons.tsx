// Zero-dependency SVG icon set. No npm package required, so nothing to
// install and nothing that can fail to resolve — just inline vector paths.
// Replaces the Unicode symbol glyphs (⌂ ✦ ✓ ◆ …) that made the sidebar
// look like placeholder text instead of a designed product.
import type {SVGProps} from 'react';

const paths: Record<string, string> = {
  home: 'M4 11.5 12 4l8 7.5 M6 10v9a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-9 M10 20v-6h4v6',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M14.5 9.5 13 13l-3.5 1.5L11 11l3.5-1.5Z',
  check: 'M20 6.5 9.5 17 4 11.5',
  layers: 'M12 3 3 8l9 5 9-5-9-5Z M3 13l9 5 9-5 M3 18l9 5 9-5',
  sparkles: 'M12 3v4 M12 17v4 M3 12h4 M17 12h4 M6 6l2.5 2.5 M15.5 15.5 18 18 M18 6l-2.5 2.5 M8.5 15.5 6 18',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z M6 11v1a6 6 0 0 0 12 0v-1 M12 18v3',
  network: 'M12 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z M5 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z M19 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z M12 8v4l-6 4 M12 12l6 4',
  users: 'M8 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z M2.5 20c.5-3.5 3-5.5 5.5-5.5S13 16.5 13.5 20 M16 6.5a2.8 2.8 0 1 1 0 5.6 M15 14.2c2.2.3 4 2 4.5 5.3',
  message: 'M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-4.5 3.5V17H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
  book: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z M4 20.5A2.5 2.5 0 0 1 6.5 18H20',
  rocket: 'M13.5 3.5c3 .5 5 2.5 5.5 5.5-2 3-4.5 6-8.5 9.5-1-2-2-3-3.5-3.5C10.5 11 12 8 13.5 3.5Z M8.5 15c-2 .3-3 1.5-3.5 4 2.5-.5 3.7-1.5 4-3.5 M14 9.5a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6Z',
  cap: 'M2.5 9 12 4.5 21.5 9 12 13.5 2.5 9Z M6 11v4.5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V11 M21.5 9v6',
  heart: 'M12 20.2S3.5 15 3.5 9a4.5 4.5 0 0 1 8.5-2 4.5 4.5 0 0 1 8.5 2c0 6-8.5 11.2-8.5 11.2Z',
  gear: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z M12 2.5v2.6 M12 18.9v2.6 M4.9 5 6.8 6.9 M17.2 17.1l1.9 1.9 M2.5 12h2.6 M18.9 12h2.6 M4.9 19 6.8 17.1 M17.2 6.9l1.9-1.9',
  sliders: 'M4 6h8 M16 6h4 M4 12h4 M12 12h8 M4 18h11 M19 18h1 M12 4v4 M8 10v4 M17 16v4',
  square: 'M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5Z M8.5 12.5l2.3 2.3L16 9.5',
  menu: 'M4 7h16 M4 12h16 M4 17h16',
  close: 'M6 6l12 12 M18 6 6 18',
  chevron: 'M9 6l6 6-6 6',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3 M5 10h14v11H5Z',
  rotate: 'M20 11a8 8 0 1 0-2 5 M20 5v6h-6',
  search: 'M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z M16 16l4.5 4.5',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M4 20c0-3.5 3.5-6 8-6s8 2.5 8 6',
  bell: 'M18 16v-5a6 6 0 1 0-12 0v5l-2 2h16l-2-2Z M10 20a2 2 0 0 0 4 0',
  video: 'M23 7l-7 5 7 5V7z M1 5h15v14H1z',
  info: 'M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10zm0-11v6m0-8h.01',
  clock: 'M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10zm0-16v6l4 2',
  award: 'M12 15a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M8.21 13.89L7 23l5-3 5 3-1.21-9.12',
  terminal: 'M4 17l6-5-6-5 M12 19h8',
  code: 'M16 18l6-6-6-6 M8 6l-6 6 6 6',
};

export type IconName = keyof typeof paths;

export function Icon({name, size = 18, ...rest}: {name: IconName; size?: number} & SVGProps<SVGSVGElement>) {
  const d = paths[name] || paths.sparkles;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      {d.split(' M').map((seg, i) => <path key={i} d={i === 0 ? seg : 'M' + seg} />)}
    </svg>
  );
}

export default Icon;
