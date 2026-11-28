# Tasks

## 1. The sample deck

- [x] 1.1 Write `scaffold/example/slides.md` and its `assets/`, following the outline in design.md: ids on every slide, speaker notes explaining each feature, built-in layouts only. Verify in a temporary content folder (copy the deck in) that `dex check` and `dex fit` are clean, and look at every slide with `dex shot` in light and dark mode.
- [x] 1.2 Add `scripts/example-cache.ts` and `pnpm scaffold:example-cache`, which render the deck's diagram for every built-in theme into `scaffold/example-cache/`. Run it. Verify that the files exist for every built-in theme, light and dark.

## 2. `dex init`

- [x] 2.1 Replace `planDecksFolder` with `planDecks`. Without `decks/`, it creates `decks/example/` (deck and assets) and copies `scaffold/example-cache/` into `.dex/cache/diagrams/`. With `decks/`, it plans nothing for the sample. Add the init message about the sample. Verify with CLI tests for:
  - a new folder;
  - an existing empty `decks/`;
  - an existing deck;
  - a re-run after deleting the sample;
  - the second-run idempotence test still passing.
- [x] 2.2 Add a test that runs `dex init --theme <name>` in a temporary folder for each built-in theme, then `dex check` and `dex build` with TeX removed from `PATH`. If the cache is stale, it fails with the script to run. Verify by checking that the test passes now and fails after changing a palette token locally.
- [x] 2.3 Add an e2e test (it needs Chromium) that runs `dex fit` on a freshly initialised folder. Verify it passes.

## 3. Docs

- [x] 3.1 Rewrite `README.md` in the order given in design.md. Lead with what Dex is and that it is agent oriented: decks are meant to be written and maintained with AI agents, guided by the instructions `dex init` installs and checked with `dex check`, `dex fit` and `dex shot`. Then a quick start that opens the sample deck. Keep the shortcut table and the requirements. Verify that every command in it runs as written in a scratch folder.
- [x] 3.2 Add to `AGENTS.md`, under Conventions, the rule that features authors use must appear in the sample deck (`scaffold/example/`), and that its cache is refreshed with `pnpm scaffold:example-cache`. Update the repository map. Verify the paths in the map exist.

## 4. Integration

- [x] 4.1 Run `pnpm verify` and `pnpm test:e2e` inside `nix develop`, under the memory cap. Both must pass. Run `openspec validate add-example-deck --strict`.

## Workflow follow-up

- Archive the change, then commit and push when the user asks.
