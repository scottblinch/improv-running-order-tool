import { afterEach, describe, expect, it, vi } from 'vitest';

import { copyPendingText } from '@/lib/share-show-action';

/** Like the browser: takes promised content, and fails if it rejects. */
function stubClipboard() {
  const write = vi.fn(async ([item]: { data: Promise<Blob> }[]) =>
    (await item.data).text(),
  );

  vi.stubGlobal(
    'ClipboardItem',
    class {
      data: Promise<Blob>;
      constructor(items: Record<string, Promise<Blob>>) {
        this.data = items['text/plain'];
      }
    },
  );
  vi.stubGlobal('navigator', { clipboard: { write } });

  return write;
}

describe('copyPendingText', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('starts writing before the text is ready, as Safari requires', async () => {
    const write = stubClipboard();
    let resolve = (_text: string) => {};
    const promise = new Promise<string>((done) => {
      resolve = done;
    });

    const outcome = copyPendingText(promise);
    expect(write).toHaveBeenCalledOnce();

    resolve('https://example.com/?show=abc');
    expect(await outcome).toBe('copied');
    expect(await write.mock.results[0].value).toBe(
      'https://example.com/?show=abc',
    );
  });

  it('fails when the text never arrives', async () => {
    stubClipboard();

    expect(await copyPendingText(Promise.reject(new Error('too_large')))).toBe(
      'failed',
    );
  });

  it('fails without a clipboard', async () => {
    vi.stubGlobal('navigator', {});

    expect(await copyPendingText(Promise.resolve('text'))).toBe('failed');
  });
});
