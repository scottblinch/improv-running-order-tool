import { useEffect } from 'react';

import { dismissUndoToast, runPendingUndo } from '@/lib/undo-toast';
import { useAppStore } from '@/store/useAppStore';
import { usePrintPreviewStore } from '@/store/usePrintPreviewStore';

/** Places with their own undo, or that cover the page. */
const IGNORED_TARGETS =
  'input, textarea, select, [contenteditable], [role="dialog"], [role="alertdialog"]';

/** Adds Cmd/Ctrl+Z, and drops the undo when the lineup leaves the screen. */
export function useUndoToast() {
  const activeShowId = useAppStore((state) => state.activeShowId);
  const printPreview = usePrintPreviewStore((state) => state.enabled);

  useEffect(() => dismissUndoToast, [activeShowId, printPreview]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() !== 'z' ||
        !(event.metaKey || event.ctrlKey) ||
        event.shiftKey ||
        event.altKey ||
        (event.target instanceof Element &&
          event.target.closest(IGNORED_TARGETS))
      ) {
        return;
      }

      if (runPendingUndo()) event.preventDefault();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
