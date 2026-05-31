import { normalizePersistedSlice } from '@/store/hydrate-persisted-state';
import type { PersistedState } from '@/types/app';

export const SHOW_JSON_FORMAT = 'improv-running-order';
export const SHOW_JSON_VERSION = 1;
export const MAX_JSON_IMPORT_BYTES = 2 * 1024 * 1024;

type ShowJsonEnvelope = {
  format: typeof SHOW_JSON_FORMAT;
  version: typeof SHOW_JSON_VERSION;
  kind: 'show';
  exportedAt: string;
  show: unknown;
};

export type ShowJsonParseError =
  | 'invalid'
  | 'too_large'
  | 'unsupported_version';

export type ShowJsonParseResult =
  | { ok: true; show: PersistedState }
  | { ok: false; error: ShowJsonParseError };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isShowJsonEnvelope(value: unknown): value is ShowJsonEnvelope {
  return (
    isRecord(value) &&
    value.format === SHOW_JSON_FORMAT &&
    value.kind === 'show' &&
    typeof value.version === 'number' &&
    typeof value.exportedAt === 'string' &&
    'show' in value
  );
}

export function serializeShowExport(state: PersistedState): string {
  const envelope: ShowJsonEnvelope = {
    format: SHOW_JSON_FORMAT,
    version: SHOW_JSON_VERSION,
    kind: 'show',
    exportedAt: new Date().toISOString(),
    show: {
      showName: state.showName,
      showDate: state.showDate,
      showVenue: state.showVenue,
      showTime: state.showTime,
      persons: state.persons,
      scenes: state.scenes,
    },
  };

  return `${JSON.stringify(envelope, null, 2)}\n`;
}

export function parseShowJson(text: string): ShowJsonParseResult {
  if (text.length > MAX_JSON_IMPORT_BYTES) {
    return { ok: false, error: 'too_large' };
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'invalid' };
  }

  if (!isShowJsonEnvelope(parsed)) {
    return { ok: false, error: 'invalid' };
  }

  if (parsed.version !== SHOW_JSON_VERSION) {
    return { ok: false, error: 'unsupported_version' };
  }

  return { ok: true, show: normalizePersistedSlice(parsed.show) };
}

export function buildShowExportFilename(
  showName: string,
  showDate: string,
): string {
  const slug =
    showName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'show';

  return `${slug}-${showDate}.json`;
}

export function downloadJsonFile(filename: string, json: string): void {
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
