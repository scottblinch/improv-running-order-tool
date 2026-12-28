import { WandSparkles } from 'lucide-react';

import { IconButtonTooltip } from '@/components/shared/IconButtonTooltip';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/i18n';
import { canAutoFillCast } from '@/lib/auto-fill-cast';
import { showCastUndoToast } from '@/lib/cast-undo-toast';
import { useAppStore } from '@/store/useAppStore';

export function AutoFillButton() {
  const { t } = useTranslation();
  const canFill = useAppStore((state) =>
    canAutoFillCast(state.persons, state.scenes),
  );
  const autoFillCast = useAppStore((state) => state.autoFillCast);
  const undoAutoFillCast = useAppStore((state) => state.undoAutoFillCast);

  const handleClick = () => {
    if (!canFill) return;

    const assignments = autoFillCast();
    const hosts = assignments.filter(
      ({ castRole }) => castRole === 'host',
    ).length;
    const players = assignments.length - hosts;
    const skipped = useAppStore
      .getState()
      .scenes.filter(
        (scene) =>
          !scene.isAllPlay &&
          scene.playerTarget === null &&
          scene.playerIds.length === 0,
      ).length;

    let messageKey = 'lineup.autoFilledBoth';
    if (players === 0) messageKey = 'lineup.autoFilledHosts';
    else if (hosts === 0) messageKey = 'lineup.autoFilledPlayers';

    showCastUndoToast(
      t(messageKey, { hosts, players }),
      () => undoAutoFillCast(assignments),
      skipped > 0 ? t('lineup.autoFillSkipped', { count: skipped }) : undefined,
    );
  };

  // aria-disabled rather than disabled: filling the last spot disables the
  // button, and a disabled button would drop keyboard focus.
  return (
    <IconButtonTooltip label={t('lineup.autoFillTooltip')}>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
        aria-disabled={!canFill}
        onClick={handleClick}
      >
        <WandSparkles aria-hidden className="size-4" />
        {t('lineup.autoFill')}
      </Button>
    </IconButtonTooltip>
  );
}
