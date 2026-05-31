import { useCallback, useRef } from 'react';
import { Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { IconButtonTooltip } from '@/components/shared/IconButtonTooltip';
import { useA11yAnnounce } from '@/hooks/useA11yAnnounce';
import { useExitPrintPreviewOnEscape } from '@/hooks/useExitPrintPreviewOnEscape';
import { useTranslation } from '@/i18n';
import { LINEUP_HEADING_ID } from '@/lib/a11y-ids';
import { usePrintPreviewStore } from '@/store/usePrintPreviewStore';

export function PrintPreviewToggle() {
  const { t } = useTranslation();
  const announceA11y = useA11yAnnounce();
  const enabled = usePrintPreviewStore((state) => state.enabled);
  const toggle = usePrintPreviewStore((state) => state.toggle);
  const disable = usePrintPreviewStore((state) => state.disable);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const label = enabled ? t('print.exitView') : t('print.view');

  const exitPreview = useCallback(() => {
    disable();
    announceA11y('a11y.printPreviewOff');
    requestAnimationFrame(() => buttonRef.current?.focus());
  }, [announceA11y, disable]);

  useExitPrintPreviewOnEscape(exitPreview);

  const handleToggle = () => {
    if (enabled) {
      exitPreview();
      return;
    }

    toggle();
    announceA11y('a11y.printPreviewOn');

    requestAnimationFrame(() => {
      document.getElementById(LINEUP_HEADING_ID)?.focus();
    });
  };

  return (
    <IconButtonTooltip label={label}>
      <Button
        ref={buttonRef}
        type="button"
        variant={enabled ? 'default' : 'outline'}
        size="icon"
        className="shrink-0"
        aria-label={label}
        aria-pressed={enabled}
        onClick={handleToggle}
      >
        <Printer aria-hidden className="size-4" />
      </Button>
    </IconButtonTooltip>
  );
}
