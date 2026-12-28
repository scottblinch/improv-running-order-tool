import { toast } from 'sonner';

import i18n from '@/i18n';

let currentToastId: string | number | undefined;

export function dismissCastUndoToast(): void {
  if (currentToastId === undefined) return;
  toast.dismiss(currentToastId);
  currentToastId = undefined;
}

/**
 * Replaces any earlier cast toast, whose undo would be out of date. Uses a new
 * toast each time because reusing an id wouldn't restart the timer.
 */
export function showCastUndoToast(
  message: string,
  onUndo: () => void,
  description?: string,
): void {
  dismissCastUndoToast();
  currentToastId = toast.success(message, {
    description,
    duration: 10_000,
    action: { label: i18n.t('common.undo'), onClick: onUndo },
  });
}
