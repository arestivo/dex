# Design

## Context

- **`dex init`** plans its changes in `src/cli/scaffold.ts` (`planScaffold`). Each planned change carries a path, a kind (create, update, unchanged…) and an `apply`. `planDecksFolder` creates `decks/` when missing.
- **Diagram cache keys** (`render.ts`) cover:
  - the wrapper version;
  - the light and dark palettes of the deck's theme;
  - the files of the folder's `tikz/` (none in a new folder);
  - the deck's `tikz.tex` (none);
  - the block's source.

  A diagram rendered in a scratch folder with the same deck path and theme therefore has the same key as in the author's new folder.

See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- A new folder opens on a real deck, which builds on a machine with only Node.
- The sample can't silently rot as the engine changes.

**Non-Goals:**
- A gallery of every layout and utility. `dex docs` lists those; the tour shows each kind of feature once.
- Translations of the sample.
- Updating existing samples after an engine upgrade. They are the author's.

## Decisions

### Where it lives, and when it is created

- **Source:** the deck lives in `scaffold/example/` (`slides.md`, `assets/`), with its rendered diagrams in `scaffold/example-cache/` (`<key>.light.svg` and `<key>.dark.svg`, for each built-in theme).
- **When:** `planDecksFolder` becomes `planDecks`. When `decks/` is missing, it plans:
  - creating `decks/example/` with the deck's files;
  - copying the cached renderings into `.dex/cache/diagrams/`.

  When `decks/` exists, it plans nothing for the sample. That gives "never recreated" and "never updated" for free, and no file of the sample is ever `managed`, so it can't be reported as out of date.
- **Message:** the init message gains "Open the sample deck: dex dev, then http://localhost:5173/example/. Delete decks/example/ when you no longer need it."

Alternative: a `dex new deck --example` command instead. Discoverability is the point, so it belongs to `init`. A later `dex new deck` can reuse the same files.

### Shipping the diagram for every built-in theme

`pnpm scaffold:example-cache` (`scripts/example-cache.ts`):
1. copies `scaffold/example/` into a temporary content folder;
2. for each built-in theme, writes `dex.yaml` with `theme: <name>` and runs the renderer over the deck;
3. collects the resulting cache files into `scaffold/example-cache/`, replacing what was there.

It needs TeX, so it is a maintainer tool, not part of `pnpm verify`.

A unit test copies the scaffold into a temporary folder, and runs `dex check` for each built-in theme with `PATH` stripped of TeX. It fails when the palette, the wrapper or the diagram changed without re-running the script, and the failure names the script to run.

Alternative: render on the user's machine. That breaks the promise that a new folder works with only Node.

### What the tour contains

About 14 slides, each with an id and speaker notes explaining the source:

1. title (layout `title`);
2. contents (`::toc`);
3. section "Writing";
4. ids and links (`#id`, a link to another slide);
5. layouts and slots (`two-columns`);
6. callouts, wrappers and utilities;
7. code (CSS and TypeScript);
8. an image from `assets/`;
9. section "Showing";
10. steps (`:::steps`, `:step[…]`);
11. a live demo (`:::demo`);
12. a TikZ diagram using the slide colours;
13. presenting (`s`, notes, `f`, `b`, `?`), on the `center` layout;
14. a closing "Make it yours" slide: delete the folder, `dex docs`, the agent instructions.

The deck uses only built-in layouts, so it works in any folder.

### README

Rewritten for a newcomer, in this order:
1. what Dex is, and that it is agent oriented;
2. install;
3. quick start (`dex init`, then `dex dev`, which opens the sample);
4. write;
5. present;
6. check;
7. build and publish;
8. customise (themes, layouts, `dex.yaml`);
9. agents (what `dex init` installs and how agents use the commands);
10. migrating from remark.js;
11. working on the engine (link to `AGENTS.md`).

The detailed format stays in `docs/` (`dex docs`). The README links to it rather than repeating it.

## Risks / Trade-offs

- **The shipped renderings go stale** when tokens or themes change. → The test fails with the script to run. They are small SVGs, about 40 KB per mode and theme.
- **A local theme passed to `--theme`** has no shipped rendering. → `dex check` reports the diagram as needing TeX, as for any new diagram. The init message is unchanged.
- **People keep the sample deck published by accident.** → The init message and the deck's last slide say to delete it.
