import { useSyncExternalStore } from 'react';

import { MD_MIN_WIDTH_QUERY } from '@/lib/breakpoints';

function subscribe(onChange: () => void) {
  const mediaQuery = window.matchMedia(MD_MIN_WIDTH_QUERY);
  mediaQuery.addEventListener('change', onChange);
  return () => mediaQuery.removeEventListener('change', onChange);
}

function getSnapshot(): boolean {
  return window.matchMedia(MD_MIN_WIDTH_QUERY).matches;
}

export function useIsDesktopDnd(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot);
}
