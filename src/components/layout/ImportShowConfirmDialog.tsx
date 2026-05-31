import { FileUp } from 'lucide-react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { TitleWithIcon } from '@/components/shared/TitleWithIcon';
import { formatShowDisplayName } from '@/lib/show-date';
import { useTranslation } from '@/i18n';
import type { PersistedState } from '@/types/app';

type ImportShowConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  show: PersistedState | null;
  onConfirm: () => void;
};

export function ImportShowConfirmDialog({
  open,
  onOpenChange,
  show,
  onConfirm,
}: ImportShowConfirmDialogProps) {
  const { t } = useTranslation();
  const showName = show ? formatShowDisplayName(show.showName) : '';

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            <TitleWithIcon icon={FileUp}>
              {t('share.importJsonConfirmTitle')}
            </TitleWithIcon>
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t('share.importJsonConfirmDescription', { showName })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>
            {t('share.importJsonConfirmAction')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
