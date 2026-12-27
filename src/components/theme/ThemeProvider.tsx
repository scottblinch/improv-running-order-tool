import { useEffect, useState, type ReactNode } from 'react';

import { ThemeProviderContext } from '@/components/theme/theme-context';
import {
  applyTheme,
  THEME_STORAGE_KEY,
  type Theme,
} from '@/components/theme/theme';
import { getBrowserStorage } from '@/lib/browser-storage';

type ThemeProviderProps = {
  children: ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
};

export function ThemeProvider({
  children,
  defaultTheme = 'system',
  storageKey = THEME_STORAGE_KEY,
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(() => {
    const stored = getBrowserStorage().getItem(storageKey) as Theme | null;
    return stored ?? defaultTheme;
  });

  useEffect(() => {
    applyTheme(theme);

    if (theme !== 'system') return;

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme('system');

    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [theme]);

  const setTheme = (nextTheme: Theme) => {
    setThemeState(nextTheme);

    try {
      getBrowserStorage().setItem(storageKey, nextTheme);
    } catch {
      // Storage is full; the theme still applies for this session.
    }
  };

  return (
    <ThemeProviderContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeProviderContext.Provider>
  );
}
