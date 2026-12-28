import { use } from 'react';

import { ThemeProviderContext } from '@/components/theme/theme-context';
import type { ThemeProviderState } from '@/components/theme/theme-context';

export function useTheme(): ThemeProviderState {
  const context = use(ThemeProviderContext);

  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }

  return context;
}
