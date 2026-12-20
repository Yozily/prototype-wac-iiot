import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translateText, type Locale, type ThemeMode } from '../utils/visualMetrics';

interface AppPreferencesValue {
  theme: ThemeMode;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  t: (zh: string, en?: string) => string;
}

const AppPreferencesContext = createContext<AppPreferencesValue>({
  theme: 'light',
  setTheme: () => {},
  toggleTheme: () => {},
  locale: 'zh-CN',
  setLocale: () => {},
  toggleLocale: () => {},
  t: (zh) => zh,
});

const THEME_STORAGE_KEY = 'wac-iiot-theme';
const LOCALE_STORAGE_KEY = 'wac-iiot-locale';

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  return saved === 'dark' ? 'dark' : 'light';
}

function readInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'zh-CN';
  const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
  return saved === 'en-US' ? 'en-US' : 'zh-CN';
}

export function AppPreferencesProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(readInitialTheme);
  const [locale, setLocaleState] = useState<Locale>(readInitialLocale);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = locale;
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  }, [locale]);

  const setTheme = useCallback((next: ThemeMode) => {
    const root = document.documentElement;
    root.classList.add('theme-transitioning');
    setThemeState(next);
    window.setTimeout(() => {
      root.classList.remove('theme-transitioning');
    }, 260);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => (prev === 'zh-CN' ? 'en-US' : 'zh-CN'));
  }, []);

  const t = useCallback(
    (zh: string, en?: string) => {
      if (locale === 'zh-CN') return zh;
      return en ?? translateText(zh, locale);
    },
    [locale]
  );

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme, locale, setLocale, toggleLocale, t }),
    [theme, setTheme, toggleTheme, locale, setLocale, toggleLocale, t]
  );

  return (
    <AppPreferencesContext.Provider value={value}>
      {children}
    </AppPreferencesContext.Provider>
  );
}

export function useAppPreferences() {
  return useContext(AppPreferencesContext);
}
