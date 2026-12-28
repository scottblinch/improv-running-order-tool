// @vitest-environment jsdom

import '@/i18n';

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { axe } from 'vitest-axe';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { PlayerTargetSelect } from '@/components/running-order/PlayerTargetSelect';
import { TooltipProvider } from '@/components/ui/tooltip';
import { createEmptyShow } from '@/lib/show-workspace';
import { useAppStore } from '@/store/useAppStore';

const onSelectAllPlay = vi.fn<() => void>();

function pick(name: string) {
  fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' });
  fireEvent.keyDown(screen.getByRole('option', { name }), { key: 'Enter' });
}

function Harness() {
  const scene = useAppStore((state) => state.scenes[0]);
  return (
    <TooltipProvider>
      <PlayerTargetSelect scene={scene} onSelectAllPlay={onSelectAllPlay} />
    </TooltipProvider>
  );
}

describe('PlayerTargetSelect', () => {
  beforeAll(() => {
    // jsdom has no layout, so Radix Select needs this stubbed.
    Element.prototype.scrollIntoView = () => undefined;
  });

  afterEach(cleanup);

  it('shows progress without absent players, and survives all play', async () => {
    const show = createEmptyShow();
    useAppStore.setState({ ...show, activeShowId: show.id, shows: [show] });
    const store = useAppStore.getState();
    store.addPerson('Alex');
    store.addPerson('Blake');
    store.addScene('Opening');
    const [alex, blake] = useAppStore.getState().persons;
    const [{ id }] = useAppStore.getState().scenes;
    store.addPlayer(id, alex.id);
    store.addPlayer(id, blake.id);
    store.togglePersonAbsence(blake.id);
    store.setPlayerTarget(id, 4);

    const { container } = render(<Harness />);
    const field = screen.getByRole('combobox', {
      name: 'Number of players in Opening',
    });
    expect(field.textContent).toBe('1/41 of 4 players');
    expect(await axe(container)).toHaveNoViolations();

    expect(field.classList).toContain('border-destructive');
    expect(field.classList).not.toContain('border-control');

    act(() => store.setPlayerTarget(id, 1));
    expect(field.classList).not.toContain('border-destructive');

    act(() => store.togglePersonAbsence(blake.id));
    expect(field.textContent).toContain('2/1');
    expect(field.classList).toContain('border-destructive');
    act(() => store.setPlayerTarget(id, 4));

    pick('All play');
    expect(onSelectAllPlay).toHaveBeenCalledOnce();
    expect(useAppStore.getState().scenes[0].isAllPlay).toBe(false);

    act(() => store.setAllPlay(id, true));
    expect(field.textContent).toBe('All play');
    expect(field.classList).not.toContain('border-destructive');
    expect(useAppStore.getState().shows[0].scenes[0].playerTarget).toBe(4);

    pick('3');
    expect(useAppStore.getState().scenes[0]).toMatchObject({
      isAllPlay: false,
      playerTarget: 3,
    });

    for (const invalid of [0, 17, 2.5, Number.NaN]) {
      act(() => store.setPlayerTarget(id, invalid));
      expect(useAppStore.getState().scenes[0].playerTarget).toBeNull();
      expect(field.textContent).toBe('Unlimited');
    }
  });
});
