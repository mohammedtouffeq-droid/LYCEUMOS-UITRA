/**
 * Lyceum — Universal Learning OS
 * Web Design Tokens Contract & TypeScript Definitions
 * Phase 1 / Task 1.1
 */

export const THEME_IDS = [
  'midnight',
  'white-nebula',
  'graphite',
  'blue-orbit',
  'aurora',
  'cinematic',
  'light',
  'dark',
] as const;

export type ThemeId = typeof THEME_IDS[number];

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  desc: string;
  category: 'cinematic' | 'light' | 'dark' | 'variant';
}

export const THEMES: ThemeConfig[] = [
  {
    id: 'midnight',
    name: 'Midnight Space',
    desc: 'Deep black with dense moving stars and cosmic lighting.',
    category: 'cinematic',
  },
  {
    id: 'white-nebula',
    name: 'White Nebula',
    desc: 'Clean, luminous high-contrast day & classroom workspace.',
    category: 'light',
  },
  {
    id: 'graphite',
    name: 'Graphite',
    desc: 'Muted dark workspace with focused slate surfaces.',
    category: 'dark',
  },
  {
    id: 'blue-orbit',
    name: 'Blue Orbit',
    desc: 'Cool blue cinematic space with nebula ambiance.',
    category: 'variant',
  },
  {
    id: 'aurora',
    name: 'Aurora',
    desc: 'Deep-space emerald and teal aurora atmosphere.',
    category: 'variant',
  },
];

/**
 * Semantic CSS Variable references for direct usage in JS / inline-styles.
 */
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
