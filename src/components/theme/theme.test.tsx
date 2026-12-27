// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { applyTheme } from '@/components/theme/theme';
import { ThemeProvider } from '@/components/theme/ThemeProvider';

import bootScript from '../../../public/theme-boot.js?raw';

function runBootScript() {
  // oxlint-disable-next-line typescript/no-implied-eval -- runs our own boot script as the browser would
  new Function(bootScript)();
}

function themeColorMedia() {
  return [...document.querySelectorAll('meta')].map((meta) =>
    meta.getAttribute('media'),
  );
}

const systemMedia = [
  '(prefers-color-scheme: light)',
  '(prefers-color-scheme: dark)',
];

beforeEach(() => {
  localStorage.clear();
  document.head.innerHTML = ['light', 'dark']
    .map(
      (scheme) =>
        `<meta name="theme-color" media="(prefers-color-scheme: ${scheme})" data-theme-color="${scheme}">`,
    )
    .join('');
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetModules();
});

describe('theme', () => {
  it('matches the toolbar color to the chosen theme', () => {
    applyTheme('dark');
    expect(themeColorMedia()).toEqual(['not all', 'all']);
    applyTheme('light');
    expect(themeColorMedia()).toEqual(['all', 'not all']);
    applyTheme('system');
    expect(themeColorMedia()).toEqual(systemMedia);
  });

  it('applies a saved theme before the app loads', () => {
    runBootScript();
    expect(themeColorMedia()).toEqual(systemMedia);
    localStorage.setItem('improv-theme', 'dark');
    runBootScript();
    expect(themeColorMedia()).toEqual(['not all', 'all']);
  });

  it('still starts when browser storage is blocked', async () => {
    const original = Object.getOwnPropertyDescriptor(
      globalThis,
      'localStorage',
    )!;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Blocked', 'SecurityError');
      },
    });

    try {
      expect(runBootScript).not.toThrow();
      render(<ThemeProvider>ready</ThemeProvider>);
      expect(screen.getByText('ready')).toBeTruthy();

      vi.resetModules();
      const { useAppStore } = await import('@/store/useAppStore');
      expect(useAppStore.persist.hasHydrated()).toBe(true);
    } finally {
      Object.defineProperty(globalThis, 'localStorage', original);
    }
  });
});
