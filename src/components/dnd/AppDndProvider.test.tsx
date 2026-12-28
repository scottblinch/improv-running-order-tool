// @vitest-environment jsdom
import '@/i18n';

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppDndProvider } from '@/components/dnd/AppDndProvider';
import { HostCastControl } from '@/components/running-order/HostCastControl';
import { PlayersCastControl } from '@/components/running-order/PlayersCastControl';
import { TooltipProvider } from '@/components/ui/tooltip';
import { createEmptyShow } from '@/lib/show-workspace';
import { useAppStore } from '@/store/useAppStore';

const alex = crypto.randomUUID();
const one = crypto.randomUUID();
const two = crypto.randomUUID();

/** Drop zones stacked 100px apart: One host, One players, Two host, Two players. */
const ZONE_Y = { oneHost: 50, onePlayers: 150, twoHost: 250, twoPlayers: 350 };

function Lineup() {
  const scenes = useAppStore((state) => state.scenes);
  return scenes.map((scene) => (
    <div key={scene.id}>
      <HostCastControl scene={scene} />
      <PlayersCastControl scene={scene} />
    </div>
  ));
}

const settle = (ms = 20) =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });

async function drag(target: Element, fromY: number, toY: number) {
  const pointer = { isPrimary: true, button: 0, pointerId: 1, clientX: 50 };
  fireEvent.pointerDown(target, { ...pointer, clientY: fromY });
  fireEvent.pointerMove(document, { ...pointer, clientY: fromY + 20 });
  await settle();
  fireEvent.pointerMove(document, { ...pointer, clientY: toY });
  await settle();
  fireEvent.pointerUp(document, { ...pointer, clientY: toY });
  // dnd-kit swallows clicks for 50ms after a drag; don't leak that between tests.
  await settle(60);
}

const chip = () =>
  document.querySelector(`[data-drop-zone] [data-person-id="${alex}"]`)!;

describe('dragging cast between scenes', () => {
  beforeEach(() => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (media) =>
        ({
          matches: true,
          media,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
        }) as unknown as MediaQueryList,
    );
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: Element) {
        const zone = this.closest('[data-drop-zone]');
        const zones = [...document.querySelectorAll('[data-drop-zone]')];
        return zone
          ? new DOMRect(0, zones.indexOf(zone) * 100, 200, 90)
          : new DOMRect(0, 0, 0, 0);
      },
    );

    const show = {
      ...createEmptyShow(),
      persons: [{ id: alex, name: 'Alex', isAbsent: false, isDeleted: false }],
      scenes: [
        {
          id: one,
          name: 'One',
          hostId: null,
          playerIds: [alex],
          isAllPlay: false,
          playerTarget: null,
        },
        {
          id: two,
          name: 'Two',
          hostId: null,
          playerIds: [],
          isAllPlay: false,
          playerTarget: null,
        },
      ],
    };
    useAppStore.setState({ ...show, activeShowId: show.id, shows: [show] });
    render(
      <TooltipProvider>
        <AppDndProvider>
          <Lineup />
        </AppDndProvider>
      </TooltipProvider>,
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('moves a player to another scene', async () => {
    await drag(chip(), ZONE_Y.onePlayers, ZONE_Y.twoPlayers);

    const { scenes } = useAppStore.getState();
    expect(scenes.map(({ playerIds }) => playerIds)).toEqual([[], [alex]]);
  });

  it("moves a player into another scene's host slot", async () => {
    await drag(chip(), ZONE_Y.onePlayers, ZONE_Y.twoHost);

    const { scenes } = useAppStore.getState();
    expect(scenes[0].playerIds).toEqual([]);
    expect(scenes[1].hostId).toBe(alex);
  });

  it('leaves the cast alone when dropped outside a scene', async () => {
    await drag(chip(), ZONE_Y.onePlayers, 900);

    expect(useAppStore.getState().scenes[0].playerIds).toEqual([alex]);
  });

  it('still removes a player from the remove button', () => {
    const button = screen
      .getAllByRole('button', { name: 'Remove Alex' })
      .find((element) => chip().contains(element))!;
    fireEvent.pointerDown(button, { isPrimary: true, button: 0 });
    fireEvent.pointerUp(button, { isPrimary: true, button: 0 });
    fireEvent.click(button);

    expect(useAppStore.getState().scenes[0].playerIds).toEqual([]);
  });
});
