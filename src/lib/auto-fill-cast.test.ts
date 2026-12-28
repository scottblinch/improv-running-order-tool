import '@/i18n';

import { describe, expect, it } from 'vitest';

import { canAutoFillCast, pickCast } from '@/lib/auto-fill-cast';
import type { Person, Scene } from '@/types/app';

function person(id: string, overrides: Partial<Person> = {}): Person {
  return { id, name: id, isAbsent: false, isDeleted: false, ...overrides };
}

function scene(id: string, overrides: Partial<Scene> = {}): Scene {
  return {
    id,
    name: id,
    hostId: null,
    playerIds: [],
    isAllPlay: false,
    playerTarget: null,
    ...overrides,
  };
}

const first = () => 0;

describe('pickCast hosts', () => {
  it('only fills scenes without a host, keeping absent hosts', () => {
    const persons = [person('a'), person('b', { isAbsent: true })];
    const scenes = [scene('1', { hostId: 'b' }), scene('2')];

    expect(pickCast(persons, scenes, first)).toEqual([
      { sceneId: '2', castRole: 'host', personId: 'a' },
    ]);
  });

  it('returns nothing when nobody is available', () => {
    const persons = [
      person('a', { isAbsent: true }),
      person('b', { isDeleted: true }),
    ];

    expect(pickCast(persons, [scene('1')], first)).toEqual([]);
  });

  it('balances hosting and avoids consecutive scenes', () => {
    const persons = [person('a'), person('b'), person('c')];
    const scenes = Array.from({ length: 9 }, (_, i) => scene(String(i)));

    for (const random of [first, () => 0.999, Math.random]) {
      const hosts = pickCast(persons, scenes, random).map(
        ({ personId }) => personId,
      );

      for (const { id } of persons) {
        expect(hosts.filter((host) => host === id)).toHaveLength(3);
      }
      expect(hosts.some((host, i) => host === hosts[i + 1])).toBe(false);
    }
  });

  it('counts hosts already assigned later in the lineup', () => {
    const persons = [person('a'), person('b')];
    const scenes = [scene('1'), scene('2'), scene('3', { hostId: 'a' })];

    expect(pickCast(persons, scenes, first)[0].personId).toBe('b');
  });

  it('avoids hosting a scene the person plays in when possible', () => {
    const persons = [person('a'), person('b')];
    const scenes = [
      scene('1', { hostId: 'b' }),
      scene('2', { playerIds: ['a'] }),
    ];

    expect(pickCast(persons, scenes, first)[0].personId).toBe('b');
    expect(pickCast([person('a')], [scenes[1]], first)[0].personId).toBe('a');
  });

  it('breaks ties toward whoever plays less', () => {
    const persons = [person('a'), person('b')];
    const scenes = [scene('1'), scene('2', { playerIds: ['a'] })];

    expect(pickCast(persons, scenes, first)[0].personId).toBe('b');
  });
});

describe('pickCast players', () => {
  const roster = (count: number) =>
    Array.from({ length: count }, (_, i) =>
      person(String.fromCharCode(97 + i)),
    );
  const playersOf = (persons: Person[], scenes: Scene[], random = first) =>
    pickCast(persons, scenes, random)
      .filter(({ castRole }) => castRole === 'player')
      .map(({ personId }) => personId);

  it('tops up to the number, not counting absent players', () => {
    const persons = [...roster(4), person('z', { isAbsent: true })];
    const scenes = [
      scene('1', { hostId: 'a', playerIds: ['b', 'z'], playerTarget: 3 }),
    ];

    expect(playersOf(persons, scenes).toSorted()).toEqual(['c', 'd']);
  });

  it('leaves unlimited, all play and full scenes alone', () => {
    const persons = roster(4);
    const scenes = [
      scene('1', { hostId: 'a' }),
      scene('2', { hostId: 'a', isAllPlay: true, playerTarget: 3 }),
      scene('3', { hostId: 'a', playerIds: ['b', 'c'], playerTarget: 1 }),
    ];

    expect(pickCast(persons, scenes, first)).toEqual([]);
    expect(canAutoFillCast(persons, scenes)).toBe(false);
  });

  it('uses the host as a player only when nobody else is left', () => {
    const scenes = [scene('1', { hostId: 'a', playerTarget: 2 })];

    expect(playersOf(roster(3), scenes).toSorted()).toEqual(['b', 'c']);
    expect(playersOf(roster(2), scenes)).toEqual(['b', 'a']);
  });

  it('stops when the roster runs out', () => {
    const scenes = [scene('1', { hostId: 'a', playerTarget: 5 })];
    expect(playersOf(roster(3), scenes)).toHaveLength(3);

    const full = [{ ...scenes[0], playerIds: ['a', 'b', 'c'] }];
    expect(canAutoFillCast(roster(3), full)).toBe(false);
  });

  it('never exceeds the player limit, even with absent players', () => {
    const absent = Array.from({ length: 15 }, (_, i) =>
      person(`absent-${i}`, { isAbsent: true }),
    );
    const scenes = [
      scene('1', {
        hostId: 'a',
        playerIds: absent.map(({ id }) => id),
        playerTarget: 4,
      }),
    ];

    expect(playersOf([...roster(6), ...absent], scenes)).toHaveLength(1);
  });

  it('balances appearances and mixes up the groups', () => {
    const persons = roster(9);
    const scenes = Array.from({ length: 9 }, (_, i) =>
      scene(String(i), { playerTarget: 4 }),
    );

    for (const random of [first, () => 0.999, Math.random]) {
      const assignments = pickCast(persons, scenes, random);
      const counts = persons.map(
        ({ id }) => assignments.filter((a) => a.personId === id).length,
      );
      const groups = scenes.map(({ id }) =>
        assignments
          .filter((a) => a.sceneId === id && a.castRole === 'player')
          .map((a) => a.personId)
          .toSorted()
          .join(),
      );

      expect(assignments).toHaveLength(45);
      expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(2);
      expect(new Set(groups).size).toBeGreaterThan(4);
    }
  });
});
