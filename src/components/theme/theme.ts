export type Theme = 'dark' | 'light' | 'system';

export const THEME_STORAGE_KEY = 'improv-theme';

export function resolveTheme(theme: Theme): 'dark' | 'light' {
  if (theme === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  return theme;
}

/**
 * Match the browser toolbar to the chosen theme by switching which theme-color
 * meta applies. Keep in sync with public/theme-boot.js.
 */
function syncThemeColor(theme: Theme) {
  document
    .querySelectorAll<HTMLMetaElement>('meta[data-theme-color]')
    .forEach((meta) => {
      const scheme = meta.dataset.themeColor;

      if (theme === 'system') {
        meta.setAttribute('media', `(prefers-color-scheme: ${scheme})`);
      } else {
        meta.setAttribute('media', scheme === theme ? 'all' : 'not all');
      }
    });
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  const resolved = resolveTheme(theme);

  root.classList.remove('light', 'dark');
  root.classList.add(resolved);
  root.style.colorScheme = resolved;
  syncThemeColor(theme);
}
