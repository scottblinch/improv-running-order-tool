import { ChevronDown, ChevronUp } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { IconButtonTooltip } from '@/components/shared/IconButtonTooltip';
import { useA11yAnnounce } from '@/hooks/useA11yAnnounce';
import { useTranslation } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';
import type { SceneId } from '@/types/app';

type SceneReorderButtonsProps = {
  sceneId: SceneId;
  sceneName: string;
  index: number;
  sceneCount: number;
};

export function SceneReorderButtons({
  sceneId,
  sceneName,
  index,
  sceneCount,
}: SceneReorderButtonsProps) {
  const { t } = useTranslation();
  const moveScene = useAppStore((state) => state.moveScene);
  const announceA11y = useA11yAnnounce();
  // Use aria-disabled below: disabling a focused button drops keyboard focus.
  const isFirst = index === 0;
  const isLast = index >= sceneCount - 1;
  const moveUpLabel = t('lineup.moveSceneUp', { name: sceneName });
  const moveDownLabel = t('lineup.moveSceneDown', { name: sceneName });

  return (
    <div className="flex shrink-0 flex-col gap-0.5 md:hidden">
      <IconButtonTooltip label={moveUpLabel}>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className="size-7 aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
          aria-label={moveUpLabel}
          aria-disabled={isFirst}
          onClick={() => {
            if (isFirst) return;

            moveScene(sceneId, 'up');
            announceA11y('a11y.movedSceneUp', { name: sceneName });
          }}
        >
          <ChevronUp aria-hidden className="size-4" />
        </Button>
      </IconButtonTooltip>
      <IconButtonTooltip label={moveDownLabel}>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className="size-7 aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
          aria-label={moveDownLabel}
          aria-disabled={isLast}
          onClick={() => {
            if (isLast) return;

            moveScene(sceneId, 'down');
            announceA11y('a11y.movedSceneDown', { name: sceneName });
          }}
        >
          <ChevronDown aria-hidden className="size-4" />
        </Button>
      </IconButtonTooltip>
    </div>
  );
}
