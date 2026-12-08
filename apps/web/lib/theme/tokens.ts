/**
 * Lyceum OS v26 — Pure Monochrome Luxury Design Tokens & 6-Theme Contract
 * Zero decorative emojis, zero neon lines, architectural hairline contrast.
 */

export const THEME_IDS = [
  'midnight',
  'white-nebula',
  'blue-orbit',
  'graphite',
  'aurora',
  'warm-charcoal',
  'obsidian',
  'alabaster',
  'cinematic',
  'light',
  'dark',
] as const;

export type ThemeId = typeof THEME_IDS[number];

export const WALLPAPER_IDS = [
  'starfield',
  'library',
  'rain',
  'alpine',
  'zen',
  'observatory',
  'blueprint',
  'none',
] as const;

export type WallpaperId = typeof WALLPAPER_IDS[number];
export type WallpaperIntensity = 'subtle' | 'balanced' | 'immersive';

export interface WallpaperConfig {
  id: WallpaperId;
  name: string;
  tag: string;
  desc: string;
  image?: string;
  previewBg: string;
}

export const WALLPAPERS: WallpaperConfig[] = [
  {
    id: 'starfield',
    name: 'Celestial Starfield',
    tag: 'ORIGINAL',
    desc: 'Calm deep-space starfield with slow meditative drift for deep focus.',
    previewBg: 'radial-gradient(circle at 30% 25%, #27272a, #09090b 75%)',
  },
  {
    id: 'library',
    name: 'Oxford Quiet Library',
    tag: 'READING',
    desc: 'Classical dim university hall with soft study lamp ambiance.',
    image: '/wallpapers/library.jpg',
    previewBg: '#141312',
  },
  {
    id: 'rain',
    name: 'Rain on Study Window',
    tag: 'FLOW STATE',
    desc: 'Peaceful monochrome rainy window overlooking a misty dusk horizon.',
    image: '/wallpapers/rain.jpg',
    previewBg: '#12151a',
  },
  {
    id: 'alpine',
    name: 'Alpine Dawn Mist',
    tag: 'CLARITY',
    desc: 'Serene monochrome mountain ridges emerging through quiet fog.',
    image: '/wallpapers/alpine.jpg',
    previewBg: '#16171a',
  },
  {
    id: 'zen',
    name: 'Kyoto Zen Sanctuary',
    tag: 'CALM',
    desc: 'Minimalist concrete and timber pavilion framing misty pines.',
    image: '/wallpapers/zen.jpg',
    previewBg: '#151716',
  },
  {
    id: 'observatory',
    name: 'Night Observatory',
    tag: 'STEM',
    desc: 'Minimalist astronomical dome beneath a fine monochrome starfield.',
    image: '/wallpapers/observatory.jpg',
    previewBg: '#0b0c10',
  },
  {
    id: 'blueprint',
    name: 'Fibonacci Blueprint',
    tag: 'ENGINEERING',
    desc: 'Hairline architectural drafting grid with golden-ratio geometry.',
    previewBg: 'linear-gradient(135deg, #121216 0%, #09090b 100%)',
  },
  {
    id: 'none',
    name: 'Pure Matte',
    tag: 'MINIMAL',
    desc: 'Zero wallpaper — pure solid architectural monochrome canvas.',
    previewBg: '#09090b',
  },
];

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  desc: string;
  category: 'cinematic' | 'light' | 'dark' | 'variant';
  previewBg: string;
  previewSide: string;
  previewCard: string;
  previewFg: string;
}

