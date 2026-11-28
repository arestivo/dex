# Proposal

## Why

Someone who runs `dex init` gets an empty `decks/` folder and a reference to read. Nothing shows what Dex can do, or what a deck looks like in practice: layouts, steps, notes, demos, diagrams, the presenter window and the keys. The README, for its part, lists commands without a path from installing to presenting, and doesn't say what Dex is for: an engine whose decks are meant to be written and maintained with AI agents, which check and look at their own work.

## What Changes

- **A sample deck.** `dex init` creates `decks/example/` when the content folder has no `decks/` yet.
  - It is a short tour of Dex, written in Dex. Each slide shows one feature, uses it, and explains in its speaker notes how it's written:
    - layouts and slots;
    - the table of contents and links between slides;
    - callouts, wrappers and utility classes;
    - code;
    - an image asset;
    - steps;
    - a live `:::demo`;
    - a TikZ diagram;
    - speaker notes;
    - the presenter window, and the keys (`?` lists them).
  - It is the author's from then on: `dex init` never recreates it, updates it or reports it as out of date. The init message says how to open it, and that it can be deleted.
  - `dex check` and `dex fit` are clean for it. Its diagram is shipped already rendered, for every built-in theme, so the deck builds without TeX, whatever `--theme` was given. A local theme needs TeX for it, as for any diagram.
- **The README, rewritten for people starting out:**
  - what Dex is, and the idea behind it: decks maintained with AI agents (`dex init` gives agents their instructions and skills; `dex check`, `dex fit` and `dex shot` let them check and look at their work);
  - installing;
  - a quick start that opens the sample deck;
  - writing a deck: a minimal example, with the full format in `dex docs`;
  - presenting: the keys, the presenter window, notes and their privacy;
  - checking, building and publishing, plus themes, layouts, migrating from remark.js, and working on the engine.
- **Engine rule:** features that authors use must appear in the sample deck. `AGENTS.md` says so, and a test fails when the deck stops passing `dex check`/`dex fit` or its shipped diagram goes stale.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `content-folder-setup`: `dex init` creates the sample deck in a folder without `decks/`; the deck is the author's afterwards.

## Impact

- **Scaffold:** `scaffold/example/` holds `slides.md`, `assets/` and the rendered diagram for each built-in theme. `src/cli/scaffold.ts` plans and copies it, and `src/cli/init.ts` prints how to open it.
- **Tooling:** a script (`pnpm scaffold:example-cache`) re-renders the shipped diagram for every built-in theme. It needs TeX, and is used when the palette or the diagram changes.
- **Docs:** `README.md` rewritten; `AGENTS.md` gets the rule about the sample deck.
- **Tests:**
  - `dex init` creates the deck only without `decks/`, and never touches it again;
  - the copied deck passes `dex check` with every built-in theme and with no TeX on `PATH`;
  - `dex fit` is clean for it (e2e).
