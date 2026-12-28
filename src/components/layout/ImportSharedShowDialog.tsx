import { AlertCircle, FolderOpen } from 'lucide-react';
import { useEffect, useState } from 'react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { TitleWithIcon } from '@/components/shared/TitleWithIcon';
import {
  processShareImportFromLocation,
  type ImportSharedShowError,
} from '@/lib/import-shared-show';
import { showShareImportSuccess } from '@/lib/show-share-feedback';
import { useTranslation } from '@/i18n';

export function ImportSharedShowDialog() {
  const { t } = useTranslation();
  const [error, setError] = useState<ImportSharedShowError | null>(null);
  const [errorOpen, setErrorOpen] = useState(false);

  useEffect(() => {
    // Not cancelled on cleanup: the first run takes the param out of the URL, so
    // a repeat run (e.g. Strict Mode) finds nothing and only the first reports.
    void processShareImportFromLocation().then((result) => {
      if (result.kind === 'success') {
        showShareImportSuccess(result.outcome, t);
      } else if (result.kind === 'error') {
        setError(result.error);
        setErrorOpen(true);
      }
    });
  }, [t]);

  if (!error) return null;

  return (
    <AlertDialog open={errorOpen} onOpenChange={setErrorOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            <TitleWithIcon icon={error === 'full' ? FolderOpen : AlertCircle}>
              {error === 'full'
                ? t('share.importFullTitle')
                : t('share.importInvalidTitle')}
            </TitleWithIcon>
          </AlertDialogTitle>
          <AlertDialogDescription>
            {error === 'full'
              ? t('share.importFullDescription')
              : t('share.importInvalidDescription')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction>{t('share.importOk')}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