export const THEMES: ThemeConfig[] = [
  {
    id: 'midnight',
    name: 'Obsidian Black',
    desc: 'Signature deep monochrome dark workspace.',
    category: 'dark',
    previewBg: '#09090b',
    previewSide: '#0f0f12',
    previewCard: '#16161a',
    previewFg: '#f4f4f5',
  },
  {
    id: 'white-nebula',
    name: 'Alabaster White',
    desc: 'Crisp minimalist daylight paper workspace.',
    category: 'light',
    previewBg: '#f6f6f7',
    previewSide: '#ececee',
    previewCard: '#ffffff',
    previewFg: '#111113',
  },
  {
    id: 'blue-orbit',
    name: 'Midnight Slate',
    desc: 'Quiet deep twilight architectural slate.',
    category: 'variant',
    previewBg: '#070d17',
    previewSide: '#0c1422',
    previewCard: '#121d2f',
    previewFg: '#e6edf7',
  },
  {
    id: 'graphite',
    name: 'Graphite Carbon',
    desc: 'Soft studio carbon with balanced contrast.',
    category: 'dark',
    previewBg: '#121316',
    previewSide: '#181a1f',
    previewCard: '#202228',
    previewFg: '#f4f4f5',
  },
  {
    id: 'aurora',
    name: 'Deep Forest',
    desc: 'Calm botanical matte dark for long study sessions.',
    category: 'variant',
    previewBg: '#070f0b',
    previewSide: '#0c1711',
    previewCard: '#122119',
    previewFg: '#edf5f0',
  },
  {
    id: 'warm-charcoal',
    name: 'Warm Charcoal',
    desc: 'Editorial warm ink with soft parchment text.',
    category: 'variant',
    previewBg: '#0e0d0c',
    previewSide: '#151311',
    previewCard: '#1e1b18',
    previewFg: '#f5f2eb',
  },
];

