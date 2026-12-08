'use client';

import React, { createContext, useEffect, useState, useMemo, type ReactNode } from 'react';
import {
  THEMES,
  WALLPAPERS,
  tokens,
  type ThemeId,
  type WallpaperId,
  type WallpaperIntensity,
} from './tokens';

const STORAGE_KEY = 'lyceum_theme';
const WP_STORAGE_KEY = 'lyceum_wallpaper_v28';
const WP_INTENSITY_KEY = 'lyceum_wallpaper_intensity_v28';

const DEFAULT_THEME: ThemeId = 'midnight';
const DEFAULT_WALLPAPER: WallpaperId = 'starfield';
const DEFAULT_INTENSITY: WallpaperIntensity = 'balanced';

export interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
  wallpaper: WallpaperId;
  setWallpaper: (wp: WallpaperId) => void;
  wallpaperIntensity: WallpaperIntensity;
  setWallpaperIntensity: (level: WallpaperIntensity) => void;
  isDark: boolean;
  isLight: boolean;
  isCinematic: boolean;
  tokens: typeof tokens;
}

export const ThemeContext = createContext<ThemeContextValue>({
  theme: DEFAULT_THEME,
  setTheme: () => {},
  wallpaper: DEFAULT_WALLPAPER,
  setWallpaper: () => {},
  wallpaperIntensity: DEFAULT_INTENSITY,
  setWallpaperIntensity: () => {},
  isDark: true,
  isLight: false,
  isCinematic: false,
  tokens,
});

function normalizeTheme(id: string | null): ThemeId {
  if (!id) return DEFAULT_THEME;
  if (id === 'light' || id === 'alabaster') return 'white-nebula';
  if (id === 'dark') return 'graphite';
  if (id === 'cinematic' || id === 'obsidian') return 'midnight';
  const match = THEMES.find(t => t.id === id);
  return match ? match.id : DEFAULT_THEME;
}

function normalizeWallpaper(id: string | null): WallpaperId {
  if (!id) return DEFAULT_WALLPAPER;
  const match = WALLPAPERS.find(w => w.id === id);
  return match ? match.id : DEFAULT_WALLPAPER;
}

function normalizeIntensity(val: string | null): WallpaperIntensity {
  if (val === 'subtle' || val === 'balanced' || val === 'immersive') return val;
  return DEFAULT_INTENSITY;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(DEFAULT_THEME);
  const [wallpaper, setWallpaperState] = useState<WallpaperId>(DEFAULT_WALLPAPER);
  const [wallpaperIntensity, setIntensityState] = useState<WallpaperIntensity>(DEFAULT_INTENSITY);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const storedTheme = localStorage.getItem(STORAGE_KEY);
      const nextTheme = storedTheme ? normalizeTheme(storedTheme) : normalizeTheme(document.documentElement.getAttribute('data-lyceum-theme'));
      setThemeState(nextTheme);
      document.documentElement.setAttribute('data-lyceum-theme', nextTheme);

      const storedWp = normalizeWallpaper(localStorage.getItem(WP_STORAGE_KEY));
      setWallpaperState(storedWp);
      document.documentElement.setAttribute('data-lyceum-wallpaper', storedWp === 'none' ? 'off' : 'on');

      const storedInt = normalizeIntensity(localStorage.getItem(WP_INTENSITY_KEY));
      setIntensityState(storedInt);
    } catch {}
  }, []);

  const setTheme = (newTheme: ThemeId) => {
    const normalized = normalizeTheme(newTheme);
    setThemeState(normalized);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-lyceum-theme', normalized);
    }
    try {
      localStorage.setItem(STORAGE_KEY, normalized);
    } catch {}
  };

  const setWallpaper = (newWp: WallpaperId) => {
    const normalized = normalizeWallpaper(newWp);
    setWallpaperState(normalized);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-lyceum-wallpaper', normalized === 'none' ? 'off' : 'on');
    }
    try {
      localStorage.setItem(WP_STORAGE_KEY, normalized);
    } catch {}
  };

  const setWallpaperIntensity = (level: WallpaperIntensity) => {
    const normalized = normalizeIntensity(level);
    setIntensityState(normalized);
    try {
      localStorage.setItem(WP_INTENSITY_KEY, normalized);
    } catch {}
  };

  const isLight = theme === 'white-nebula' || theme === 'light' || theme === 'alabaster';
  const isCinematic = wallpaper !== 'none';
  const isDark = !isLight;

  const value = useMemo(
    () => ({
      theme,
      setTheme,
      wallpaper,
      setWallpaper,
      wallpaperIntensity,
      setWallpaperIntensity,
      isDark,
      isLight,
      isCinematic,
      tokens,
    }),
    [theme, wallpaper, wallpaperIntensity, isDark, isLight, isCinematic]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
