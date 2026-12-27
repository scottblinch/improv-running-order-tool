// @vitest-environment jsdom

import '@/i18n';

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { EmptyWorkspace } from '@/components/layout/EmptyWorkspace';
import { LINEUP_HEADING_ID } from '@/lib/a11y-ids';
import { serializeShowExport } from '@/lib/show-json';
import {
  createEmptyShow,
  EMPTY_ACTIVE_SHOW_ID,
  hasSavedShows,
} from '@/lib/show-workspace';
import { useAppStore } from '@/store/useAppStore';

const showJson = serializeShowExport({
  ...createEmptyShow(),
  showName: 'Friday Show',
});

function Workspace() {
  const shows = useAppStore((state) => state.shows);

  return hasSavedShows({ shows }) ? (
    <h2 id={LINEUP_HEADING_ID} tabIndex={-1}>
      Lineup
    </h2>
  ) : (
    <EmptyWorkspace />
  );
}

function chooseFile(container: HTMLElement, text: string) {
  const input = container.querySelector('input[type="file"]')!;
  fireEvent.change(input, {
    target: { files: [new File([text], 'show.json')] },
  });
}

async function confirmImport() {
  fireEvent.click(await screen.findByRole('button', { name: 'Import' }));
  await waitFor(() =>
    expect(document.activeElement?.id).toBe(LINEUP_HEADING_ID),
  );

  const { shows, showName } = useAppStore.getState();
  expect(shows).toHaveLength(1);
  expect(showName).toBe('Friday Show');
}

beforeEach(() => {
  useAppStore.setState({ shows: [], activeShowId: EMPTY_ACTIVE_SHOW_ID });
});

afterEach(cleanup);

describe('importing with no saved shows', () => {
  it('imports pasted JSON and moves focus to the lineup', async () => {
    render(<Workspace />);
    const paste = screen.getByRole('button', { name: 'Paste JSON…' });
    paste.focus();
    fireEvent.click(paste);
    fireEvent.change(screen.getByLabelText('Show JSON'), {
      target: { value: showJson },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await confirmImport();
  });

  it('imports a file and moves focus to the lineup', async () => {
    const { container } = render(<Workspace />);
    screen.getByRole('button', { name: 'Import from file…' }).focus();
    chooseFile(container, showJson);
    await confirmImport();
  });

  it('opens the file picker from the import button', () => {
    const { container } = render(<Workspace />);
    let opened = false;
    container
      .querySelector('input[type="file"]')!
      .addEventListener('click', () => {
        opened = true;
      });
    fireEvent.click(screen.getByRole('button', { name: 'Import from file…' }));
    expect(opened).toBe(true);
  });
});
