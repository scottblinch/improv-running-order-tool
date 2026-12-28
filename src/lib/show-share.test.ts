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

async function deflate(
  data: string | Uint8Array<ArrayBuffer>,
): Promise<Uint8Array> {
  const stream = new Blob([data])
    .stream()
    .pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Made by the fflate encoder that links were first shared with. */
const FFLATE_PARAM =
  'q1YqU7Iy0lHKU7JScivKTEmsVPDLTM8oUdJRSgEKGRkYmeoamOkaGAIFykCKQjJSFTwyU1LzS0FqSnKBQoaWVsYGQE6BklV0tJJjTmqFUqxOtFJU_uHVSjqGsbE6SsVgGf-C1LzMvHQlHQOdaMNYIGkSG1sLAA';

describe('decodeShowShareParam', () => {
  beforeEach(() => {
    vi.stubGlobal('window', {
      location: { origin: 'https://example.com' },
    });
  });

  it('round-trips a valid shared show payload', async () => {
    const encoded = await encodeShowShareParam(sampleShow);
    expect(encoded).toEqual(
      expect.objectContaining({ url: expect.any(String) }),
    );

    if (!('url' in encoded)) return;

    const param = new URL(encoded.url).searchParams.get('show');
    expect(param).toBeTruthy();

    const decoded = await decodeShowShareParam(param!);

    expect(decoded?.showName).toBe('Friday Night');
    expect(decoded?.showVenue).toBe('The Hideout');
    expect(decoded?.showTime).toBe('19:30');
    expect(decoded?.persons[0]?.name).toBe('Alex');
    expect(decoded?.scenes[0]?.name).toBe('Opening');
    expect(decoded?.scenes[0]?.playerTarget).toBe(4);
    expect(decoded?.scenes[0]?.isAllPlay).toBe(false);
  });

  it('reads scenes from links made before player targets, and drops bad ones', async () => {
    const param = base64UrlEncode(
      await deflate(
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
    );

    expect(
      (await decodeShowShareParam(param))?.scenes.map(
        ({ isAllPlay, playerTarget }) => [isAllPlay, playerTarget],
      ),
    ).toEqual([
      [false, null],
      [true, null],
      [false, null],
      [true, 4],
    ]);
  });

  it('still reads links made with fflate', async () => {
    const decoded = await decodeShowShareParam(FFLATE_PARAM);

    expect(decoded?.showName).toBe('Friday Night');
    expect(decoded?.persons.map(({ name }) => name)).toEqual(['Alex', 'Zoë']);
    expect(decoded?.persons[1]?.isAbsent).toBe(true);
    expect(decoded?.scenes[0]?.hostId).toBe(decoded?.persons[0]?.id);
    expect(decoded?.scenes[0]?.playerTarget).toBe(4);
  });

  it('rejects invalid base64 payloads', async () => {
    expect(await decodeShowShareParam('not-valid-base64!!!')).toBeNull();
  });

  it('rejects params longer than the share URL limit', async () => {
    expect(
      await decodeShowShareParam('a'.repeat(MAX_SHARE_PARAM_LENGTH + 1)),
    ).toBeNull();
  });

  it('rejects decompression bombs that exceed the inflated byte limit', async () => {
    const bomb = await deflate(new Uint8Array(MAX_INFLATED_BYTES + 1));
    const param = base64UrlEncode(bomb);

    expect(param.length).toBeLessThan(MAX_SHARE_PARAM_LENGTH);
    expect(await decodeShowShareParam(param)).toBeNull();
  });

  it('rejects uncompressed payloads', async () => {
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

    expect(await decodeShowShareParam(param)).toBeNull();
  });

  it('rejects v1 share payloads', async () => {
    const param = base64UrlEncode(
      await deflate(
        JSON.stringify({
          v: 1,
          showName: 'Old Show',
          showDate: '2025-06-01',
          persons: [],
          scenes: [],
        }),
      ),
    );

    expect(await decodeShowShareParam(param)).toBeNull();
  });

  it('sanitizes malicious names from compact share payloads', async () => {
    const payload = {
      v: 2,
      n: '  Evil Show\u0000  ',
      d: '2025-06-01',
      p: [['  Alice\u0007  ']],
      s: [['Opening', 0, []]],
    };
    const param = base64UrlEncode(await deflate(JSON.stringify(payload)));

    const decoded = await decodeShowShareParam(param);

    expect(decoded?.showName).toBe('Evil Show');
    expect(decoded?.persons[0]?.name).toBe('Alice');
  });
});
