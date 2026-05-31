import { useRef, useState, useId, type ChangeEvent } from 'react';
import {
  Check,
  ChevronDown,
  ClipboardPaste,
  Copy,
  FileUp,
  History,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';

import { DeleteShowDialog } from '@/components/layout/DeleteShowDialog';
import { DuplicateShowDialog } from '@/components/layout/DuplicateShowDialog';
import { ImportShowConfirmDialog } from '@/components/layout/ImportShowConfirmDialog';
import { ImportShowPasteDialog } from '@/components/layout/ImportShowPasteDialog';
import { IconButtonTooltip } from '@/components/shared/IconButtonTooltip';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTranslation } from '@/i18n';
import { canAddShow, INPUT_LIMITS } from '@/lib/input-security';
import {
  formatShowMenuLabel,
  partitionShowsByShowDate,
} from '@/lib/show-workspace';
import { formatShowDisplayName } from '@/lib/show-date';
import { parseShowJson } from '@/lib/show-json';
import {
  showJsonImportError,
  showJsonImportSuccess,
} from '@/lib/show-share-feedback';
import { useA11yAnnounce } from '@/hooks/useA11yAnnounce';
import { useAppStore } from '@/store/useAppStore';
import type { PersistedState, ShowId, ShowRecord } from '@/types/app';

type ShowMenuItemProps = {
  show: ShowRecord;
  isActive: boolean;
  canDelete: boolean;
  canDuplicate: boolean;
  onSwitch: (id: ShowId) => void;
  onDuplicate: (target: { id: ShowId; label: string }) => void;
  onDelete: (target: { id: ShowId; label: string }) => void;
};

function ShowMenuItem({
  show,
  isActive,
  canDelete,
  canDuplicate,
  onSwitch,
  onDuplicate,
  onDelete,
}: ShowMenuItemProps) {
  const { t } = useTranslation();
  const label = formatShowMenuLabel(
    show.showName,
    show.showDate,
    show.showVenue,
    show.showTime,
  );
  const duplicateLabel = t('workspace.duplicateShowItemTitle', { label });
  const deleteLabel = t('workspace.deleteShowItemTitle', { label });

  return (
    <DropdownMenuGroup className="flex items-center">
      <DropdownMenuItem
        className="min-w-0 flex-1"
        title={t('workspace.switchShowItemTitle', { label })}
        aria-current={isActive ? 'true' : undefined}
        onSelect={() => {
          if (!isActive) {
            onSwitch(show.id);
          }
        }}
      >
        <Check
          aria-hidden
          className={`size-4 shrink-0 ${isActive ? 'opacity-100' : 'opacity-0'}`}
        />
        <span className="min-w-0 flex-1 truncate">{label}</span>
      </DropdownMenuItem>
      <IconButtonTooltip label={duplicateLabel}>
        <DropdownMenuItem
          className="shrink-0 px-2"
          disabled={!canDuplicate}
          title={duplicateLabel}
          aria-label={duplicateLabel}
          onSelect={(event) => {
            event.preventDefault();
            if (!canDuplicate) return;
            onDuplicate({ id: show.id, label });
          }}
        >
          <Copy aria-hidden className="size-3.5" />
        </DropdownMenuItem>
      </IconButtonTooltip>
      {canDelete ? (
        <IconButtonTooltip label={deleteLabel}>
          <DropdownMenuItem
            variant="destructive"
            className="shrink-0 px-2"
            aria-label={deleteLabel}
            onSelect={(event) => {
              event.preventDefault();
              onDelete({ id: show.id, label });
            }}
          >
            <Trash2 aria-hidden className="size-3.5" />
          </DropdownMenuItem>
        </IconButtonTooltip>
      ) : null}
    </DropdownMenuGroup>
  );
}

