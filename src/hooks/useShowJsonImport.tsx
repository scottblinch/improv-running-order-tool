import { type ChangeEvent, type ReactNode, useRef, useState } from 'react';

import { ImportShowConfirmDialog } from '@/components/layout/ImportShowConfirmDialog';
import { ImportShowPasteDialog } from '@/components/layout/ImportShowPasteDialog';
import { useA11yAnnounce } from '@/hooks/useA11yAnnounce';
import { useTranslation } from '@/i18n';
import { parseShowJson } from '@/lib/show-json';
import {
  showJsonImportError,
  showJsonImportSuccess,
} from '@/lib/show-share-feedback';
import { formatShowMenuLabel } from '@/lib/show-workspace';
import { useAppStore } from '@/store/useAppStore';
import type { PersistedState } from '@/types/app';

type ShowJsonImport = {
  openFilePicker: () => void;
  openPasteDialog: () => void;
  /** File input and dialogs; render once, outside any menu that can close. */
  importUi: ReactNode;
};

/** Import one show from a JSON file or pasted JSON, with a confirm step. */
export function useShowJsonImport(): ShowJsonImport {
  const { t } = useTranslation();
  const announceA11y = useA11yAnnounce();
  const importShowJson = useAppStore((state) => state.importShowJson);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importTarget, setImportTarget] = useState<PersistedState | null>(null);
  const [pasteDialogOpen, setPasteDialogOpen] = useState(false);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) return;

    const parsed = parseShowJson(await file.text());

    if (!parsed.ok) {
      showJsonImportError(parsed.error, t);
      return;
    }

    setImportTarget(parsed.show);
  };

  const confirmImport = () => {
    if (!importTarget) return;

    const outcome = importShowJson(importTarget);
    setImportTarget(null);

    if (outcome === 'full') {
      showJsonImportError('full', t);
      return;
    }

    const { showName, showDate, showVenue, showTime } = useAppStore.getState();
    announceA11y('a11y.importedShow', {
      label: formatShowMenuLabel(showName, showDate, showVenue, showTime),
    });
    showJsonImportSuccess(t);
  };

  return {
    openFilePicker: () => fileInputRef.current?.click(),
    openPasteDialog: () => setPasteDialogOpen(true),
    importUi: (
      <>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => void handleFileChange(event)}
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
          onConfirm={confirmImport}
        />
      </>
    ),
  };
}