export const tokens = {
  color: {
    bg: {
      canvas: 'var(--ly-color-bg-canvas)',
      subtle: 'var(--ly-color-bg-subtle)',
    },
    surface: {
      default: 'var(--ly-color-surface-default)',
      elevated: 'var(--ly-color-surface-elevated)',
      subtle: 'var(--ly-color-surface-subtle)',
      inset: 'var(--ly-color-surface-inset)',
      overlay: 'var(--ly-color-surface-overlay)',
      hover: 'var(--ly-color-surface-hover)',
      active: 'var(--ly-color-surface-active)',
    },
    text: {
      primary: 'var(--ly-color-text-primary)',
      secondary: 'var(--ly-color-text-secondary)',
      tertiary: 'var(--ly-color-text-tertiary)',
      muted: 'var(--ly-color-text-muted)',
      inverse: 'var(--ly-color-text-inverse)',
      brand: 'var(--ly-color-text-brand)',
    },
    border: {
      default: 'var(--ly-color-border-default)',
      subtle: 'var(--ly-color-border-subtle)',
      strong: 'var(--ly-color-border-strong)',
      focus: 'var(--ly-color-border-focus)',
    },
    primary: {
      base: 'var(--ly-color-primary-base)',
      hover: 'var(--ly-color-primary-hover)',
      active: 'var(--ly-color-primary-active)',
      subtle: 'var(--ly-color-primary-subtle)',
      contrast: 'var(--ly-color-primary-contrast)',
    },
    accent: {
      base: 'var(--ly-color-accent-base)',
      hover: 'var(--ly-color-accent-hover)',
      subtle: 'var(--ly-color-accent-subtle)',
    },
    status: {
      success: 'var(--ly-color-success-base)',
      successSubtle: 'var(--ly-color-success-subtle)',
      successText: 'var(--ly-color-success-text)',
      warning: 'var(--ly-color-warning-base)',
      warningSubtle: 'var(--ly-color-warning-subtle)',
      warningText: 'var(--ly-color-warning-text)',
      error: 'var(--ly-color-error-base)',
      errorSubtle: 'var(--ly-color-error-subtle)',
      errorText: 'var(--ly-color-error-text)',
      info: 'var(--ly-color-info-base)',
      infoSubtle: 'var(--ly-color-info-subtle)',
      infoText: 'var(--ly-color-info-text)',
    },
    focus: {
      ring: 'var(--ly-color-focus-ring)',
    },
    disabled: {
      surface: 'var(--ly-color-disabled-surface)',
      text: 'var(--ly-color-disabled-text)',
      border: 'var(--ly-color-disabled-border)',
    },
    card: {
      bg: 'var(--ly-color-card-bg)',
      border: 'var(--ly-color-card-border)',
      borderHover: 'var(--ly-color-card-border-hover)',
    },
    overlay: {
      backdrop: 'var(--ly-color-overlay-backdrop)',
    },
  },
  space: {
    0: 'var(--ly-space-0)',
    1: 'var(--ly-space-1)',
    2: 'var(--ly-space-2)',
    3: 'var(--ly-space-3)',
    4: 'var(--ly-space-4)',
    5: 'var(--ly-space-5)',
    6: 'var(--ly-space-6)',
    7: 'var(--ly-space-7)',
    8: 'var(--ly-space-8)',
    10: 'var(--ly-space-10)',
    12: 'var(--ly-space-12)',
    16: 'var(--ly-space-16)',
  },
  radius: {
    none: 'var(--ly-radius-none)',
    xs: 'var(--ly-radius-xs)',
    sm: 'var(--ly-radius-sm)',
    md: 'var(--ly-radius-md)',
    lg: 'var(--ly-radius-lg)',
    xl: 'var(--ly-radius-xl)',
    '2xl': 'var(--ly-radius-2xl)',
    '3xl': 'var(--ly-radius-3xl)',
    full: 'var(--ly-radius-full)',
  },
  typography: {
    fontFamily: {
      sans: 'var(--ly-font-family-sans)',
      mono: 'var(--ly-font-family-mono)',
      display: 'var(--ly-font-family-display)',
    },
    fontSize: {
      '2xs': 'var(--ly-font-size-2xs)',
      xs: 'var(--ly-font-size-xs)',
      sm: 'var(--ly-font-size-sm)',
      md: 'var(--ly-font-size-md)',
      base: 'var(--ly-font-size-base)',
      lg: 'var(--ly-font-size-lg)',
      xl: 'var(--ly-font-size-xl)',
      '2xl': 'var(--ly-font-size-2xl)',
      '3xl': 'var(--ly-font-size-3xl)',
      '4xl': 'var(--ly-font-size-4xl)',
      '5xl': 'var(--ly-font-size-5xl)',
      '6xl': 'var(--ly-font-size-6xl)',
    },
    fontWeight: {
      regular: 'var(--ly-font-weight-regular)',
      medium: 'var(--ly-font-weight-medium)',
      semibold: 'var(--ly-font-weight-semibold)',
      bold: 'var(--ly-font-weight-bold)',
      extrabold: 'var(--ly-font-weight-extrabold)',
      black: 'var(--ly-font-weight-black)',
    },
    lineHeight: {
      none: 'var(--ly-line-height-none)',
      tight: 'var(--ly-line-height-tight)',
      snug: 'var(--ly-line-height-snug)',
      normal: 'var(--ly-line-height-normal)',
      relaxed: 'var(--ly-line-height-relaxed)',
      loose: 'var(--ly-line-height-loose)',
    },
  },
  shadow: {
    sm: 'var(--ly-shadow-sm)',
    md: 'var(--ly-shadow-md)',
    lg: 'var(--ly-shadow-lg)',
    glow: 'var(--ly-shadow-glow)',
  },
  motion: {
    duration: {
      fast: 'var(--ly-motion-duration-fast)',
      normal: 'var(--ly-motion-duration-normal)',
      slow: 'var(--ly-motion-duration-slow)',
      ambient: 'var(--ly-motion-duration-ambient)',
    },
    ease: {
      default: 'var(--ly-motion-ease-default)',
      in: 'var(--ly-motion-ease-in)',
      out: 'var(--ly-motion-ease-out)',
      inOut: 'var(--ly-motion-ease-in-out)',
      soft: 'var(--ly-motion-ease-soft)',
    },
  },
  controlHeight: {
    sm: 'var(--ly-control-height-sm)',
    md: 'var(--ly-control-height-md)',
    lg: 'var(--ly-control-height-lg)',
  },
  iconSize: {
    xs: 'var(--ly-icon-size-xs)',
    sm: 'var(--ly-icon-size-sm)',
    md: 'var(--ly-icon-size-md)',
    lg: 'var(--ly-icon-size-lg)',
    xl: 'var(--ly-icon-size-xl)',
  },
  layout: {
    sidebarWidth: 'var(--ly-layout-sidebar-width)',
    maxWidth: 'var(--ly-layout-max-width)',
    authMaxWidth: 'var(--ly-layout-auth-max-width)',
    navHeight: 'var(--ly-layout-nav-height)',
  },
} as const;
