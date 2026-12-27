(function () {
  var theme = 'system';
  try {
    theme = localStorage.getItem('improv-theme') || 'system';
  } catch {
    // Storage is blocked; follow the system theme.
  }
  var root = document.documentElement;
  var resolved =
    theme === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : theme;
  root.classList.add(resolved);
  root.style.colorScheme = resolved;

  // Keep in sync with syncThemeColor() in src/components/theme/theme.ts.
  if (theme !== 'system') {
    document
      .querySelectorAll('meta[data-theme-color]')
      .forEach(function (meta) {
        meta.setAttribute(
          'media',
          meta.dataset.themeColor === theme ? 'all' : 'not all',
        );
      });
  }
})();
