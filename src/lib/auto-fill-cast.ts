import type { CastSlotRole } from '@/lib/cast-role-styles';
import { INPUT_LIMITS } from '@/lib/input-security';
import {
  countPersonSceneRoles,
  countPresentPlayers,
  personPlaysInScene,
  selectCastablePersons,
} from '@/store/selectors';
import type { Person, PersonId, Scene, SceneId } from '@/types/app';

export type CastAssignment = {
  sceneId: SceneId;
  castRole: CastSlotRole;
  personId: PersonId;
};

type Random = () => number;

/** Players still wanted. Zero for all play and unlimited scenes. */
function countOpenPlayerSpots(persons: Person[], scene: Scene): number {
  if (scene.isAllPlay || scene.playerTarget === null) return 0;

  return Math.max(
    0,
    Math.min(
      scene.playerTarget - countPresentPlayers(persons, scene),
      INPUT_LIMITS.maxPlayersPerScene - scene.playerIds.length,
    ),
  );
}

/** Lower is better at each position; earlier positions outrank later ones. */
function rankHost(
  persons: Person[],
  scenes: Scene[],
  sceneIndex: number,
  personId: PersonId,
): number[] {
  const { hostCount, playerCount } = countPersonSceneRoles(
    scenes,
    personId,
    persons,
  );
  const hostsNeighbor =
    scenes[sceneIndex - 1]?.hostId === personId ||
    scenes[sceneIndex + 1]?.hostId === personId;

  return [
    Number(personPlaysInScene(persons, scenes[sceneIndex], personId)),
    hostCount,
    Number(hostsNeighbor),
    playerCount,
  ];
}

function compareRanks(a: number[], b: number[]): number {
  for (const [index, value] of a.entries()) {
    if (value !== b[index]) return value - b[index];
  }
  return 0;
}

function isInScene(scene: Scene | undefined, personId: PersonId): boolean {
  return (
    scene !== undefined &&
    (scene.hostId === personId || scene.playerIds.includes(personId))
  );
}

function rankPlayer(
  persons: Person[],
  scenes: Scene[],
  sceneIndex: number,
  personId: PersonId,
): number[] {
  const scene = scenes[sceneIndex];
  const { hostCount, playerCount } = countPersonSceneRoles(
    scenes,
    personId,
    persons,
  );
  const neighborCount = [scenes[sceneIndex - 1], scenes[sceneIndex + 1]].filter(
    (neighbor) => isInScene(neighbor, personId),
  ).length;

  let sharedCount = 0;
  for (const other of scenes) {
    if (other.id === scene.id || !other.playerIds.includes(personId)) continue;
    sharedCount += scene.playerIds.filter((id) =>
      other.playerIds.includes(id),
    ).length;
  }

  return [
    Number(scene.hostId === personId),
    hostCount + playerCount,
    // Weighed together: always resting people first would lock a small roster
    // into the same alternating groups.
    neighborCount + sharedCount,
  ];
}

function pickLowest(
  candidates: Person[],
  rank: (personId: PersonId) => number[],
  random: Random,
): PersonId {
  const ranked = candidates
    .map(({ id }) => ({ id, rank: rank(id) }))
    .toSorted((a, b) => compareRanks(a.rank, b.rank));
  const tied = ranked.filter(
    (entry) => compareRanks(entry.rank, ranked[0].rank) === 0,
  );

  return tied[Math.floor(random() * tied.length)].id;
}

export function canAutoFillCast(persons: Person[], scenes: Scene[]): boolean {
  const candidates = selectCastablePersons(persons);

  return (
    candidates.length > 0 &&
    scenes.some(
      (scene) =>
        !scene.hostId ||
        (countOpenPlayerSpots(persons, scene) > 0 &&
          candidates.some(({ id }) => !scene.playerIds.includes(id))),
    )
  );
}

/**
 * Picks hosts for scenes without one, then players for scenes short of their
 * number, each in lineup order. Existing cast is never changed, including
 * absent or removed people.
 */
export function pickCast(
  persons: Person[],
  scenes: Scene[],
  random: Random = Math.random,
): CastAssignment[] {
  const candidates = selectCastablePersons(persons);
  if (candidates.length === 0) return [];

  const filled = [...scenes];
  const assignments: CastAssignment[] = [];

  for (const [index, scene] of scenes.entries()) {
    if (scene.hostId) continue;

    const personId = pickLowest(
      candidates,
      (id) => rankHost(persons, filled, index, id),
      random,
    );
    filled[index] = { ...scene, hostId: personId };
    assignments.push({ sceneId: scene.id, castRole: 'host', personId });
  }

  for (const [index, scene] of scenes.entries()) {
    const openSpots = countOpenPlayerSpots(persons, scene);

    for (let spot = 0; spot < openSpots; spot++) {
      const { playerIds } = filled[index];
      const available = candidates.filter(({ id }) => !playerIds.includes(id));
      if (available.length === 0) break;

      const personId = pickLowest(
        available,
        (id) => rankPlayer(persons, filled, index, id),
        random,
      );
      filled[index] = {
        ...filled[index],
        playerIds: [...playerIds, personId],
      };
      assignments.push({ sceneId: scene.id, castRole: 'player', personId });
    }
  }

  return assignments;
}
