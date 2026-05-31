import { useEffect } from 'react';

import { usePrintPreviewStore } from '@/store/usePrintPreviewStore';

export function useExitPrintPreviewOnEscape(onExit: () => void) {
  const enabled = usePrintPreviewStore((state) => state.enabled);

  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;

      event.preventDefault();
      onExit();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled, onExit]);
}
