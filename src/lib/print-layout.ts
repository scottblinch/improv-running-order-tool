import { formatShowPrintTitle } from '@/lib/show-date';
import type { Scene } from '@/types/app';

/** Typography and spacing for the running-order print view (em = % of base font size). */
export const PRINT_LAYOUT = {
  showTitleSizeEm: 1.35,
  dateSizeEm: 0.8,
  venueSizeEm: 0.85,
  emptyMessageSizeEm: 0.875,
  sceneLineSizeEm: 1,
  titleToDateGapEm: 0.05,
  venueGapEm: 0.15,
  headerToLineupGapEm: 0.9,
  sceneGapEm: 1.15,
} as const;

/** Heuristics for the initial font-size estimate. */
export const PRINT_ESTIMATE = {
  titleCharsPerLine: 12,
  sceneCharsPerLine: 72,
  lineHeightEm: 1.65,
  safetyFactor: 0.9,
  printableHeightFactor: 0.9,
} as const;

export function printEm(value: number): string {
  return `${value}em`;
}

export function estimateTitleLineCount(
  showName: string,
  charsPerLine = PRINT_ESTIMATE.titleCharsPerLine,
): number {
  const title = formatShowPrintTitle(showName);
  return Math.max(1, Math.ceil(title.length / charsPerLine));
}

export function estimateHeaderEm(
  showName: string,
  showVenue: string,
  scenes: Scene[],
): number {
  const titleLines = estimateTitleLineCount(showName);
  let em =
    titleLines * PRINT_LAYOUT.showTitleSizeEm +
    PRINT_LAYOUT.titleToDateGapEm +
    PRINT_LAYOUT.dateSizeEm +
    PRINT_LAYOUT.headerToLineupGapEm;

  if (showVenue.trim()) {
    em += PRINT_LAYOUT.venueGapEm + PRINT_LAYOUT.venueSizeEm;
  }

  if (scenes.length === 0) {
    em += PRINT_LAYOUT.emptyMessageSizeEm;
  }

  return em;
}

export function emToEstimateLines(em: number): number {
  return em / PRINT_ESTIMATE.lineHeightEm;
}
