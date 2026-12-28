// @vitest-environment jsdom

import '@/i18n';

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { AppShell } from '@/components/layout/AppShell';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { LINEUP_HEADING_ID } from '@/lib/a11y-ids';
import { INPUT_LIMITS } from '@/lib/input-security';
import { createEmptyShow } from '@/lib/show-workspace';
import { dismissUndoToast, runPendingUndo } from '@/lib/undo-toast';
import { useAppStore } from '@/store/useAppStore';

const state = () => useAppStore.getState();

function openMenu(name: string) {
  const trigger = screen.getByRole('button', { name });
  act(() => trigger.focus());
  fireEvent.keyDown(trigger, { key: 'Enter' });
}

function choose(role: 'menuitem' | 'option', name: string) {
  fireEvent.keyDown(screen.getByRole(role, { name }), { key: 'Enter' });
}

function chooseMenuItem(menu: string, item: string) {
  openMenu(menu);
  fireEvent.click(screen.getByRole('menuitem', { name: item }));
}

const pressUndo = (target: Element = document.body) =>
  fireEvent.keyDown(target, { key: 'z', metaKey: true });

describe('undo', () => {
  beforeAll(() => {
    // jsdom has no layout, so Radix needs these stubbed.
    Element.prototype.scrollIntoView = () => undefined;
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  beforeEach(() => {
    const show = createEmptyShow();
    useAppStore.setState({ ...show, activeShowId: show.id, shows: [show] });
    for (const name of ['Alex', 'Blake']) state().addPerson(name);
    for (const name of ['One', 'Two', 'Three']) state().addScene(name);
    const [alex, blake] = state().persons;
    const [, two] = state().scenes;
    state().assignHost(two.id, alex.id);
    state().addPlayer(two.id, blake.id);
    state().setPlayerTarget(two.id, 3);

    render(
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <AppShell />
        </TooltipProvider>
      </ThemeProvider>,
    );
  });

  afterEach(() => {
    act(dismissUndoToast);
    cleanup();
  });

  it('restores a deleted scene in place, with a removed performer', async () => {
    act(() => state().deletePerson(state().persons[1].id, 'keepAssignments'));
    const before = state();

    chooseMenuItem('Actions for Two', 'Delete');
    expect(state().scenes.map(({ name }) => name)).toEqual(['One', 'Three']);
    expect(state().persons).toHaveLength(1);
    await waitFor(() =>
      expect(document.activeElement?.id).toBe(LINEUP_HEADING_ID),
    );

    await screen.findByText('Removed Two from lineup');
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(state().scenes).toEqual(before.scenes);
    expect(state().persons).toEqual(before.persons);
  });

  it('can still undo after deleting the only scene', () => {
    act(() => {
      state().removeScene(state().scenes[2].id);
      state().removeScene(state().scenes[0].id);
    });

    chooseMenuItem('Actions for Two', 'Delete');
    expect(state().scenes).toEqual([]);

    pressUndo();
    expect(state().scenes.map(({ name }) => name)).toEqual(['Two']);
  });

  it('says so when a full lineup has no room for the scene', async () => {
    chooseMenuItem('Actions for Two', 'Delete');
    act(() => {
      while (state().scenes.length < INPUT_LIMITS.maxScenes) {
        state().addScene('Extra');
      }
    });

    pressUndo();
    expect(state().scenes).toHaveLength(INPUT_LIMITS.maxScenes);
    await screen.findByText('Could not restore Two. The lineup is full.');
  });

  it('undoes all play and mark absent, keeping later edits', () => {
    const blake = state().persons[1];
    fireEvent.keyDown(
      screen.getByRole('combobox', { name: 'Number of players in Two' }),
      { key: 'Enter' },
    );
    choose('option', 'All play');
    expect(state().scenes[1]).toMatchObject({ isAllPlay: true, playerIds: [] });
    act(() => state().renameScene(state().scenes[1].id, 'Renamed'));

    pressUndo();
    expect(state().scenes[1]).toMatchObject({
      name: 'Renamed',
      isAllPlay: false,
      playerIds: [blake.id],
      playerTarget: 3,
    });

    chooseMenuItem('Actions for Blake', 'Mark absent');
    expect(state().persons[1].isAbsent).toBe(true);
    pressUndo();
    expect(state().persons[1].isAbsent).toBe(false);

    // Already used, so a second press does nothing.
    pressUndo();
    expect(state().persons[1].isAbsent).toBe(false);
  });

  it('leaves text fields alone, and forgets the undo on switching shows', () => {
    chooseMenuItem('Actions for Blake', 'Mark absent');
    pressUndo(screen.getByRole('textbox', { name: 'Scene name' }));
    expect(state().persons[1].isAbsent).toBe(true);

    act(() => state().createShow());
    expect(runPendingUndo()).toBe(false);
  });
});
