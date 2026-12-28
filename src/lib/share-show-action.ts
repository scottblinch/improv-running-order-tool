export const SHARE_PRIVACY_SKIP_KEY = 'improv-share-privacy-skipped';

export type ShareShowOutcome = 'shared' | 'copied' | 'cancelled' | 'failed';

export function hasSkippedSharePrivacy(): boolean {
  try {
    return localStorage.getItem(SHARE_PRIVACY_SKIP_KEY) === '1';
  } catch {
    return false;
  }
}

export function setSkippedSharePrivacy(): void {
  try {
    localStorage.setItem(SHARE_PRIVACY_SKIP_KEY, '1');
  } catch {
    // Ignore storage failures; user can confirm again next time.
  }
}

type ShareShowUrlOptions = {
  url: string;
  title: string;
  text: string;
};

/** Native share is best on phones; desktop (incl. macOS) and tablets use clipboard. */
export function shouldUseNativeShare(): boolean {
  if (typeof navigator.share !== 'function') return false;

  const isTouchPrimary = window.matchMedia(
    '(hover: none) and (pointer: coarse)',
  ).matches;

  if (!isTouchPrimary || isTabletDevice()) return false;

  return isMobilePhoneUserAgent();
}

function isTabletDevice(): boolean {
  const ua = navigator.userAgent;

  if (/iPad/i.test(ua)) return true;

  // iPadOS 13+ may report as Mac with touch.
  return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
}

function isMobilePhoneUserAgent(): boolean {
  const ua = navigator.userAgent;

  if (/iPhone|iPod/i.test(ua)) return true;
  if (/Android/i.test(ua) && /Mobile/i.test(ua)) return true;

  return false;
}

export async function copyShareUrl(url: string): Promise<'copied' | 'failed'> {
  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'failed';
  }
}

/**
 * Copy text that isn't ready yet. Safari only allows this if the write starts
 * during the click, so the clipboard is handed a promise.
 */
export async function copyPendingText(
  text: Promise<string>,
): Promise<'copied' | 'failed'> {
  const blob = text.then((value) => new Blob([value], { type: 'text/plain' }));
  // The clipboard may be unavailable and never look at the promise.
  blob.catch(() => undefined);

  try {
    await navigator.clipboard.write([
      new ClipboardItem({ 'text/plain': blob }),
    ]);
    return 'copied';
  } catch {
    return 'failed';
  }
}

export async function copyShowJson(json: string): Promise<'copied' | 'failed'> {
  return copyShareUrl(json);
}

export async function nativeShareShowUrl({
  url,
  title,
  text,
}: ShareShowUrlOptions): Promise<'shared' | 'cancelled' | 'failed'> {
  const shareData = { url, title, text };

  if (typeof navigator.share !== 'function') {
    return 'failed';
  }

  if (
    typeof navigator.canShare === 'function' &&
    !navigator.canShare(shareData)
  ) {
    return 'failed';
  }

  try {
    await navigator.share(shareData);
    return 'shared';
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return 'cancelled';
    }

    return 'failed';
  }
}

export async function shareShowUrl({
  url,
  title,
  text,
}: ShareShowUrlOptions): Promise<ShareShowOutcome> {
  const shareData = { url, title, text };

  if (
    shouldUseNativeShare() &&
    (typeof navigator.canShare !== 'function' || navigator.canShare(shareData))
  ) {
    const outcome = await nativeShareShowUrl({ url, title, text });
    if (outcome === 'shared') return 'shared';
    if (outcome === 'cancelled') return 'cancelled';
  }

  return copyShareUrl(url).then((outcome) =>
    outcome === 'copied' ? 'copied' : 'failed',
  );
}
