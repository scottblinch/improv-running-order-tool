import { useDraggable } from '@dnd-kit/core';
import { GripVertical, X } from 'lucide-react';

import { useDesktopDndEnabled } from '@/components/dnd/desktop-dnd-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { IconButtonTooltip } from '@/components/shared/IconButtonTooltip';
import { cn } from '@/lib/utils';
import { castRoleSurfaceClasses } from '@/lib/cast-role-styles';
import type { CastSlotRole } from '@/lib/cast-role-styles';
import { castPersonDragId } from '@/lib/dnd-ids';
import { formatWarningLabel } from '@/lib/i18n-labels';
import { useHoverStore } from '@/store/useHoverStore';
import { useTranslation } from '@/i18n';
import type { PersonId, SceneId } from '@/types/app';

export type { CastSlotRole };

type CastSlotProps = {
  sceneId: SceneId;
  personId: PersonId;
  name: string;
  castRole: CastSlotRole;
  isWarning: boolean;
  warningLabel?: 'Absent' | 'Removed' | undefined;
  inline?: boolean;
  onRemove?: () => void;
};

export function CastSlot({
  sceneId,
  personId,
  name,
  castRole,
  isWarning,
  warningLabel,
  inline = false,
  onRemove,
}: CastSlotProps) {
  const { t } = useTranslation();
  const isHighlighted = useHoverStore(
    (state) => state.hoveredPersonId === personId,
  );

  // Warning slots (absent or removed people) can't be cast, so can't be moved.
  const canDrag = useDesktopDndEnabled() && !isWarning;
  const { listeners, setNodeRef, isDragging } = useDraggable({
    id: castPersonDragId(sceneId, castRole, personId),
    data: { type: 'cast-person', personId, sceneId, castRole },
    disabled: !canDrag,
  });

  const removeLabel =
    castRole === 'host'
      ? t('lineup.removeHost', { name })
      : t('lineup.removePlayer', { name });

  return (
    <div
      ref={setNodeRef}
      data-person-id={personId}
      // Pointer only: the full listeners would also start a drag when Space or
      // Enter is pressed on the remove button.
      onPointerDown={(event) => listeners?.onPointerDown?.(event)}
      className={cn(
        'items-center gap-2 rounded-lg border px-2 py-1.5 transition-colors select-none',
        inline ? 'inline-flex max-w-full shrink-0' : 'flex w-full',
        isWarning
          ? 'border-destructive/50 bg-destructive/5'
          : castRoleSurfaceClasses(castRole),
        isHighlighted &&
          'ring-2 ring-primary/40 ring-offset-1 ring-offset-background',
        canDrag && 'cursor-grab touch-none active:cursor-grabbing',
        isDragging && 'opacity-50',
      )}
    >
      {canDrag ? (
        <GripVertical
          aria-hidden
          className="size-3.5 shrink-0 text-muted-foreground"
        />
      ) : null}
      <span
        className={cn(
          'truncate text-sm font-medium',
          inline ? 'max-w-40' : 'min-w-0 flex-1',
          isWarning && 'text-muted-foreground line-through',
        )}
      >
        {name}
      </span>
      {isWarning && warningLabel ? (
        <Badge variant="destructive" className="shrink-0">
          {formatWarningLabel(warningLabel)}
        </Badge>
      ) : null}
      {onRemove ? (
        <IconButtonTooltip label={removeLabel}>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="shrink-0"
            aria-label={removeLabel}
            onClick={onRemove}
          >
            <X aria-hidden className="size-4" />
          </Button>
        </IconButtonTooltip>
      ) : null}
    </div>
  );
}
