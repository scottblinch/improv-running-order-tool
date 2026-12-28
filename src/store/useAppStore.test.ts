import '@/i18n';

import { beforeEach, describe, expect, it } from 'vitest';

import { INPUT_LIMITS } from '@/lib/input-security';
import {
  createEmptyShow,
  createEmptyWorkspaceSlice,
  EMPTY_ACTIVE_SHOW_ID,
} from '@/lib/show-workspace';
import { useAppStore } from '@/store/useAppStore';
import type { Scene } from '@/types/app';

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

  it('reopening a share link after a reload opens the saved show', async () => {
    const show = seedShow('Shared Show');
    const shareKey = '0123456789abcdef';
    const { importSharedShow } = useAppStore.getState();
    expect(importSharedShow(show, shareKey)).toBe('imported');

    await useAppStore.persist.rehydrate();

    expect(importSharedShow(show, shareKey)).toBe('existing');
    expect(useAppStore.getState().shows).toHaveLength(1);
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

describe('moveCastMember', () => {
  const person = (id: string, isDeleted = false) => ({
    id,
    name: id,
    isAbsent: false,
    isDeleted,
  });
  const alex = crypto.randomUUID();
  const sam = crypto.randomUUID();
  const one = crypto.randomUUID();
  const two = crypto.randomUUID();

  function seed({
    first = {},
    second = {},
    samDeleted = false,
  }: {
    first?: Partial<Scene>;
    second?: Partial<Scene>;
    samDeleted?: boolean;
  }) {
    const base = {
      hostId: null,
      playerIds: [],
      isAllPlay: false,
      playerTarget: null,
    };
    resetStore([
      {
        ...seedShow(),
        persons: [person(alex), person(sam, samDeleted)],
        scenes: [
          { ...base, id: one, name: 'One', ...first },
          { ...base, id: two, name: 'Two', ...second },
        ],
      },
    ]);
  }

  const move = (
    fromRole: 'host' | 'player',
    toScene: string,
    toRole: 'host' | 'player',
  ) =>
    useAppStore
      .getState()
      .moveCastMember(
        alex,
        { sceneId: one, castRole: fromRole },
        { sceneId: toScene, castRole: toRole },
      );

  it('moves a player to another scene', () => {
    seed({ first: { playerIds: [alex, sam] }, second: { playerIds: [sam] } });

    expect(move('player', two, 'player')).toBe(true);

    const { scenes } = useAppStore.getState();
    expect(scenes[0].playerIds).toEqual([sam]);
    expect(scenes[1].playerIds).toEqual([sam, alex]);
  });

  it('changes role within a scene', () => {
    seed({ first: { playerIds: [alex] } });

    expect(move('player', one, 'host')).toBe(true);

    expect(useAppStore.getState().scenes[0]).toMatchObject({
      hostId: alex,
      playerIds: [],
    });
  });

  it('replaces the target host and purges them if soft-deleted', () => {
    seed({
      first: { hostId: alex },
      second: { hostId: sam },
      samDeleted: true,
    });

    expect(move('host', two, 'host')).toBe(true);

    const { scenes, persons } = useAppStore.getState();
    expect(scenes.map(({ hostId }) => hostId)).toEqual([null, alex]);
    expect(persons.map(({ id }) => id)).toEqual([alex]);
  });

  it('switches an all-play target to named players', () => {
    seed({ first: { playerIds: [alex] }, second: { isAllPlay: true } });

    expect(move('player', two, 'player')).toBe(true);

    expect(useAppStore.getState().scenes[1]).toMatchObject({
      isAllPlay: false,
      playerIds: [alex],
    });
  });

  it.each([
    ['already has the player', [alex]],
    [
      'is full',
      Array.from({ length: INPUT_LIMITS.maxPlayersPerScene }, () =>
        crypto.randomUUID(),
      ),
    ],
  ])('changes nothing when the target %s', (_, playerIds) => {
    seed({ first: { playerIds: [alex] }, second: { playerIds } });
    const before = useAppStore.getState().scenes;

    expect(move('player', two, 'player')).toBe(false);

    expect(useAppStore.getState().scenes).toBe(before);
  });
});
