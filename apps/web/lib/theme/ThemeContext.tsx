'use client';

import React, {createContext, useContext, useEffect, useState, useMemo, type ReactNode} from 'react';
import {THEMES, tokens, type ThemeId} from './tokens';

const STORAGE_KEY = 'lyceum_theme';
const DEFAULT_THEME: ThemeId = 'midnight';

export interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
  isDark: boolean;
  isLight: boolean;
  isCinematic: boolean;
  tokens: typeof tokens;
}

export const ThemeContext = createContext<ThemeContextValue>({
  theme: DEFAULT_THEME,
  setTheme: () => {},
  isDark: true,
  isLight: false,
  isCinematic: true,
  tokens,
});

function normalizeTheme(id: string | null): ThemeId {
  if (!id) return DEFAULT_THEME;
  if (id === 'light') return 'white-nebula';
  if (id === 'dark') return 'graphite';
  if (id === 'cinematic') return 'midnight';
  const match = THEMES.find(t => t.id === id);
  return match ? match.id : DEFAULT_THEME;
}

export function ThemeProvider({children}: {children: ReactNode}) {
  const [theme, setThemeState] = useState<ThemeId>(DEFAULT_THEME);

  // Initialize theme from document attribute or localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const normalized = normalizeTheme(stored);
        setThemeState(normalized);
        document.documentElement.setAttribute('data-lyceum-theme', normalized);
        return;
      }
    } catch {}

    const docTheme = document.documentElement.getAttribute('data-lyceum-theme');
    if (docTheme) {
      setThemeState(normalizeTheme(docTheme));
    }
  }, []);

  const setTheme = (newTheme: ThemeId) => {
    const normalized = normalizeTheme(newTheme);
    setThemeState(normalized);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-lyceum-theme', normalized);
    }
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(STORAGE_KEY, normalized);
      } catch {}
    }
  };

  const isLight = theme === 'white-nebula' || theme === 'light';
  const isCinematic = theme === 'midnight' || theme === 'cinematic' || theme === 'blue-orbit' || theme === 'aurora';
  const isDark = !isLight;

  const value = useMemo(
    () => ({
      theme,
      setTheme,
      isDark,
      isLight,
      isCinematic,
      tokens,
    }),
    [theme, isDark, isLight, isCinematic]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
