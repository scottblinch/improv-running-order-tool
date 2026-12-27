import { ClipboardPaste } from 'lucide-react';
import { type SubmitEvent, useEffect, useId, useRef, useState } from 'react';

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { TitleWithIcon } from '@/components/shared/TitleWithIcon';
import { useTranslation } from '@/i18n';
import { parseShowJson, type ShowJsonParseError } from '@/lib/show-json';
import { cn } from '@/lib/utils';
import type { PersistedState } from '@/types/app';

type ImportShowPasteDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onParsed: (show: PersistedState) => void;
};

type ImportShowPasteDialogFormProps = Omit<ImportShowPasteDialogProps, 'open'>;

function parseErrorMessage(
  error: ShowJsonParseError,
  t: (key: string) => string,
): string {
  if (error === 'too_large') {
    return t('share.importJsonTooLargeDescription');
  }

  if (error === 'unsupported_version') {
    return t('share.importJsonUnsupportedDescription');
  }

  return t('share.importJsonInvalidDescription');
}

function ImportShowPasteDialogForm({
  onOpenChange,
  onParsed,
}: ImportShowPasteDialogFormProps) {
  const { t } = useTranslation();
  const textareaId = useId();
  const errorId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const value = new FormData(event.currentTarget).get('json');
    if (typeof value !== 'string') return;

    const parsed = parseShowJson(value);
    if (!parsed.ok) {
      setError(parseErrorMessage(parsed.error, t));
      textareaRef.current?.focus();
      return;
    }

    setError(null);
    onParsed(parsed.show);
    onOpenChange(false);
  };

  return (
    <form noValidate onSubmit={handleSubmit}>
      <AlertDialogHeader>
        <AlertDialogTitle>
          <TitleWithIcon icon={ClipboardPaste}>
            {t('share.importJsonPasteTitle')}
          </TitleWithIcon>
        </AlertDialogTitle>
        <AlertDialogDescription>
          {t('share.importJsonPasteDescription')}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <div className="py-2">
        <label htmlFor={textareaId} className="sr-only">
          {t('share.importJsonPasteLabel')}
        </label>
        <textarea
          ref={textareaRef}
          id={textareaId}
          name="json"
          rows={8}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          placeholder={t('share.importJsonPastePlaceholder')}
          className={cn(
            'field-sizing-content max-h-64 min-h-32 w-full min-w-0 resize-y rounded-lg border border-control bg-transparent px-2.5 py-2 font-mono text-xs transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30',
            error &&
              'border-destructive ring-3 ring-destructive/20 dark:border-destructive/50 dark:ring-destructive/40',
          )}
          onInput={() => setError(null)}
        />
        {error ? (
          <p
            id={errorId}
            role="alert"
            className="mt-2 text-sm text-destructive"
          >
            {error}
          </p>
        ) : null}
      </div>
      <AlertDialogFooter>
        <AlertDialogCancel type="button">
          {t('common.cancel')}
        </AlertDialogCancel>
        <Button type="submit">
          <ClipboardPaste aria-hidden className="size-4" />
          {t('share.importJsonPasteAction')}
        </Button>
      </AlertDialogFooter>
    </form>
  );
}

export function ImportShowPasteDialog({
  open,
  onOpenChange,
  onParsed,
}: ImportShowPasteDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent dismissOnOutsideClick={false} className="sm:max-w-lg">
        {open ? (
          <ImportShowPasteDialogForm
            key="paste"
            onOpenChange={onOpenChange}
            onParsed={onParsed}
          />
        ) : null}
      </AlertDialogContent>
    </AlertDialog>
  );
}
