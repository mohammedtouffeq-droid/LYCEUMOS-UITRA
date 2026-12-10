/**
 * Lyceum — Universal Learning OS
 * Mobile Theme Context & Provider (React Native)
 * Phase 1 / Task 1.1
 *
 * Local persistence using existing SecureStore with resilient fallback.
 */

import React, {createContext, useState, useEffect, useMemo, type ReactNode} from 'react';
import {useColorScheme} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {mobileTokens} from './tokens';
import {cinematicTheme, lightTheme, darkTheme, MOBILE_THEMES, type LyceumMobileTheme} from './themes';

const STORAGE_KEY = 'lyceum_mobile_theme';

export interface ThemeContextValue {
  theme: LyceumMobileTheme;
  tokens: typeof mobileTokens;
  themeId: string;
  setThemeId: (id: string) => void;
  setTheme: (id: string) => void;
  isDark: boolean;
}

export const ThemeContext = createContext<ThemeContextValue>({
  theme: cinematicTheme,
  tokens: mobileTokens,
  themeId: 'midnight',
  setThemeId: () => {},
  setTheme: () => {},
  isDark: true,
});

export function ThemeProvider({children}: {children: ReactNode}) {
  const systemScheme = useColorScheme();
  const [themeId, setThemeIdState] = useState<string>('midnight');

  useEffect(() => {
    let mounted = true;
    async function loadTheme() {
      try {
        const stored = await SecureStore.getItemAsync(STORAGE_KEY);
        if (mounted && stored && MOBILE_THEMES[stored]) {
          setThemeIdState(stored);
          return;
        }
      } catch {
        // Fallback to in-memory state if storage is uninitialized or in test
      }

      if (mounted) {
        if (systemScheme === 'light') {
          setThemeIdState('white-nebula');
        } else {
          setThemeIdState('midnight');
        }
      }
    }
    loadTheme();
    return () => {
      mounted = false;
    };
  }, [systemScheme]);

  const setThemeId = (newId: string) => {
    if (MOBILE_THEMES[newId]) {
      setThemeIdState(newId);
      SecureStore.setItemAsync(STORAGE_KEY, newId).catch(() => {});
    }
  };

  const activeTheme = MOBILE_THEMES[themeId] || cinematicTheme;

  const value = useMemo(
    () => ({
      theme: activeTheme,
      tokens: mobileTokens,
      themeId,
      setThemeId,
      setTheme: setThemeId,
      isDark: activeTheme.isDark,
    }),
    [activeTheme, themeId]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return React.useContext(ThemeContext);
}
