import { deflateSync } from 'fflate';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  decodeShowShareParam,
  encodeShowShareParam,
  MAX_INFLATED_BYTES,
  MAX_SHARE_PARAM_LENGTH,
} from '@/lib/show-share';
import type { PersistedState } from '@/types/app';

const sampleShow: PersistedState = {
  showName: 'Friday Night',
  showDate: '2025-06-01',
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

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

describe('decodeShowShareParam', () => {
  beforeEach(() => {
    vi.stubGlobal('window', {
      location: { origin: 'https://example.com' },
    });
  });

  it('round-trips a valid shared show payload', () => {
    const encoded = encodeShowShareParam(sampleShow);
    expect(encoded).toEqual(
      expect.objectContaining({ url: expect.any(String) }),
    );

    if (!('url' in encoded)) return;

    const param = new URL(encoded.url).searchParams.get('show');
    expect(param).toBeTruthy();

    const decoded = decodeShowShareParam(param!);

    expect(decoded?.showName).toBe('Friday Night');
    expect(decoded?.showVenue).toBe('The Hideout');
    expect(decoded?.showTime).toBe('19:30');
    expect(decoded?.persons[0]?.name).toBe('Alex');
    expect(decoded?.scenes[0]?.name).toBe('Opening');
    expect(decoded?.scenes[0]?.playerTarget).toBe(4);
    expect(decoded?.scenes[0]?.isAllPlay).toBe(false);
  });

  it('reads scenes from links made before player targets, and drops bad ones', () => {
    const param = base64UrlEncode(
      deflateSync(
        new TextEncoder().encode(
          JSON.stringify({
            v: 2,
            n: 'Friday Night',
            d: '2025-06-01',
            p: [['Alex']],
            s: [
              ['Old', 0, []],
              ['Old all play', 0, [], 1],
              ['Too many', 0, [], 0, 999],
              ['All play with target', 0, [], 1, 4],
            ],
          }),
        ),
      ),
    );

    expect(
      decodeShowShareParam(param)?.scenes.map(({ isAllPlay, playerTarget }) => [
        isAllPlay,
        playerTarget,
      ]),
    ).toEqual([
      [false, null],
      [true, null],
      [false, null],
      [true, 4],
    ]);
  });

  it('rejects invalid base64 payloads', () => {
    expect(decodeShowShareParam('not-valid-base64!!!')).toBeNull();
  });

  it('rejects params longer than the share URL limit', () => {
    expect(
      decodeShowShareParam('a'.repeat(MAX_SHARE_PARAM_LENGTH + 1)),
    ).toBeNull();
  });

  it('rejects decompression bombs that exceed the inflated byte limit', () => {
    const bomb = deflateSync(new Uint8Array(MAX_INFLATED_BYTES + 1));
    const param = base64UrlEncode(bomb);

    expect(param.length).toBeLessThan(MAX_SHARE_PARAM_LENGTH);
    expect(decodeShowShareParam(param)).toBeNull();
  });

  it('rejects uncompressed payloads', () => {
    const param = base64UrlEncode(
      new TextEncoder().encode(
        JSON.stringify({
          v: 2,
          n: 'Friday Night',
          d: '2025-06-01',
          vn: '',
          tm: '',
          p: [['Alex']],
          s: [['Opening', 0, []]],
        }),
      ),
    );

    expect(decodeShowShareParam(param)).toBeNull();
  });

  it('rejects v1 share payloads', () => {
    const param = base64UrlEncode(
      deflateSync(
        new TextEncoder().encode(
          JSON.stringify({
            v: 1,
            showName: 'Old Show',
            showDate: '2025-06-01',
            persons: [],
            scenes: [],
          }),
        ),
      ),
    );

    expect(decodeShowShareParam(param)).toBeNull();
  });

  it('sanitizes malicious names from compact share payloads', () => {
    const payload = {
      v: 2,
      n: '  Evil Show\u0000  ',
      d: '2025-06-01',
      p: [['  Alice\u0007  ']],
      s: [['Opening', 0, []]],
    };
    const param = base64UrlEncode(
      deflateSync(new TextEncoder().encode(JSON.stringify(payload))),
    );

    const decoded = decodeShowShareParam(param);

    expect(decoded?.showName).toBe('Evil Show');
    expect(decoded?.persons[0]?.name).toBe('Alice');
  });
});
