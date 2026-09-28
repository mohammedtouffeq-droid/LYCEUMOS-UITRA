/**
 * Lyceum — Universal Learning OS
 * Mobile Design Tokens Foundation (React Native / Expo)
 * Phase 1 / Task 1.1
 *
 * Semantic alignment with Web design tokens.
 */

export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const;

export const radius = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 10,
  lg: 14,
  xl: 18,
  '2xl': 24,
  '3xl': 32,
  full: 9999,
} as const;

export const typography = {
  fontSize: {
    '2xs': 10,
    xs: 11,
    sm: 12,
    md: 14,
    base: 16,
    lg: 18,
    xl: 21,
    '2xl': 24,
    '3xl': 29,
    '4xl': 38,
  },
  fontWeight: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    extrabold: '800' as const,
    black: '900' as const,
  },
  lineHeight: {
    tight: 16,
    normal: 22,
    relaxed: 26,
    loose: 32,
  },
} as const;

export const controlHeight = {
  sm: 34,
  md: 44,
  lg: 52,
} as const;

export const iconSize = {
  xs: 14,
  sm: 18,
  md: 22,
  lg: 28,
  xl: 36,
} as const;

export const motion = {
  duration: {
    fast: 150,
    normal: 250,
    slow: 400,
  },
} as const;

export const shadows = {
  sm: {
    shadowColor: '#000000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000000',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 8,
  },
} as const;

export const mobileTokens = {
  spacing,
  radius,
  typography,
  controlHeight,
  iconSize,
  motion,
  shadows,
} as const;
