import {
  formatRunningOrderCastSuffix,
  formatRunningOrderSceneName,
} from '@/lib/format-running-order-print';
import {
  emToEstimateLines,
  estimateHeaderEm,
  PRINT_ESTIMATE,
  PRINT_LAYOUT,
} from '@/lib/print-layout';
import type { Person, Scene } from '@/types/app';

/** US Letter page size and @page margins (see index.css). */
export const PRINT_PAGE_WIDTH = '8.5in';
export const PRINT_PAGE_HEIGHT = '11in';
export const PRINT_PAGE_MARGIN = '1.2cm';

const US_LETTER_HEIGHT_MM = 279;
const PRINT_PAGE_VERTICAL_MARGIN_MM = 24;
const CSS_PX_PER_MM = 96 / 25.4;

const BASE_FONT_PX = 16;
const MIN_SCALE = 0.6;

export const FONT_SIZE_ADJUST_STEP = 4;
export const MIN_FONT_PX = Math.round(BASE_FONT_PX * MIN_SCALE);
export const MAX_ESTIMATE_FONT_PX = 100;

/** Printable page height in CSS px (US Letter, 1.2cm @page margins). */
export function getPrintableHeightPx(): number {
  return Math.round(
    (US_LETTER_HEIGHT_MM - PRINT_PAGE_VERTICAL_MARGIN_MM) * CSS_PX_PER_MM,
  );
}

/** Leave room for browser print headers/footers and rounding. */
export function getPrintFitHeightPx(): number {
  return Math.round(
    getPrintableHeightPx() * PRINT_ESTIMATE.printableHeightFactor,
  );
}

export function estimatePrintLineCount(
  persons: Person[],
  scenes: Scene[],
  showName: string,
  showVenue: string,
): number {
  let lines = emToEstimateLines(estimateHeaderEm(showName, showVenue, scenes));

  for (const [index, scene] of scenes.entries()) {
    const sceneName = formatRunningOrderSceneName(scene.name);
    const castSuffix = formatRunningOrderCastSuffix(persons, scene);
    const line = castSuffix ? `${sceneName} - ${castSuffix}` : sceneName;
    lines += Math.max(
      1,
      Math.ceil(line.length / PRINT_ESTIMATE.sceneCharsPerLine),
    );

    if (index > 0) {
      lines += emToEstimateLines(PRINT_LAYOUT.sceneGapEm);
    }
  }

  return lines;
}

export function estimatePrintFitScale(
  persons: Person[],
  scenes: Scene[],
  showName: string,
  showVenue: string,
): number {
  const printable = getPrintFitHeightPx();
  const lineCount = estimatePrintLineCount(
    persons,
    scenes,
    showName,
    showVenue,
  );
  const targetFontPx = printable / (lineCount * PRINT_ESTIMATE.lineHeightEm);
  const scale = targetFontPx / BASE_FONT_PX;

  return Math.max(MIN_SCALE, scale);
}

export function clampPrintFontSizePx(px: number): number {
  return Math.max(MIN_FONT_PX, Math.round(px));
}

export function roundDownToFontStep(px: number): number {
  return Math.floor(px / FONT_SIZE_ADJUST_STEP) * FONT_SIZE_ADJUST_STEP;
}

export function getPrintFontSizePx(
  persons: Person[],
  scenes: Scene[],
  showName: string,
  showVenue: string,
): number {
  const estimated =
    BASE_FONT_PX * estimatePrintFitScale(persons, scenes, showName, showVenue);

  return clampPrintFontSizePx(
    Math.min(
      MAX_ESTIMATE_FONT_PX,
      roundDownToFontStep(Math.round(estimated * PRINT_ESTIMATE.safetyFactor)),
    ),
  );
}

export { BASE_FONT_PX };
