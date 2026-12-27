import { LINEUP_HEADING_ID, NEW_SHOW_BUTTON_ID } from '@/lib/a11y-ids';

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';

/** Temporary layers that disappear, so focus can't return to them. */
const TEMPORARY_LAYERS = [
  '[role="dialog"]',
  '[role="alertdialog"]',
  '[role="menu"]',
  '[data-radix-popper-content-wrapper]',
  '[data-radix-focus-guard]',
  '[data-sonner-toaster]',
].join();

let lastUsed: { element: HTMLElement; sectionHeadingId: string | null } | null =
  null;

function rememberPageElement(event: Event) {
  if (!(event.target instanceof Element)) return;

  const element = event.target.closest<HTMLElement>(FOCUSABLE);
  if (!element || element.closest(TEMPORARY_LAYERS)) return;

  lastUsed = {
    element,
    sectionHeadingId:
      element.closest('aside, main')?.getAttribute('aria-labelledby') ?? null,
  };
}

if (typeof document !== 'undefined') {
  document.addEventListener('focusin', rememberPageElement);
  // Safari doesn't focus buttons when they are clicked.
  document.addEventListener('pointerdown', rememberPageElement, true);
}

/**
 * Return focus to the control last used on the page after a dialog closes. If
 * that control is gone (e.g. its scene was deleted), use its section heading.
 */
export function restorePageFocus(): boolean {
  if (!lastUsed) return false;

  const candidates = [
    lastUsed.element,
    ...[lastUsed.sectionHeadingId, LINEUP_HEADING_ID, NEW_SHOW_BUTTON_ID].map(
      (id) => (id ? document.getElementById(id) : null),
    ),
  ];

  return candidates.some((candidate) => {
    candidate?.focus();
    return candidate !== null && document.activeElement === candidate;
  });
}
