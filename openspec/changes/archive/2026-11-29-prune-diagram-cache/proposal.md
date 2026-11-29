# Proposal

## Why

Rendered diagrams are cached in `.dex/cache/diagrams/` and committed, but nothing ever removes them. Every edit to a diagram, preamble or theme leaves the old renderings behind, so the committed folder only grows. A fresh `dex init` folder already starts with 8 renderings it doesn't use: the sample deck's diagram for the other four built-in themes.

## What Changes

- New command `dex prune`. It works out which cached renderings the content folder's decks use now and deletes the rest. It lists what it removed.
- `dex prune --dry-run` lists what would be removed without deleting anything.
- Pruning covers the whole folder, never a subset: `dex prune <slug>` is an error, because renderings used by the other decks can't be told apart from unused ones.
- Pruning needs no TeX. Diagrams that aren't cached yet count as used and are not rendered.
- Pruning refuses, and deletes nothing, when any deck has an error (for example an unknown theme), since a broken deck may use diagrams pruning can't see. The message says to run `dex check` first.
- Leftover temporary files from interrupted renders are removed too. Files in the cache folder that Dex didn't write are left alone.
- `dex check` does **not** warn about unused renderings: it would warn on every new `dex init` folder, and running `dex init` again doesn't restore the sample cache once `decks/` exists, so a warning would only nag.
- Docs: the cache paragraph in `docs/authoring.md`, the README's command list, the content folders' `AGENTS.md` block and the sample deck's notes on the diagram slide mention `dex prune`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `diagrams`: two new requirements: "Pruning the cache" (what counts as used, what is deleted, dry run, no TeX needed) and "Pruning covers the whole folder" (no slugs, refusal on errors).
- `deck-build`: "The dex command" lists `prune` among the commands.

## Impact

- `src/core/diagrams/render.ts`: the TeX renderer can record the cache files it looks up and skip rendering missing ones.
- `src/core/workspace.ts`: an entry point that compiles every deck in that mode and returns the cache files in use.
- New `src/cli/prune.ts` and its wiring in `src/cli/main.ts` (usage, `--dry-run`, refusing slugs).
- Tests: unit tests for working out which files are in use, and CLI tests for `dex prune` on a fixture with stale renderings (including `--dry-run`, slugs and a deck with errors).
- Docs and the sample deck, as above. There are no new dependencies and nothing else changes for decks or built sites.
