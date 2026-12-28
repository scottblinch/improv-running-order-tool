// @vitest-environment jsdom

import '@/i18n';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { AutoFillButton } from '@/components/running-order/AutoFillButton';
import { Toaster } from '@/components/ui/sonner';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { TooltipProvider } from '@/components/ui/tooltip';
import { createEmptyShow } from '@/lib/show-workspace';
import { useAppStore } from '@/store/useAppStore';

const hosts = () => useAppStore.getState().scenes.map(({ hostId }) => hostId);

describe('AutoFillButton', () => {
  beforeEach(() => {
    const show = createEmptyShow();
    useAppStore.setState({ ...show, activeShowId: show.id, shows: [show] });
    const { addPerson, addScene } = useAppStore.getState();
    addPerson('Alex');
    addPerson('Blake');
    addScene('One');
    addScene('Two');
    addScene('Three');
  });

  afterEach(cleanup);

  it('fills cast, then undo clears only those left unchanged', async () => {
    const { container } = render(
      <ThemeProvider>
        <TooltipProvider>
          <AutoFillButton />
        </TooltipProvider>
        <Toaster />
      </ThemeProvider>,
    );
    const button = screen.getByRole('button', { name: 'Auto-fill' });
    const [alex, blake] = useAppStore.getState().persons;
    const [one, two, three] = useAppStore.getState().scenes;
    useAppStore.getState().setPlayerTarget(three.id, 2);
    useAppStore.getState().addPlayer(three.id, blake.id);
    useAppStore.getState().assignHost(one.id, alex.id);

    fireEvent.click(button);
    expect(hosts()).toEqual([alex.id, blake.id, expect.any(String)]);
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(await axe(container)).toHaveNoViolations();

    useAppStore.getState().assignHost(two.id, alex.id);
    await screen.findByText('Filled 2 hosts and 1 player');
    screen.getByText(/2 Unlimited scenes have no players/);
    expect(useAppStore.getState().scenes[2].playerIds).toEqual([
      blake.id,
      alex.id,
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));

    expect(useAppStore.getState().scenes[2].playerIds).toEqual([blake.id]);

    expect(hosts()).toEqual([alex.id, alex.id, null]);
    expect(useAppStore.getState().shows[0].scenes).toEqual(
      useAppStore.getState().scenes,
    );
  });
});
