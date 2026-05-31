# Implementation Plan

How we built it. Behavior and data rules: [`spec.md`](spec.md).

## Architecture

```
App → AppShell → RosterPanel | RunningOrderPanel
         ↑ layout/     ↑ roster/  ↑ running-order/
shared/, ui/, dnd/, theme/, store/, lib/, hooks/, pwa/
```

No barrel `index.ts` files. UI strings: `src/locales/en.json`. Code folder `running-order/` = UI **Lineup**.

| Layer          | Path                           |
| -------------- | ------------------------------ |
| ui             | shadcn/Radix primitives        |
| layout         | shell, header, footer, dialogs |
| shared         | EmptyState, CastSlot, forms    |
| roster/        | roster panel                   |
| running-order/ | lineup panel                   |
| store/         | Zustand + persist              |
| lib/           | share, print, dates, a11y      |

## Status (all MVP steps done)

| Step  | Description                                                                               |
| ----- | ----------------------------------------------------------------------------------------- |
| 1–9   | Scaffold → design system → store → layout → roster/scenes → DnD → mobile → print → polish |
| 10–12 | Show metadata → multi-show → all play                                                     |
| 13–15 | Print preview → i18n → input security                                                     |
| 16–20 | Footer → share → PWA → privacy → toasts                                                   |
| 21–27 | Tooltips → rename → a11y → axe → eslint → husky → DRY helpers                             |
| 28–32 | Show details (venue/time) → deploy CI → empty workspace → duplicate → delete last         |
| 33–36 | Icons/branding → PWA refresh → mobile collapsibles → launch hardening                     |

## Post-MVP

- [ ] JSON show export / import (Phase 1 — see below)
- [ ] Back-to-back cast warning
- [ ] Additional locales

### JSON export / import — Phase 1 (single show)

**In scope:** export the **active show** to a `.json` file; import **one show** from a file into the workspace (add + switch active, same cap as share import).

**Decided**

- Confirm dialog before import (show name preview; note that performer names are in the file).
- Regenerate show/person/scene IDs on import (no collision with existing shows).
- Reuse `sanitizePersistedState` + hydrate normalizers; new `lib/show-json.ts` for versioned envelope.
- Omit `shareKey` from export.

**Wire format** (`kind: "show"`, `version: 1`)

```json
{
  "format": "improv-running-order",
  "version": 1,
  "kind": "show",
  "exportedAt": "ISO-8601",
  "show": { "showName", "showDate", "showVenue", "showTime", "persons", "scenes" }
}
```

**Implementation checklist**

1. `lib/show-json.ts` — serialize, parse, size cap, download helper
2. Store — `importShowJson` (mirror `importSharedShow`, no `shareKey` dedupe)
3. UI — export + import actions, hidden file input, confirm + error dialogs, toasts
4. Tests — parse round-trip, invalid file, full workspace, store import
5. `spec.md` — move export/import from “post-MVP” to documented behavior

**Open — UI placement (decided)**

- **Share menu** (header): Share link… (mobile), Copy share link, Download JSON, Copy JSON — with existing privacy confirm for all four.
- **Show switcher**: Import from file…, Paste JSON… (confirm dialog for both).

**Deferred — full workspace backup (Phase 2)**

When we add importing a file with **all** shows: should that **replace** everything in local storage, **add** the file’s shows to what’s already saved, or **ask the user each time**?

## References

- [`spec.md`](spec.md)
- [`README.md`](README.md)
