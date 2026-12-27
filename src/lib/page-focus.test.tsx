// @vitest-environment jsdom

import '@/i18n';

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { DeleteShowDialog } from '@/components/layout/DeleteShowDialog';
import { EmptyWorkspace } from '@/components/layout/EmptyWorkspace';
import { SceneReorderButtons } from '@/components/running-order/SceneReorderButtons';
import { TooltipProvider } from '@/components/ui/tooltip';
import { LINEUP_HEADING_ID } from '@/lib/a11y-ids';
import { EMPTY_ACTIVE_SHOW_ID, hasSavedShows } from '@/lib/show-workspace';
import { useAppStore } from '@/store/useAppStore';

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

function DeletableItem() {
  const [open, setOpen] = useState(false);
  const [deleted, setDeleted] = useState(false);

  return (
    <main aria-labelledby="section-heading">
      <h2 id="section-heading" tabIndex={-1}>
        Section
      </h2>
      {deleted ? null : <button onClick={() => setOpen(true)}>Open</button>}
      <DeleteShowDialog
        open={open}
        onOpenChange={setOpen}
        label="Item"
        onConfirm={() => setDeleted(true)}
      />
    </main>
  );
}

function openDialog() {
  const opener = screen.getByText('Open');
  opener.focus();
  fireEvent.click(opener);
  expect(screen.getByRole('alertdialog').contains(document.activeElement)).toBe(
    true,
  );
  return opener;
}

afterEach(cleanup);

describe('keyboard focus', () => {
  it('returns to the opening control when a dialog closes', async () => {
    render(<DeletableItem />);
    const opener = openDialog();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it('moves to the section heading when the opening control is gone', async () => {
    render(<DeletableItem />);
    openDialog();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() =>
      expect(document.activeElement?.id).toBe('section-heading'),
    );
  });

  it('moves to the lineup when the first show is created', async () => {
    useAppStore.setState({ shows: [], activeShowId: EMPTY_ACTIVE_SHOW_ID });
    render(<Workspace />);
    const newShow = screen.getByRole('button', { name: 'New show' });
    newShow.focus();
    fireEvent.click(newShow);
    await waitFor(() =>
      expect(document.activeElement?.id).toBe(LINEUP_HEADING_ID),
    );
  });

  it('stays on a reorder button that has reached the end of the list', () => {
    const renderAt = (index: number) => (
      <TooltipProvider>
        <SceneReorderButtons
          sceneId="scene"
          sceneName="Finale"
          index={index}
          sceneCount={2}
        />
      </TooltipProvider>
    );
    const { rerender } = render(renderAt(1));
    const [moveUp] = screen.getAllByRole('button');
    moveUp.focus();
    rerender(renderAt(0));
    expect(moveUp.getAttribute('aria-disabled')).toBe('true');
    expect(moveUp.hasAttribute('disabled')).toBe(false);
    expect(document.activeElement).toBe(moveUp);
  });
});
