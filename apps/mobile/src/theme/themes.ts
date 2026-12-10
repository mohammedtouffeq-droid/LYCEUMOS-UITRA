/**
 * Lyceum — Universal Learning OS
 * Mobile Theme System (React Native)
 * Phase 1 / Task 1.1
 *
 * Core themes: Light, Dark, Lyceum Cinematic.
 * Exact semantic alignment with Web tokens.
 */

export interface ThemeColors {
  bg: {
    canvas: string;
    subtle: string;
    surface: string;
  };
  surface: {
    default: string;
    elevated: string;
    subtle: string;
    inset: string;
    overlay: string;
  };
  text: {
    primary: string;
    secondary: string;
    muted: string;
    inverse: string;
    brand: string;
    accent: string;
  };
  badge: {
    bg: string;
    border: string;
    text: string;
  };
  border: {
    default: string;
    subtle: string;
    strong: string;
  };
  primary: {
    base: string;
    hover: string;
    contrast: string;
    subtle: string;
  };
  accent: {
    base: string;
    subtle: string;
  };
  status: {
    success: {
      base: string;
      text: string;
      subtle: string;
      border: string;
    };
    warning: {
      base: string;
      text: string;
      subtle: string;
      border: string;
    };
    error: {
      base: string;
      text: string;
      subtle: string;
      border: string;
    };
    info: {
      base: string;
      text: string;
      subtle: string;
      border: string;
    };
  };
  card: {
    bg: string;
    border: string;
  };
  nav: {
    bg: string;
    border: string;
    active: string;
    muted: string;
  };
  notice: {
    bg: string;
    border: string;
    text: string;
  };
}

export interface LyceumMobileTheme {
  id: string;
  name: string;
  isDark: boolean;
  colors: ThemeColors;
}

/**
 * 1. LYCEUM CINEMATIC SPACE THEME (Midnight)
 */
export const cinematicTheme: LyceumMobileTheme = {
  id: 'midnight',
  name: 'Midnight Space',
  isDark: true,
  colors: {
    bg: {
      canvas: '#010205',
      subtle: '#060913',
      surface: '#090d15',
    },
    surface: {
      default: '#090d15',
      elevated: '#0f1422',
      subtle: 'rgba(255, 255, 255, 0.05)',
      inset: '#04060b',
      overlay: 'rgba(6, 8, 14, 0.95)',
    },
    text: {
      primary: '#f7f9ff',
      secondary: '#c2cde2',
      muted: '#8896ad',
      inverse: '#03060d',
      brand: '#91a7ff',
      accent: '#91a7ff',
    },
    badge: {
      bg: 'rgba(145, 167, 255, 0.14)',
      border: 'rgba(145, 167, 255, 0.3)',
      text: '#c2d0ff',
    },
    border: {
      default: 'rgba(255, 255, 255, 0.09)',
      subtle: 'rgba(255, 255, 255, 0.05)',
      strong: 'rgba(255, 255, 255, 0.18)',
    },
    primary: {
      base: '#91a7ff',
      hover: '#a8baff',
      contrast: '#071023',
      subtle: 'rgba(145, 167, 255, 0.12)',
    },
    accent: {
      base: '#e5eaff',
      subtle: 'rgba(229, 234, 255, 0.1)',
    },
    status: {
      success: {
        base: '#58d6a0',
        text: '#78e2b6',
        subtle: 'rgba(88, 214, 160, 0.12)',
        border: 'rgba(94, 222, 170, 0.22)',
      },
      warning: {
        base: '#ffad67',
        text: '#ffbe85',
        subtle: 'rgba(255, 173, 103, 0.12)',
        border: 'rgba(255, 173, 103, 0.24)',
      },
      error: {
        base: '#f06a6a',
        text: '#f79494',
        subtle: 'rgba(240, 106, 106, 0.14)',
        border: 'rgba(240, 106, 106, 0.26)',
      },
      info: {
        base: '#68a6ff',
        text: '#96c2ff',
        subtle: 'rgba(104, 166, 255, 0.12)',
        border: 'rgba(104, 166, 255, 0.22)',
      },
    },
    card: {
      bg: '#0a0f1b',
      border: 'rgba(255, 255, 255, 0.09)',
    },
    nav: {
      bg: '#060910',
      border: 'rgba(255, 255, 255, 0.09)',
      active: '#91a7ff',
      muted: '#748096',
    },
    notice: {
      bg: '#1c170d',
      border: '#3d321c',
      text: '#ffbe85',
    },
  },
};

/**
 * 2. LIGHT THEME (White Nebula) — High-contrast day/classroom workspace
 */
