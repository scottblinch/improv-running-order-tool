import { Minus, Plus, Printer } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MIN_FONT_PX } from '@/lib/print-fit';
import { useTranslation } from '@/i18n';

type PrintFontSizeControlsProps = {
  fontSizePx: number;
  onDecrease: () => void;
  onIncrease: () => void;
  onFontSizeChange: (px: number) => void;
};

const controlButtonClassName =
  'border-neutral-400 bg-white text-neutral-950 hover:bg-neutral-100 hover:text-neutral-950 dark:border-neutral-400 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-100 [&_svg]:text-neutral-950';

const inputClassName =
  'h-7 w-[4.5rem] border-neutral-500 bg-white text-center text-sm text-neutral-950 tabular-nums [appearance:textfield] dark:border-neutral-500 dark:bg-white dark:text-neutral-950 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none';

export function PrintFontSizeControls({
  fontSizePx,
  onDecrease,
  onIncrease,
  onFontSizeChange,
}: PrintFontSizeControlsProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? String(fontSizePx);

  const commitDraft = () => {
    const parsed = Number(draft ?? fontSizePx);

    if (Number.isFinite(parsed)) {
      onFontSizeChange(parsed);
    }

    setDraft(null);
  };

  return (
    <div className="flex shrink-0 items-center justify-center gap-2 px-6 pt-6 pb-3">
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        className={controlButtonClassName}
        onClick={onDecrease}
        aria-label={t('print.decreaseFontSize')}
      >
        <Minus aria-hidden />
      </Button>
      <div className="flex items-center gap-1">
        <Input
          type="number"
          min={MIN_FONT_PX}
          step={1}
          inputMode="numeric"
          value={value}
          onFocus={() => setDraft(String(fontSizePx))}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commitDraft}
          onKeyDown={(event) => {
            // Ignore the Enter that confirms IME text; Safari only reports it as keyCode 229.
            const isImeConfirm =
              // oxlint-disable-next-line typescript/no-deprecated -- no non-deprecated equivalent in Safari
              event.nativeEvent.isComposing || event.keyCode === 229;

            if (event.key === 'Enter' && !isImeConfirm) {
              event.currentTarget.blur();
            }
          }}
          aria-label={t('print.fontSizeLabel')}
          className={inputClassName}
        />
        <span className="text-sm font-medium text-neutral-950">px</span>
      </div>
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        className={controlButtonClassName}
        onClick={onIncrease}
        aria-label={t('print.increaseFontSize')}
      >
        <Plus aria-hidden />
      </Button>
      <div aria-hidden className="mx-2 h-6 w-px shrink-0 bg-neutral-400" />
      <Button
        type="button"
        variant="outline"
        className={controlButtonClassName}
        onClick={() => window.print()}
      >
        <Printer aria-hidden className="size-4" />
        {t('print.print')}
      </Button>
    </div>
  );
}
