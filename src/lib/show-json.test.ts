import { describe, expect, it } from 'vitest';

import {
  parseShowJson,
  serializeShowExport,
  SHOW_JSON_VERSION,
} from '@/lib/show-json';
import type { PersistedState } from '@/types/app';

const sampleShow: PersistedState = {
  showName: 'Game Night',
  showDate: '2026-05-31',
  showVenue: 'The Hideout',
  showTime: '19:30',
  persons: [
    {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Alex',
      isAbsent: false,
      isDeleted: false,
    },
  ],
  scenes: [
    {
      id: '22222222-2222-4222-8222-222222222222',
      name: 'Opening',
      hostId: '11111111-1111-4111-8111-111111111111',
      playerIds: [],
      isAllPlay: false,
      playerTarget: 4,
    },
  ],
};

describe('show-json', () => {
  it('round-trips a show export', () => {
    const json = serializeShowExport(sampleShow);
    const parsed = parseShowJson(json);

    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.show.showName).toBe('Game Night');
    expect(parsed.show.persons[0]?.name).toBe('Alex');
    expect(parsed.show.scenes[0]?.name).toBe('Opening');
    expect(parsed.show.scenes[0]?.playerTarget).toBe(4);
  });

  it('rejects invalid JSON', () => {
    expect(parseShowJson('{ not json')).toEqual({
      ok: false,
      error: 'invalid',
    });
  });

  it('rejects unsupported versions', () => {
    const json = serializeShowExport(sampleShow).replace(
      `"version": ${SHOW_JSON_VERSION}`,
      '"version": 99',
    );

    expect(parseShowJson(json)).toEqual({
      ok: false,
      error: 'unsupported_version',
    });
  });
});
