import { Eraser } from 'lucide-react';

import { IconButtonTooltip } from '@/components/shared/IconButtonTooltip';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/i18n';
import { showCastUndoToast } from '@/lib/cast-undo-toast';
import { useAppStore } from '@/store/useAppStore';

export function ClearCastButton() {
  const { t } = useTranslation();
  const canClear = useAppStore((state) =>
    state.scenes.some((scene) => scene.hostId || scene.playerIds.length > 0),
  );
  const clearCast = useAppStore((state) => state.clearCast);
  const undoClearCast = useAppStore((state) => state.undoClearCast);

  const handleClick = () => {
    if (!canClear) return;

    const cleared = clearCast();
    showCastUndoToast(t('lineup.clearedCast'), () => undoClearCast(cleared));
  };

  // aria-disabled keeps keyboard focus here after clearing.
  return (
    <IconButtonTooltip label={t('lineup.clearCastTooltip')}>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
        aria-disabled={!canClear}
        onClick={handleClick}
      >
        <Eraser aria-hidden className="size-4" />
        {t('lineup.clearCast')}
      </Button>
    </IconButtonTooltip>
  );
}
