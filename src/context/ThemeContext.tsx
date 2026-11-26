import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { ThemeMode } from '../types';
import { useApp } from './AppContext';
import {
  ALL_THEME_CLASSES,
  applyThemeToDocument,
  THEME_REGISTRY,
} from '../lib/themeRegistry';

export interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  isGold: boolean;
  isDark: boolean;
  isWarmCream: boolean;
  isEmerald: boolean;
}

export { ALL_THEME_CLASSES, THEME_REGISTRY };

/**
 * Strips all existing theme classes from <html> and <body> and applies
 * the newly selected theme classes, data-theme attribute, and meta theme-color.
 */
export function applyThemeClass(theme: ThemeMode) {
  applyThemeToDocument(theme);
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { theme, setTheme } = useApp();

  // Ensure DOM classes on html and body are strictly synchronized whenever theme changes
  useEffect(() => {
    applyThemeClass(theme);
  }, [theme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setTheme,
      isGold: theme === 'gold',
      isDark: theme === 'dark',
      isWarmCream: theme === 'warm-cream',
      isEmerald: theme === 'emerald',
    }),
    [theme, setTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    const app = useApp();
    return {
      theme: app.theme,
      setTheme: app.setTheme,
      isGold: app.theme === 'gold',
      isDark: app.theme === 'dark',
      isWarmCream: app.theme === 'warm-cream',
      isEmerald: app.theme === 'emerald',
    };
  }
  return context;
}
