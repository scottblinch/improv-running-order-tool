import { useState } from 'react';
import { toast } from 'sonner';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  GripVertical,
  Copy,
  Mic2,
  MoreHorizontal,
  Pencil,
  Trash2,
  Users,
} from 'lucide-react';

import { useDesktopDndEnabled } from '@/components/dnd/desktop-dnd-context';
import { HostCastControl } from '@/components/running-order/HostCastControl';
import { PlayerTargetSelect } from '@/components/running-order/PlayerTargetSelect';
import { PlayersCastControl } from '@/components/running-order/PlayersCastControl';
import { RenameSceneDialog } from '@/components/running-order/RenameSceneDialog';
import { SceneReorderButtons } from '@/components/running-order/SceneReorderButtons';
import { IconButtonTooltip } from '@/components/shared/IconButtonTooltip';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { sceneDragId } from '@/lib/dnd-ids';
import { castRoleLabelClasses } from '@/lib/cast-role-styles';
import { SCENE_REORDER_HELP_ID } from '@/lib/a11y-ids';
import { restorePageFocus } from '@/lib/page-focus';
import { showUndoToast } from '@/lib/undo-toast';
import { cn } from '@/lib/utils';
import { useA11yAnnounce } from '@/hooks/useA11yAnnounce';
import { useTranslation } from '@/i18n';
import { canAddScene } from '@/lib/input-security';
import { useAppStore } from '@/store/useAppStore';
import type { Scene } from '@/types/app';

type SceneCardProps = {
  scene: Scene;
  index: number;
  sceneCount: number;
};

export function SceneCard({ scene, index, sceneCount }: SceneCardProps) {
  const { t } = useTranslation();
  const announceA11y = useA11yAnnounce();
  const renameScene = useAppStore((state) => state.renameScene);
  const duplicateScene = useAppStore((state) => state.duplicateScene);
  const removeScene = useAppStore((state) => state.removeScene);
  const undoRemoveScene = useAppStore((state) => state.undoRemoveScene);
  const setAllPlay = useAppStore((state) => state.setAllPlay);
  const undoAllPlay = useAppStore((state) => state.undoAllPlay);
  const canDuplicateScene = canAddScene(sceneCount);

  const [renameOpen, setRenameOpen] = useState(false);
  const desktopDndEnabled = useDesktopDndEnabled();

  const handleSelectAllPlay = () => {
    const before = useAppStore.getState();
    setAllPlay(scene.id, true);

    if (scene.playerIds.length === 0) {
      announceA11y('a11y.enabledAllPlay', { scene: scene.name });
      return;
    }

    showUndoToast(t('a11y.enabledAllPlay', { scene: scene.name }), () =>
      undoAllPlay(scene.id, before),
    );
  };

  const handleRemoveScene = () => {
    const before = useAppStore.getState();
    removeScene(scene.id);
    showUndoToast(t('a11y.removedScene', { name: scene.name }), () => {
      if (!undoRemoveScene(scene.id, before)) {
        toast.error(t('lineup.restoreSceneFull', { name: scene.name }));
      }
    });
    // The menu's button is gone with the scene, so focus would be lost.
    setTimeout(restorePageFocus);
  };

  const handleDuplicateScene = () => {
    duplicateScene(scene.id);
    const duplicateName = useAppStore.getState().scenes[index + 1]?.name;

    announceA11y('a11y.duplicatedScene', {
      source: scene.name,
      name: duplicateName ?? scene.name,
    });
  };

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: sceneDragId(scene.id),
    data: { type: 'scene', sceneId: scene.id },
    disabled: !desktopDndEnabled,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <>
      <li
        ref={setNodeRef}
        style={style}
        className={cn(
          'rounded-xl border bg-card px-4 py-2 ring-1 ring-foreground/10',
          isDragging && 'opacity-50',
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-start gap-2">
            <IconButtonTooltip
              label={t('lineup.reorderScene', { name: scene.name })}
            >
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="mt-0.5 hidden shrink-0 cursor-grab touch-none active:cursor-grabbing md:inline-flex print:hidden"
                aria-label={t('lineup.reorderScene', { name: scene.name })}
                disabled={!desktopDndEnabled}
                {...listeners}
                {...attributes}
                aria-describedby={SCENE_REORDER_HELP_ID}
              >
                <GripVertical aria-hidden className="size-4" />
              </Button>
            </IconButtonTooltip>
            <SceneReorderButtons
              sceneId={scene.id}
              sceneName={scene.name}
              index={index}
              sceneCount={sceneCount}
            />
            <div className="min-w-0 flex-1">
              <h3 className="truncate font-medium">
                <span className="text-muted-foreground">{index + 1}.</span>{' '}
                {scene.name}
              </h3>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <PlayerTargetSelect
              scene={scene}
              onSelectAllPlay={handleSelectAllPlay}
            />
            <DropdownMenu>
              <IconButtonTooltip
                label={t('lineup.actionsForScene', { name: scene.name })}
              >
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="shrink-0"
                    aria-label={t('lineup.actionsForScene', {
                      name: scene.name,
                    })}
                  >
                    <MoreHorizontal aria-hidden className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
              </IconButtonTooltip>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  title={t('lineup.renameSceneItemTitle', { name: scene.name })}
                  onSelect={() => setRenameOpen(true)}
                >
                  <Pencil aria-hidden className="size-4" />
                  {t('common.rename')}
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={!canDuplicateScene}
                  title={t('lineup.duplicateSceneItemTitle', {
                    name: scene.name,
                  })}
                  onSelect={handleDuplicateScene}
                >
                  <Copy aria-hidden className="size-4" />
                  {t('common.duplicate')}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  title={t('lineup.removeSceneItemTitle', { name: scene.name })}
                  onSelect={handleRemoveScene}
                >
                  <Trash2 aria-hidden className="size-4" />
                  {t('common.delete')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div className="mt-2 flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center md:gap-x-4 md:gap-y-2">
          <div
            role="group"
            aria-labelledby={`${scene.id}-host-label`}
            className="flex min-w-0 items-center gap-2"
          >
            <span id={`${scene.id}-host-label`} className="sr-only">
              {t('common.host')}
            </span>
            <span title={t('common.host')} aria-hidden className="shrink-0">
              <Mic2 className={cn('size-3.5', castRoleLabelClasses('host'))} />
            </span>
            <HostCastControl scene={scene} />
          </div>

          <div
            role="group"
            aria-labelledby={`${scene.id}-players-label`}
            className="flex min-w-0 flex-1 items-center gap-2"
          >
            <span id={`${scene.id}-players-label`} className="sr-only">
              {t('common.players')}
            </span>
            <span title={t('common.players')} aria-hidden className="shrink-0">
              <Users
                className={cn('size-3.5', castRoleLabelClasses('player'))}
              />
            </span>
            <PlayersCastControl scene={scene} />
          </div>
        </div>
      </li>

      <RenameSceneDialog
        open={renameOpen}
        onOpenChange={setRenameOpen}
        currentName={scene.name}
        onConfirm={(name) => renameScene(scene.id, name)}
      />
    </>
  );
}