export function ShowSwitcher() {
  const { t } = useTranslation();
  const announceA11y = useA11yAnnounce();
  const activeShowId = useAppStore((state) => state.activeShowId);
  const shows = useAppStore((state) => state.shows);
  const showName = useAppStore((state) => state.showName);
  const showDate = useAppStore((state) => state.showDate);
  const showVenue = useAppStore((state) => state.showVenue);
  const showTime = useAppStore((state) => state.showTime);
  const createShow = useAppStore((state) => state.createShow);
  const duplicateShow = useAppStore((state) => state.duplicateShow);
  const switchShow = useAppStore((state) => state.switchShow);
  const deleteShow = useAppStore((state) => state.deleteShow);
  const importShowJson = useAppStore((state) => state.importShowJson);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importTarget, setImportTarget] = useState<PersistedState | null>(null);
  const [pasteDialogOpen, setPasteDialogOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<{
    id: ShowId;
    label: string;
  } | null>(null);
  const [duplicateTarget, setDuplicateTarget] = useState<{
    id: ShowId;
    label: string;
  } | null>(null);

  const maxShowsHintId = useId();
  const currentLabel = formatShowDisplayName(showName);
  const currentMenuLabel = formatShowMenuLabel(
    showName,
    showDate,
    showVenue,
    showTime,
  );
  const { currentAndUpcoming, past } = partitionShowsByShowDate(shows);
  const canCreate = canAddShow(shows.length);
  const canDuplicate = canCreate;
  const canDelete = shows.length >= 1;
  const hasPastSection = past.length > 0;
  const upcomingLabel = hasPastSection
    ? t('workspace.upcomingShows')
    : t('workspace.savedShows');

  const handleSwitchShow = (id: ShowId) => {
    const show = shows.find((item) => item.id === id);
    switchShow(id);
    if (show) {
      announceA11y('a11y.switchedShow', {
        label: formatShowMenuLabel(
          show.showName,
          show.showDate,
          show.showVenue,
          show.showTime,
        ),
      });
    }
  };

  const handleDuplicateShow = (target: { id: ShowId; label: string }) => {
    setDuplicateTarget(target);
  };

  const confirmDuplicateShow = () => {
    if (!duplicateTarget) return;

    const { id, label: sourceLabel } = duplicateTarget;
    duplicateShow(id);
    const {
      showName: nextName,
      showDate: nextDate,
      showVenue: nextVenue,
      showTime: nextTime,
    } = useAppStore.getState();
    announceA11y('a11y.duplicatedShow', {
      source: sourceLabel,
      label: formatShowMenuLabel(nextName, nextDate, nextVenue, nextTime),
    });
    setDuplicateTarget(null);
  };

  const handleCreateShow = () => {
    createShow();
    const {
      showName: nextName,
      showDate: nextDate,
      showVenue: nextVenue,
      showTime: nextTime,
    } = useAppStore.getState();
    announceA11y('a11y.createdShow', {
      label: formatShowMenuLabel(nextName, nextDate, nextVenue, nextTime),
    });
  };

  const queueImportShow = (text: string) => {
    const parsed = parseShowJson(text);

    if (!parsed.ok) {
      showJsonImportError(parsed.error, t);
      return;
    }

    setImportTarget(parsed.show);
  };

  const handleImportFileChange = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) return;

    queueImportShow(await file.text());
  };

  const confirmImportShow = () => {
    if (!importTarget) return;

    const outcome = importShowJson(importTarget);

    if (outcome === 'full') {
      showJsonImportError('full', t);
      setImportTarget(null);
      return;
    }

    const {
      showName: nextName,
      showDate: nextDate,
      showVenue: nextVenue,
      showTime: nextTime,
    } = useAppStore.getState();
    announceA11y('a11y.importedShow', {
      label: formatShowMenuLabel(nextName, nextDate, nextVenue, nextTime),
    });
    showJsonImportSuccess(t);
    setImportTarget(null);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="max-w-56 min-w-0 shrink justify-between gap-2 font-heading font-semibold tracking-tight"
            aria-label={t('header.switchShowNamed', {
              label: currentMenuLabel,
            })}
          >
            <span className="flex min-w-0 flex-1 items-center gap-1.5 truncate">
              <Sparkles aria-hidden className="size-3.5 shrink-0 opacity-70" />
              {currentLabel}
            </span>
            <ChevronDown aria-hidden className="size-4 shrink-0 opacity-60" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-72">
          {currentAndUpcoming.length > 0 ? (
            <>
              <DropdownMenuLabel className="flex items-center gap-1.5">
                <Sparkles aria-hidden className="size-3.5 opacity-60" />
                {upcomingLabel}
              </DropdownMenuLabel>
              {currentAndUpcoming.map((show) => (
                <ShowMenuItem
                  key={show.id}
                  show={show}
                  isActive={show.id === activeShowId}
                  canDelete={canDelete}
                  canDuplicate={canDuplicate}
                  onSwitch={handleSwitchShow}
                  onDuplicate={handleDuplicateShow}
                  onDelete={setDeleteTarget}
                />
              ))}
            </>
          ) : null}
          {hasPastSection ? (
            <>
              {currentAndUpcoming.length > 0 ? <DropdownMenuSeparator /> : null}
              <DropdownMenuLabel className="flex items-center gap-1.5">
                <History aria-hidden className="size-3.5 opacity-60" />
                {t('workspace.pastShows')}
              </DropdownMenuLabel>
              {past.map((show) => (
                <ShowMenuItem
                  key={show.id}
                  show={show}
                  isActive={show.id === activeShowId}
                  canDelete={canDelete}
                  canDuplicate={canDuplicate}
                  onSwitch={handleSwitchShow}
                  onDuplicate={handleDuplicateShow}
                  onDelete={setDeleteTarget}
                />
              ))}
            </>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            title={t('workspace.importShowItemTitle')}
            onSelect={(event) => {
              event.preventDefault();
              fileInputRef.current?.click();
            }}
          >
            <FileUp aria-hidden className="size-4" />
            {t('share.importJson')}
          </DropdownMenuItem>
          <DropdownMenuItem
            title={t('workspace.pasteShowItemTitle')}
            onSelect={(event) => {
              event.preventDefault();
              setPasteDialogOpen(true);
            }}
          >
            <ClipboardPaste aria-hidden className="size-4" />
            {t('share.pasteJson')}
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={!canCreate}
            title={t('workspace.newShowItemTitle')}
            aria-describedby={!canCreate ? maxShowsHintId : undefined}
            onSelect={handleCreateShow}
          >
            <Plus aria-hidden className="size-4" />
            {t('workspace.newShow')}
            {!canCreate ? (
              <>
                {` (${INPUT_LIMITS.maxShows})`}
                <span id={maxShowsHintId} className="sr-only">
                  {t('workspace.newShowMaxShows', {
                    max: INPUT_LIMITS.maxShows,
                  })}
                </span>
              </>
            ) : null}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="sr-only"
        onChange={(event) => void handleImportFileChange(event)}
      />

      <ImportShowPasteDialog
        open={pasteDialogOpen}
        onOpenChange={setPasteDialogOpen}
        onParsed={setImportTarget}
      />

      <ImportShowConfirmDialog
        open={importTarget !== null}
        onOpenChange={(open) => {
          if (!open) setImportTarget(null);
        }}
        show={importTarget}
        onConfirm={confirmImportShow}
      />

      <DuplicateShowDialog
        open={duplicateTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDuplicateTarget(null);
        }}
        label={duplicateTarget?.label ?? ''}
        onConfirm={confirmDuplicateShow}
      />

      <DeleteShowDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        label={deleteTarget?.label ?? ''}
        description={
          shows.length === 1 ? t('workspace.deleteLastDescription') : undefined
        }
        onConfirm={() => {
          if (!deleteTarget) return;

          const { label } = deleteTarget;
          deleteShow(deleteTarget.id);
          announceA11y('a11y.deletedShow', { label });
          setDeleteTarget(null);
        }}
      />
    </>
  );
}
