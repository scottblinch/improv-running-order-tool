import { toast } from 'sonner';

import i18n from '@/i18n';
import { useA11yAnnounceStore } from '@/store/useA11yAnnounceStore';

type PendingUndo = { toastId: string | number; undo: () => void };

let pending: PendingUndo | null = null;

function forget(toastId: string | number) {
  if (pending?.toastId === toastId) pending = null;
}

export function dismissUndoToast(): void {
  if (!pending) return;
  toast.dismiss(pending.toastId);
  pending = null;
}

/** Undoes the action in the current toast. Returns false if there is none. */
export function runPendingUndo(): boolean {
  if (!pending) return false;

  const { undo } = pending;
  dismissUndoToast();
  undo();
  useA11yAnnounceStore.getState().announce(i18n.t('a11y.undone'));
  return true;
}

/**
 * Only the latest action can be undone, so this replaces any earlier toast. It
 * makes a new toast because reusing an id wouldn't restart the timer.
 */
export function showUndoToast(
  message: string,
  undo: () => void,
  description?: string,
): void {
  dismissUndoToast();
  const toastId = toast.success(message, {
    description,
    duration: 10_000,
    action: {
      label: i18n.t('common.undo'),
      onClick: () => {
        // A replaced toast stays clickable while it animates out.
        if (pending?.toastId === toastId) runPendingUndo();
      },
    },
    onDismiss: ({ id }) => forget(id),
    onAutoClose: ({ id }) => forget(id),
  });
  pending = { toastId, undo };
}
