import * as React from 'react';
import { getSafeUiPreference, setSafeUiPreference } from '@/lib/storage';

export type ThemeMode = 'light' | 'dark';
export type TextScaleMode = 'normal' | 'large';

interface ThemeContextValue {
  theme: ThemeMode;
  textScale: TextScaleMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  toggleTextScale: () => void;
  setTextScale: (scale: TextScaleMode) => void;
}

const ThemeContext = React.createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = React.useState<ThemeMode>(() =>
    getSafeUiPreference('svh360_theme') === 'dark' ? 'dark' : 'light',
  );
  const [textScale, setTextScaleState] = React.useState<TextScaleMode>(() =>
    getSafeUiPreference('svh360_text_scale') === 'large' ? 'large' : 'normal',
  );

  React.useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.classList.toggle('text-scale-lg', textScale === 'large');
  }, [theme, textScale]);

  const setTheme = React.useCallback((mode: ThemeMode) => {
    setThemeState(mode);
    setSafeUiPreference('svh360_theme', mode);
  }, []);

  const toggleTheme = React.useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  const setTextScale = React.useCallback((scale: TextScaleMode) => {
    setTextScaleState(scale);
    setSafeUiPreference('svh360_text_scale', scale);
  }, []);

  const toggleTextScale = React.useCallback(() => {
    setTextScale(textScale === 'large' ? 'normal' : 'large');
  }, [textScale, setTextScale]);

  return (
    <ThemeContext.Provider
      value={{ theme, textScale, toggleTheme, setTheme, toggleTextScale, setTextScale }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme(): ThemeContextValue {
  const ctx = React.useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
