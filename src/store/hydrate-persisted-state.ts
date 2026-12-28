import {
  sanitizePersistedState,
  sanitizePlayerTarget,
  sanitizeShowName,
  sanitizeShowTime,
  sanitizeShowVenue,
  INPUT_LIMITS,
} from '@/lib/input-security';
import { EMPTY_ACTIVE_SHOW_ID } from '@/lib/show-workspace';
import {
  isIsoDateString,
  isShowTimeString,
  toIsoDateString,
} from '@/lib/show-date';
import type {
  PersistedState,
  Person,
  Scene,
  ShowRecord,
  WorkspacePersistedState,
} from '@/types/app';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function normalizePerson(raw: unknown): Person | null {
  if (
    !isRecord(raw) ||
    typeof raw.id !== 'string' ||
    typeof raw.name !== 'string'
  ) {
    return null;
  }

  return {
    id: raw.id,
    name: raw.name,
    isAbsent: typeof raw.isAbsent === 'boolean' ? raw.isAbsent : false,
    isDeleted: typeof raw.isDeleted === 'boolean' ? raw.isDeleted : false,
  };
}

function normalizeScene(raw: unknown): Scene | null {
  if (
    !isRecord(raw) ||
    typeof raw.id !== 'string' ||
    typeof raw.name !== 'string'
  ) {
    return null;
  }

  const isAllPlay = typeof raw.isAllPlay === 'boolean' ? raw.isAllPlay : false;
  const playerIds = Array.isArray(raw.playerIds)
    ? raw.playerIds.filter((id): id is string => typeof id === 'string')
    : [];

  return {
    id: raw.id,
    name: raw.name,
    hostId: typeof raw.hostId === 'string' ? raw.hostId : null,
    isAllPlay,
    playerIds: isAllPlay ? [] : [...new Set(playerIds)],
    playerTarget: sanitizePlayerTarget(raw.playerTarget),
  };
}

function normalizeShowName(raw: unknown): string {
  return typeof raw === 'string' ? sanitizeShowName(raw) : '';
}

function normalizeShowVenue(raw: unknown): string {
  return typeof raw === 'string' ? sanitizeShowVenue(raw) : '';
}

function normalizeShowTime(raw: unknown): string {
  if (typeof raw !== 'string') return '';

  return isShowTimeString(raw) ? sanitizeShowTime(raw) : '';
}

function normalizeShowDate(raw: unknown): string {
  return typeof raw === 'string' && isIsoDateString(raw)
    ? raw
    : toIsoDateString();
}

function normalizeUpdatedAt(raw: unknown): string {
  if (typeof raw === 'string' && !Number.isNaN(Date.parse(raw))) {
    return raw;
  }

  return new Date().toISOString();
}

export function normalizePersistedSlice(raw: unknown): PersistedState {
  if (!isRecord(raw)) {
    return sanitizePersistedState({
      persons: [],
      scenes: [],
      showName: '',
      showDate: toIsoDateString(),
      showVenue: '',
      showTime: '',
    });
  }

  const persons = Array.isArray(raw.persons)
    ? raw.persons
        .map(normalizePerson)
        .filter((person): person is Person => person !== null)
    : [];

  const scenes = Array.isArray(raw.scenes)
    ? raw.scenes
        .map(normalizeScene)
        .filter((scene): scene is Scene => scene !== null)
    : [];

  return {
    persons,
    scenes,
    showName: normalizeShowName(raw.showName),
    showDate: normalizeShowDate(raw.showDate),
    showVenue: normalizeShowVenue(raw.showVenue),
    showTime: normalizeShowTime(raw.showTime),
  };
}

function normalizeShowRecord(raw: unknown): ShowRecord | null {
  if (!isRecord(raw) || typeof raw.id !== 'string') {
    return null;
  }

  const slice = sanitizePersistedState(normalizePersistedSlice(raw));

  return {
    id: raw.id,
    ...slice,
    updatedAt: normalizeUpdatedAt(raw.updatedAt),
    ...(typeof raw.shareKey === 'string' && /^[\da-f]{16}$/.test(raw.shareKey)
      ? { shareKey: raw.shareKey }
      : {}),
  };
}

function emptyWorkspace(): WorkspacePersistedState {
  return { activeShowId: EMPTY_ACTIVE_SHOW_ID, shows: [] };
}

export function parsePersistedWorkspace(raw: unknown): WorkspacePersistedState {
  if (
    !isRecord(raw) ||
    typeof raw.activeShowId !== 'string' ||
    !Array.isArray(raw.shows)
  ) {
    return emptyWorkspace();
  }

  const shows = raw.shows
    .map(normalizeShowRecord)
    .filter((show): show is ShowRecord => show !== null);

  const activeShow =
    shows.find((show) => show.id === raw.activeShowId) ?? shows[0];
  if (!activeShow) return emptyWorkspace();

  return { activeShowId: activeShow.id, shows };
}

export function hydrateWorkspaceState(
  workspace: WorkspacePersistedState,
): WorkspacePersistedState & PersistedState {
  const shows = workspace.shows
    .map((show) => {
      const slice = sanitizePersistedState(show);
      return {
        id: show.id,
        updatedAt: show.updatedAt,
        ...slice,
        ...(show.shareKey ? { shareKey: show.shareKey } : {}),
      };
    })
    .slice(0, INPUT_LIMITS.maxShows);

  const activeShow =
    shows.find((show) => show.id === workspace.activeShowId) ?? shows[0];

  if (!activeShow) {
    return {
      activeShowId: EMPTY_ACTIVE_SHOW_ID,
      shows: [],
      persons: [],
      scenes: [],
      showName: '',
      showDate: toIsoDateString(),
      showVenue: '',
      showTime: '',
    };
  }

  const activeShowId = activeShow.id;
  const activeSlice = sanitizePersistedState(activeShow);

  return {
    activeShowId,
    shows: shows.map((show) =>
      show.id === activeShowId ? { ...show, ...activeSlice } : show,
    ),
    ...activeSlice,
  };
}
