# Improv Show App — Technical Specification

## 1. Overview

Client-side React SPA for improv **shows**: roster, lineup (scene order + cast), print/share running order. Persisted in `localStorage`; no backend.

| Term              | Meaning                                            |
| ----------------- | -------------------------------------------------- |
| **Show**          | Saved roster + lineup + metadata                   |
| **Lineup**        | Scene list (UI label; code folder `running-order`) |
| **Running order** | Print/share output (scene sequence + cast)         |

## 2. Stack

React, Vite, TypeScript, Tailwind 4, shadcn/Radix, Zustand + persist, `@dnd-kit` (desktop), i18next/ICU, Compression Streams (share URLs), `vite-plugin-pwa`, Vitest + axe, Oxlint (jsx-a11y, React), Husky.

## 3. Data model

```typescript
export type PersonId = string;
export type SceneId = string;
export type ShowId = string;

export interface Person {
  id: PersonId;
  name: string;
  isAbsent: boolean;
  isDeleted: boolean; // soft delete; still referenced in scenes
}

export interface Scene {
  id: SceneId;
  name: string;
  hostId: PersonId | null;
  playerIds: PersonId[]; // stored in add order, deduped; shown A–Z
  isAllPlay: boolean; // true → playerIds empty
  playerTarget: number | null; // players wanted, 1–16; null = unlimited
}

export type DeletePersonMode = 'clearScenes' | 'keepAssignments';

export interface PersistedState {
  persons: Person[];
  scenes: Scene[];
  showName: string;
  showDate: string; // YYYY-MM-DD
  showVenue: string;
  showTime: string; // HH:mm or empty
}

export interface ShowRecord extends PersistedState {
  id: ShowId;
  updatedAt: string;
  shareKey?: string; // dedupe shared-link imports
}

export interface WorkspacePersistedState {
  activeShowId: ShowId;
  shows: ShowRecord[];
}
```

- IDs: `crypto.randomUUID()`. Max 32 shows; input limits in `lib/input-security.ts`.
- Roster UI: `!isDeleted`; present A–Z then absent A–Z. Casting: `!isDeleted && !isAbsent`, A–Z.
- Persist key `improv-running-order`, version `3` (`migrate-persisted-state.ts`). Invalid/empty → empty workspace.

## 4. UI

**Empty workspace** — no shows; New show, Import from file and Paste JSON in empty state; drama blurb below; footer pinned.

**With shows** — header: switcher, edit details, share, theme, print preview. Two columns (stacked mobile): roster | lineup. Footer outside lineup collapsible on mobile.

**Mobile** — one page scroll; collapsible roster/lineup; sticky headers; selects + reorder buttons (no DnD).

**Print** — hide chrome; show title, date/time, venue, scene lines; letter-size preview with adjustable font size.

## 5. Rules

**Casting:** multi-scene OK; host+player same scene OK; no duplicate `playerIds`; players stored in add order, shown and printed A–Z; all play clears players (toast offers undo if replacing names).

**Number of players:** header dropdown on each scene: unlimited (default), all play, or 1–16. The number is a goal, not a limit; choosing one (or unlimited) turns all play off. Shown as “2/4”, not counting absent or removed players, with a red border while under or over the number. Kept during all play, and restored if all play is removed from the players slot. Included in share links, JSON and duplicates; not printed.

**Auto-fill:** one button fills scenes without a host, then tops up players to each scene’s number, from present performers. Existing cast never changes; unlimited and all play scenes get no players. Hosts: prefers people not playing in the scene, then fewest scenes hosted, not hosting an adjacent scene, fewest scenes played. Players: prefers people not hosting the scene, then fewest appearances (hosting included), then fewest adjacent scenes and repeat pairings combined. Ties are random. No confirm; toast offers undo, which skips cast changed since.

**Clear all:** removes every host and player, including hand-picked, absent and removed people; keeps scenes, all play and numbers. No confirm; toast offers undo, which restores slots still empty.

**Undo:** auto-fill, clear all, delete scene, mark absent, and all play that replaces names show a 10-second toast with Undo, also on Cmd/Ctrl+Z outside text fields and dialogs. Latest action only; reverses just that change, keeping later edits. Gone after switching shows or toggling print preview.

**Moving cast (desktop):** drag a cast chip to another scene or role; it moves, not copies. Dropping on a host replaces them; dropping on all play switches to named players. No change if already a player there or the scene is full. Pointer only.

**Absent:** toggle both ways; toast offers undo when marking on; not draggable; warning slots in lineup.

**Delete person:** `clearScenes` or soft `keepAssignments` (warning slots).

**Shows:** duplicate show (confirm, “(copy)”); duplicate scene (after original, no confirm); delete last → empty workspace.

**Share:** header **Share** dropdown — Share link… (phones), Copy share link, Download JSON, Copy JSON; compressed `?show=`; import on load; `shareKey` dedupe; privacy confirm for all four, until skipped via its checkbox; performer names in URL; generic OG previews.

**JSON (single show):** Share menu — Download JSON, Copy JSON. Show switcher and empty workspace — import from file or paste JSON (confirm → new saved show with remapped IDs). Max 32 shows enforced.

**PWA:** NetworkFirst HTML; SW update on visibility, with a toast to reload; data stays local. Icons from `public/favicon.svg` (`pnpm generate:pwa-assets`, `generate:og-image`). `site-metadata.ts` for meta/manifest.

**Confirmations** (`AlertDialog`): delete person/show, duplicate show, share/export (until skipped), JSON import. No confirm: clear absent, delete scene, mark absent, all play, slot remove, rename, duplicate scene.

## 6. Accessibility

Skip links, landmarks, live region (`a11y.*` strings), keyboard cast path (desktop), labeled selects (mobile), tooltips on icon buttons, jsx-a11y lint, axe smoke tests.

## 7. Conventions

Strings in `src/locales/en.json`. Layered `components/` (ui, layout, shared, feature folders — no barrels). Logic in `store/` + `lib/`.

## 8. Decisions

| Topic              | Decision                     |
| ------------------ | ---------------------------- |
| Casting            | Multi-scene; host+player OK  |
| All play           | Clears named players         |
| Absent             | Toggle; undo on mark         |
| Multi-show         | Up to 32; empty default      |
| Share              | URL param; no server storage |
| Print              | Browser print; running order |
| JSON export/import | Single show; no full backup  |
| Back-to-back cast  | Post-MVP                     |
| i18n               | English only                 |
