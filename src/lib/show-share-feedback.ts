import { toast } from 'sonner';

export type ShareError = 'too_large' | 'encode_failed' | 'copy_failed';

export function showShareError(
  error: ShareError,
  t: (key: string) => string,
): void {
  if (error === 'too_large') {
    toast.error(t('share.tooLargeTitle'), {
      description: t('share.tooLargeDescription'),
    });
    return;
  }

  if (error === 'copy_failed') {
    toast.error(t('share.copyFailedTitle'), {
      description: t('share.copyFailedDescription'),
    });
    return;
  }

  toast.error(t('share.encodeFailedTitle'), {
    description: t('share.encodeFailedDescription'),
  });
}

export function showShareCopied(t: (key: string) => string): void {
  toast.success(t('share.copied'));
}

export function showShareExported(t: (key: string) => string): void {
  toast.success(t('share.exportedJson'));
}

export function showShareJsonCopied(t: (key: string) => string): void {
  toast.success(t('share.copiedJson'));
}

export function showJsonImportSuccess(t: (key: string) => string): void {
  toast.success(t('share.importedJson'));
}

export function showJsonImportError(
  error: 'invalid' | 'too_large' | 'unsupported_version' | 'full',
  t: (key: string) => string,
): void {
  if (error === 'full') {
    toast.error(t('share.importFullTitle'), {
      description: t('share.importFullDescription'),
    });
    return;
  }

  if (error === 'too_large') {
    toast.error(t('share.importJsonTooLargeTitle'), {
      description: t('share.importJsonTooLargeDescription'),
    });
    return;
  }

  if (error === 'unsupported_version') {
    toast.error(t('share.importJsonUnsupportedTitle'), {
      description: t('share.importJsonUnsupportedDescription'),
    });
    return;
  }

  toast.error(t('share.importJsonInvalidTitle'), {
    description: t('share.importJsonInvalidDescription'),
  });
}

export function showShareImportSuccess(
  outcome: 'imported' | 'existing',
  t: (key: string) => string,
): void {
  toast.success(
    outcome === 'imported' ? t('share.imported') : t('share.openedExisting'),
  );
}
