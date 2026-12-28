import { useEffect } from 'react';

import { AutoFillButton } from '@/components/running-order/AutoFillButton';
import { ClearCastButton } from '@/components/running-order/ClearCastButton';
import { dismissCastUndoToast } from '@/lib/cast-undo-toast';
import { useAppStore } from '@/store/useAppStore';

export function CastActions() {
  const activeShowId = useAppStore((state) => state.activeShowId);

  // Undo only applies to the open show, so don't offer it after switching.
  useEffect(() => dismissCastUndoToast, [activeShowId]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <AutoFillButton />
      <ClearCastButton />
    </div>
  );
}
