import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  getNextThemeMode,
  parseThemeMode,
  resolveThemeMode,
  translateText,
  type Locale,
  type ResolvedTheme,
  type ThemeMode,
} from '../utils/visualMetrics';

interface AppPreferencesValue {
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  t: (zh: string, en?: string) => string;
}

const AppPreferencesContext = createContext<AppPreferencesValue>({
  theme: 'system',
  resolvedTheme: 'light',
  setTheme: () => {},
  toggleTheme: () => {},
  locale: 'zh-CN',
  setLocale: () => {},
  toggleLocale: () => {},
  t: (zh) => zh,
});

const THEME_STORAGE_KEY = 'wac-iiot-theme';
const LOCALE_STORAGE_KEY = 'wac-iiot-locale';
const SYSTEM_DARK_QUERY = '(prefers-color-scheme: dark)';

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'system';
  return parseThemeMode(window.localStorage.getItem(THEME_STORAGE_KEY));
}

function readSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia(SYSTEM_DARK_QUERY).matches;
}

function readInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'zh-CN';
  const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
  return saved === 'en-US' ? 'en-US' : 'zh-CN';
}

function triggerThemeTransition() {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.add('theme-transitioning');
  window.setTimeout(() => {
    root.classList.remove('theme-transitioning');
  }, 260);
}

export function AppPreferencesProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(readInitialTheme);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(readSystemPrefersDark);
  const [locale, setLocaleState] = useState<Locale>(readInitialLocale);

  // Subscribe to OS color-scheme changes so "Follow System" updates live
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mediaQuery = window.matchMedia(SYSTEM_DARK_QUERY);
    setSystemPrefersDark(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      if (theme === 'system') {
        triggerThemeTransition();
      }
      setSystemPrefersDark(event.matches);
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, [theme]);

  const resolvedTheme = useMemo<ResolvedTheme>(
    () => resolveThemeMode(theme, systemPrefersDark),
    [theme, systemPrefersDark]
  );

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.style.colorScheme = resolvedTheme;
    root.dataset.themeMode = theme;
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme, resolvedTheme]);

  useEffect(() => {
    document.documentElement.lang = locale;
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  }, [locale]);

  const setTheme = useCallback((next: ThemeMode) => {
    triggerThemeTransition();
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(getNextThemeMode(theme));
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
    () => ({ theme, resolvedTheme, setTheme, toggleTheme, locale, setLocale, toggleLocale, t }),
    [theme, resolvedTheme, setTheme, toggleTheme, locale, setLocale, toggleLocale, t]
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
