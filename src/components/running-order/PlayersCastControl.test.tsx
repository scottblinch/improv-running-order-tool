// @vitest-environment jsdom

import '@/i18n';

import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import { PlayersCastControl } from '@/components/running-order/PlayersCastControl';
import { TooltipProvider } from '@/components/ui/tooltip';
import { createEmptyShow } from '@/lib/show-workspace';
import { useAppStore } from '@/store/useAppStore';

const MESSAGE = 'No performers available to assign.';

function Harness() {
  const scene = useAppStore((state) => state.scenes[0]);
  return (
    <TooltipProvider>
      <PlayersCastControl scene={scene} />
    </TooltipProvider>
  );
}

afterEach(cleanup);

it('shows the no performers message only while players are still needed', () => {
  const show = createEmptyShow();
  useAppStore.setState({ ...show, activeShowId: show.id, shows: [show] });
  const store = useAppStore.getState();
  store.addPerson('Alex');
  store.addScene('Opening');
  const [{ id: sceneId }] = useAppStore.getState().scenes;
  store.addPlayer(sceneId, useAppStore.getState().persons[0].id);
  store.setPlayerTarget(sceneId, 2);

  render(<Harness />);
  // Mobile and desktop layouts are both in the DOM.
  expect(screen.queryAllByText(MESSAGE)).toHaveLength(2);

  act(() => store.setPlayerTarget(sceneId, 1));
  expect(screen.queryAllByText(MESSAGE)).toHaveLength(0);
});
