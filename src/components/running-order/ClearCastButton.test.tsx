// @vitest-environment jsdom

import '@/i18n';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { afterEach, describe, expect, it } from 'vitest';

import { CastActions } from '@/components/running-order/CastActions';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { createEmptyShow } from '@/lib/show-workspace';
import { useAppStore } from '@/store/useAppStore';

describe('ClearCastButton', () => {
  afterEach(cleanup);

  it('clears cast only, and undo restores it with removed performers', async () => {
    const show = createEmptyShow();
    useAppStore.setState({ ...show, activeShowId: show.id, shows: [show] });
    const store = useAppStore.getState();
    for (const name of ['Alex', 'Blake']) store.addPerson(name);
    for (const name of ['One', 'Two', 'Three']) store.addScene(name);
    const [alex, blake] = useAppStore.getState().persons;
    const [one, two, three] = useAppStore.getState().scenes;
    store.assignHost(one.id, alex.id);
    store.addPlayer(one.id, blake.id);
    store.setPlayerTarget(one.id, 2);
    store.assignHost(two.id, blake.id);
    store.setAllPlay(two.id, true);
    store.assignHost(three.id, alex.id);
    store.deletePerson(blake.id, 'keepAssignments');
    const before = useAppStore.getState();

    const { container } = render(
      <ThemeProvider>
        <TooltipProvider>
          <CastActions />
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>,
    );
    const button = screen.getByRole('button', { name: 'Clear all' });
    fireEvent.click(button);

    expect(useAppStore.getState().scenes).toEqual(
      before.scenes.map((scene) => ({ ...scene, hostId: null, playerIds: [] })),
    );
    expect(useAppStore.getState().persons).toEqual([alex]);
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(await axe(container)).toHaveNoViolations();

    await screen.findByText('Cleared all hosts and players');
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));

    expect(useAppStore.getState().scenes).toEqual(before.scenes);
    expect(useAppStore.getState().persons).toEqual(before.persons);
  });

  it('undo keeps hosts assigned since clearing', () => {
    const store = useAppStore.getState();
    const [alex] = store.persons;
    store.addPerson('Casey');
    const casey = useAppStore.getState().persons.at(-1)!;
    const [one, , three] = store.scenes;

    const cleared = store.clearCast();
    store.assignHost(one.id, casey.id);
    store.undoClearCast(cleared);

    const { scenes } = useAppStore.getState();
    expect(scenes[0].hostId).toBe(casey.id);
    expect(scenes.find(({ id }) => id === three.id)?.hostId).toBe(alex.id);
  });
});
