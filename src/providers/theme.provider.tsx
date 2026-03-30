// ============================================================
// Anaxago Mobile — Theme Provider (light / dark / auto + accessibility)
// ============================================================

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { useColorScheme as useSystemColorScheme, Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, applyAccessMode, type ThemeColors } from '@/src/constants/theme';

export type ThemePreference = 'light' | 'dark' | 'auto';
export type ResolvedTheme = 'light' | 'dark';

interface ThemeContextValue {
  preference: ThemePreference;
  colorScheme: ResolvedTheme;
  colors: ThemeColors;
  accessibility: boolean;
  /** Incremented on accessibility toggle — use as key to force style recalc */
  styleEpoch: number;
  setPreference: (pref: ThemePreference) => void;
  setAccessibility: (on: boolean) => void;
}

const STORAGE_KEY_THEME = '@anaxago/theme-preference';
const STORAGE_KEY_A11Y = '@anaxago/accessibility';

const ThemeContext = createContext<ThemeContextValue>({
  preference: 'auto',
  colorScheme: 'light',
  colors: Colors.light as ThemeColors,
  accessibility: false,
  styleEpoch: 0,
  setPreference: () => {},
  setAccessibility: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemePreferenceProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useSystemColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('auto');
  const [accessibility, setAccessibilityState] = useState(false);
  const [styleEpoch, setStyleEpoch] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(STORAGE_KEY_THEME),
      AsyncStorage.getItem(STORAGE_KEY_A11Y),
    ]).then(([theme, a11y]) => {
      if (theme === 'light' || theme === 'dark' || theme === 'auto') {
        setPreferenceState(theme);
      }
      const a11yOn = a11y === 'true';
      if (a11yOn) {
        setAccessibilityState(true);
        applyAccessMode(true);
        setStyleEpoch(1);
      }
      setLoaded(true);
    });
  }, []);

  const setPreference = useCallback((pref: ThemePreference) => {
    setPreferenceState(pref);
    AsyncStorage.setItem(STORAGE_KEY_THEME, pref);
  }, []);

  const setAccessibility = useCallback((on: boolean) => {
    applyAccessMode(on);
    setAccessibilityState(on);
    setStyleEpoch((k) => k + 1);
    AsyncStorage.setItem(STORAGE_KEY_A11Y, on ? 'true' : 'false');
  }, []);

  const colorScheme: ResolvedTheme =
    preference === 'auto' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;

  // Force native iOS/Android UI to match our resolved theme
  // This ensures UINavigationBar, StatusBar, etc. use our choice, not the system's
  useEffect(() => {
    // In auto mode, let the system decide; in manual mode, force our choice
    Appearance.setColorScheme(preference === 'auto' ? null : colorScheme);
  }, [preference, colorScheme]);

  const colorKey = accessibility
    ? (colorScheme === 'dark' ? 'darkAccess' : 'lightAccess')
    : colorScheme;

  const colors = Colors[colorKey] as ThemeColors;

  const value = useMemo<ThemeContextValue>(() => ({
    preference,
    colorScheme,
    colors,
    accessibility,
    styleEpoch,
    setPreference,
    setAccessibility,
  }), [preference, colorScheme, colors, accessibility, styleEpoch, setPreference, setAccessibility]);

  if (!loaded) return null;

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
