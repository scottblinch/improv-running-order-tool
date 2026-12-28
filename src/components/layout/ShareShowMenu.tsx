import {
  ChevronDown,
  ClipboardCopy,
  Download,
  Link,
  Share2,
} from 'lucide-react';
import { useState } from 'react';

import { ShareConfirmDialog } from '@/components/layout/ShareConfirmDialog';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { IconButtonTooltip } from '@/components/shared/IconButtonTooltip';
import { useTranslation } from '@/i18n';
import { formatShowDisplayName } from '@/lib/show-date';
import {
  buildShowExportFilename,
  downloadJsonFile,
  serializeShowExport,
} from '@/lib/show-json';
import {
  showShareCopied,
  showShareError,
  showShareExported,
  showShareJsonCopied,
} from '@/lib/show-share-feedback';
import {
  copyPendingText,
  copyShowJson,
  hasSkippedSharePrivacy,
  nativeShareShowUrl,
  shouldUseNativeShare,
} from '@/lib/share-show-action';
import { encodeShowShareParam } from '@/lib/show-share';
import { useAppStore } from '@/store/useAppStore';

type ShareMenuAction = 'share' | 'copy' | 'export' | 'copyJson';

export function ShareShowMenu() {
  const { t } = useTranslation();
  const showName = useAppStore((state) => state.showName);
  const showDate = useAppStore((state) => state.showDate);
  const showVenue = useAppStore((state) => state.showVenue);
  const showTime = useAppStore((state) => state.showTime);
  const persons = useAppStore((state) => state.persons);
  const scenes = useAppStore((state) => state.scenes);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<ShareMenuAction | null>(
    null,
  );

  const shareLabel = formatShowDisplayName(showName);
  const nativeShareAvailable = shouldUseNativeShare();

  const buildShowJson = () =>
    serializeShowExport({
      showName,
      showDate,
      showVenue,
      showTime,
      persons,
      scenes,
    });

  const runAction = async (action: ShareMenuAction) => {
    if (action === 'export') {
      const json = buildShowJson();
      downloadJsonFile(buildShowExportFilename(showName, showDate), json);
      showShareExported(t);
      return;
    }

    if (action === 'copyJson') {
      const outcome = await copyShowJson(buildShowJson());

      if (outcome === 'copied') {
        showShareJsonCopied(t);
        return;
      }

      showShareError('copy_failed', t);
      return;
    }

    const encoding = encodeShowShareParam({
      showName,
      showDate,
      showVenue,
      showTime,
      persons,
      scenes,
    });

    if (action === 'share') {
      const result = await encoding;
      if ('error' in result) {
        showShareError(result.error, t);
        return;
      }

      const outcome = await nativeShareShowUrl({
        url: result.url,
        title: shareLabel,
        text: t('share.nativeText', { showName: shareLabel }),
      });

      if (outcome === 'failed') {
        showShareError('copy_failed', t);
      }

      return;
    }

    const outcome = await copyPendingText(
      encoding.then((result) => {
        if ('error' in result) throw new Error(result.error);
        return result.url;
      }),
    );
    const result = await encoding;

    if ('error' in result) {
      showShareError(result.error, t);
      return;
    }

    if (outcome === 'copied') {
      showShareCopied(t);
      return;
    }

    showShareError('copy_failed', t);
  };

  const requestAction = (action: ShareMenuAction) => {
    if (hasSkippedSharePrivacy()) {
      void runAction(action);
      return;
    }

    setPendingAction(action);
    setConfirmOpen(true);
  };

  const handleConfirm = () => {
    if (!pendingAction) return;

    const action = pendingAction;
    setPendingAction(null);
    void runAction(action);
  };

  return (
    <>
      <DropdownMenu>
        <IconButtonTooltip label={t('share.menu')}>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className="shrink-0 gap-1.5"
              aria-label={t('share.menu')}
            >
              <Share2 aria-hidden className="size-4" />
              <ChevronDown aria-hidden className="size-4 shrink-0 opacity-60" />
            </Button>
          </DropdownMenuTrigger>
        </IconButtonTooltip>
        <DropdownMenuContent align="start" className="w-auto min-w-48">
          {nativeShareAvailable ? (
            <DropdownMenuItem onSelect={() => requestAction('share')}>
              <Share2 aria-hidden className="size-4" />
              {t('share.shareLink')}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem onSelect={() => requestAction('copy')}>
            <Link aria-hidden className="size-4" />
            {t('share.copyLink')}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => requestAction('export')}>
            <Download aria-hidden className="size-4" />
            {t('share.exportJson')}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => requestAction('copyJson')}>
            <ClipboardCopy aria-hidden className="size-4" />
            {t('share.copyJson')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ShareConfirmDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          setConfirmOpen(open);
          if (!open) {
            setPendingAction(null);
          }
        }}
        onConfirm={handleConfirm}
      />
    </>
  );
}