export const lightTheme: LyceumMobileTheme = {
  id: 'white-nebula',
  name: 'White Nebula',
  isDark: false,
  colors: {
    bg: {
      canvas: '#f5f7fb',
      subtle: '#e8edf5',
      surface: '#ffffff',
    },
    surface: {
      default: '#ffffff',
      elevated: '#ffffff',
      subtle: 'rgba(20, 29, 42, 0.04)',
      inset: '#ebf0f5',
      overlay: 'rgba(255, 255, 255, 0.98)',
    },
    text: {
      primary: '#121821',
      secondary: '#323d4e',
      muted: '#6e7a8d',
      inverse: '#f7f9ff',
      brand: '#3b5cd6',
      accent: '#3b5cd6',
    },
    badge: {
      bg: 'rgba(59, 92, 214, 0.1)',
      border: 'rgba(59, 92, 214, 0.25)',
      text: '#3b5cd6',
    },
    border: {
      default: '#e2e7ef',
      subtle: '#eceff5',
      strong: '#cbd3e0',
    },
    primary: {
      base: '#5b4df7',
      hover: '#4a3be0',
      contrast: '#ffffff',
      subtle: 'rgba(91, 77, 247, 0.1)',
    },
    accent: {
      base: '#1f307a',
      subtle: 'rgba(31, 48, 122, 0.08)',
    },
    status: {
      success: {
        base: '#1b8a5b',
        text: '#146e48',
        subtle: 'rgba(27, 138, 91, 0.1)',
        border: 'rgba(27, 138, 91, 0.22)',
      },
      warning: {
        base: '#c26915',
        text: '#9b530f',
        subtle: '#fff4d6',
        border: '#ead9a0',
      },
      error: {
        base: '#c53d3d',
        text: '#a82929',
        subtle: 'rgba(197, 61, 61, 0.1)',
        border: 'rgba(197, 61, 61, 0.22)',
      },
      info: {
        base: '#286bc7',
        text: '#1e55a0',
        subtle: 'rgba(40, 107, 199, 0.1)',
        border: 'rgba(40, 107, 199, 0.22)',
      },
    },
    card: {
      bg: '#ffffff',
      border: '#e2e7ef',
    },
    nav: {
      bg: '#ffffff',
      border: '#e2e7ef',
      active: '#5b4df7',
      muted: '#748096',
    },
    notice: {
      bg: '#fff4d6',
      border: '#ead9a0',
      text: '#5d4b13',
    },
  },
};

/**
 * 3. DARK THEME (Graphite) — Slate-toned dark workspace
 */
export const darkTheme: LyceumMobileTheme = {
  id: 'graphite',
  name: 'Graphite',
  isDark: true,
  colors: {
    bg: {
      canvas: '#07080a',
      subtle: '#0f1116',
      surface: '#12141a',
    },
    surface: {
      default: '#12141a',
      elevated: '#181b23',
      subtle: 'rgba(255, 255, 255, 0.04)',
      inset: '#0a0b0e',
      overlay: 'rgba(12, 14, 18, 0.96)',
    },
    text: {
      primary: '#f2f4f8',
      secondary: '#c2c9d6',
      muted: '#828c9c',
      inverse: '#07080a',
      brand: '#a5afbf',
      accent: '#d0d7e3',
    },
    badge: {
      bg: 'rgba(165, 175, 191, 0.14)',
      border: 'rgba(165, 175, 191, 0.28)',
      text: '#d0d7e3',
    },
    border: {
      default: '#1f232b',
      subtle: '#171920',
      strong: '#2d3340',
    },
    primary: {
      base: '#a5afbf',
      hover: '#c4ccd9',
      contrast: '#07080a',
      subtle: 'rgba(165, 175, 191, 0.12)',
    },
    accent: {
      base: '#eef1f5',
      subtle: 'rgba(238, 241, 245, 0.1)',
    },
    status: {
      success: {
        base: '#58d6a0',
        text: '#78e2b6',
        subtle: 'rgba(88, 214, 160, 0.12)',
        border: 'rgba(94, 222, 170, 0.22)',
      },
      warning: {
        base: '#ffad67',
        text: '#ffbe85',
        subtle: 'rgba(255, 173, 103, 0.12)',
        border: 'rgba(255, 173, 103, 0.24)',
      },
      error: {
        base: '#f06a6a',
        text: '#f79494',
        subtle: 'rgba(240, 106, 106, 0.14)',
        border: 'rgba(240, 106, 106, 0.26)',
      },
      info: {
        base: '#68a6ff',
        text: '#96c2ff',
        subtle: 'rgba(104, 166, 255, 0.12)',
        border: 'rgba(104, 166, 255, 0.22)',
      },
    },
    card: {
      bg: '#12141a',
      border: '#1f232b',
    },
    nav: {
      bg: '#0b0d11',
      border: '#1f232b',
      active: '#a5afbf',
      muted: '#626b7a',
    },
    notice: {
      bg: '#201b12',
      border: '#383020',
      text: '#ffd59e',
    },
  },
};

/**
 * Variant themes (blue-orbit, aurora)
 */
export const blueOrbitTheme: LyceumMobileTheme = {
  ...cinematicTheme,
  id: 'blue-orbit',
  name: 'Blue Orbit',
  colors: {
    ...cinematicTheme.colors,
    bg: {canvas: '#020711', subtle: '#040e20', surface: '#050e1c'},
    surface: {...cinematicTheme.colors.surface, default: '#050e1c', elevated: '#07162d'},
    primary: {...cinematicTheme.colors.primary, base: '#68a6ff', hover: '#8ec0ff'},
    nav: {...cinematicTheme.colors.nav, bg: '#030915', active: '#68a6ff'},
  },
};

export const auroraTheme: LyceumMobileTheme = {
  ...cinematicTheme,
  id: 'aurora',
  name: 'Aurora',
  colors: {
    ...cinematicTheme.colors,
    bg: {canvas: '#010706', subtle: '#02110e', surface: '#041110'},
    surface: {...cinematicTheme.colors.surface, default: '#041110', elevated: '#061a18'},
    primary: {...cinematicTheme.colors.primary, base: '#71e4c4', hover: '#93ebd2'},
    nav: {...cinematicTheme.colors.nav, bg: '#010908', active: '#71e4c4'},
  },
};

export const MOBILE_THEMES: Record<string, LyceumMobileTheme> = {
  midnight: cinematicTheme,
  cinematic: cinematicTheme,
  'white-nebula': lightTheme,
  light: lightTheme,
  graphite: darkTheme,
  dark: darkTheme,
  'blue-orbit': blueOrbitTheme,
  aurora: auroraTheme,
};

export const THEMES = MOBILE_THEMES;
export type ThemeId = keyof typeof MOBILE_THEMES;
