import '@/i18n';

import { beforeEach, describe, expect, it } from 'vitest';

import { INPUT_LIMITS } from '@/lib/input-security';
import {
  createEmptyShow,
  createEmptyWorkspaceSlice,
  EMPTY_ACTIVE_SHOW_ID,
} from '@/lib/show-workspace';
import { useAppStore } from '@/store/useAppStore';

function seedShow(showName = 'Friday Show') {
  const show = createEmptyShow();
  show.showName = showName;
  return show;
}

function resetStore(shows = [seedShow()]) {
  const active = shows[0];
  useAppStore.setState({
    activeShowId: active.id,
    shows,
    persons: active.persons,
    scenes: active.scenes,
    showName: active.showName,
    showDate: active.showDate,
    showVenue: active.showVenue,
    showTime: active.showTime,
  });
}

describe('useAppStore workspace actions', () => {
  beforeEach(() => {
    useAppStore.setState(createEmptyWorkspaceSlice());
  });

  it('createShow from an empty workspace adds the first show', () => {
    useAppStore.getState().createShow();

    const state = useAppStore.getState();
    expect(state.shows).toHaveLength(1);
    expect(state.activeShowId).toBe(state.shows[0]?.id);
    expect(state.persons).toEqual([]);
  });

  it('duplicateShow copies the show and switches to the copy', () => {
    resetStore([seedShow('Friday Show')]);
    const sourceId = useAppStore.getState().activeShowId;

    useAppStore.getState().duplicateShow(sourceId);

    const state = useAppStore.getState();
    expect(state.shows).toHaveLength(2);
    expect(state.activeShowId).not.toBe(sourceId);
    expect(state.showName).toContain('(copy)');
    expect(state.shows.find((show) => show.id === sourceId)?.showName).toBe(
      'Friday Show',
    );
  });

  it('deleteShow on the last show returns to an empty workspace', () => {
    resetStore();
    const showId = useAppStore.getState().activeShowId;

    useAppStore.getState().deleteShow(showId);

    const state = useAppStore.getState();
    expect(state.shows).toEqual([]);
    expect(state.activeShowId).toBe(EMPTY_ACTIVE_SHOW_ID);
    expect(state.persons).toEqual([]);
    expect(state.scenes).toEqual([]);
  });

  it('duplicateScene inserts a copy after the source scene', () => {
    resetStore();
    useAppStore.getState().addScene('Opening');
    const sceneId = useAppStore.getState().scenes[0].id;

    useAppStore.getState().duplicateScene(sceneId);

    const state = useAppStore.getState();
    expect(state.scenes).toHaveLength(2);
    expect(state.scenes[0]?.name).toBe('Opening');
    expect(state.scenes[1]?.name).toContain('(copy)');
    expect(state.scenes[1]?.id).not.toBe(sceneId);
  });

  it('importShowJson adds a show with remapped ids', () => {
    resetStore([seedShow('Existing')]);
    const sourceId = useAppStore.getState().activeShowId;

    const outcome = useAppStore.getState().importShowJson({
      showName: 'Imported Show',
      showDate: '2026-06-01',
      showVenue: '',
      showTime: '',
      persons: [
        {
          id: '33333333-3333-4333-8333-333333333333',
          name: 'Jamie',
          isAbsent: false,
          isDeleted: false,
        },
      ],
      scenes: [],
    });

    expect(outcome).toBe('imported');

    const state = useAppStore.getState();
    expect(state.shows).toHaveLength(2);
    expect(state.activeShowId).not.toBe(sourceId);
    expect(state.showName).toBe('Imported Show');
    expect(state.persons[0]?.id).not.toBe(
      '33333333-3333-4333-8333-333333333333',
    );
  });

  it('importShowJson is refused when the workspace is full', () => {
    resetStore(Array.from({ length: INPUT_LIMITS.maxShows }, () => seedShow()));
    const before = useAppStore.getState();

    const outcome = before.importShowJson(seedShow('One Too Many'));

    expect(outcome).toBe('full');

    const state = useAppStore.getState();
    expect(state.shows.map((show) => show.id)).toEqual(
      before.shows.map((show) => show.id),
    );
    expect(state.activeShowId).toBe(before.activeShowId);
    expect(state.showName).toBe('Friday Show');
  });
});
