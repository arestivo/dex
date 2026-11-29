# Tasks

## 1. Renderer

- [x] 1.1 Add `onCacheFiles` and `renderMissing` to `TexRendererOptions` in `src/core/diagrams/render.ts`: report both file names of every block looked up; with `renderMissing: false`, resolve uncached blocks to empty renderings without looking for or calling TeX. Verify with tests in `tests/core/diagram-cache.test.ts`: the reported names match the files a normal render writes, and a fake `compile` is never called in that mode.

## 2. Pruning

- [x] 2.1 Add a function in `src/core/workspace.ts` that compiles every deck with a recording, non-rendering renderer and returns the cache files in use plus the diagnostics. Add a pure function that, given the cache folder's file names and the files in use, returns the ones to delete: unused `<64 hex>.(light|dark).svg` files and `*.svg.<pid>.tmp` files, never other names. Verify with unit tests, including an unknown file being kept.
- [x] 2.2 Add `src/cli/prune.ts` (`runPrune(content, { dryRun })`): refuse with exit code 1 on any error (pointing to `dex check`), otherwise delete the files (or only list them with `--dry-run`) and print the summary from design.md. Verify with CLI tests on a temporary copy of a fixture with stale renderings: removal, `--dry-run` deletes nothing, nothing to prune exits 0, an uncached diagram with TeX removed from `PATH`, and a deck with an unknown theme deleting nothing.
- [x] 2.3 Wire `prune` into `src/cli/main.ts`: usage line, `--dry-run` only with `prune`, and an error for slugs. Verify with `tests/core/cli.test.ts`: `--help` lists `prune`, and `dex prune http` exits non-zero and deletes nothing.
- [x] 2.4 Test the sample-deck scenario: in a new `dex init` folder, `dex prune` removes the 8 renderings for other themes, and `dex build` then succeeds without TeX.

## 3. Docs and sample deck

- [x] 3.1 Mention `dex prune` in the cache paragraph of `docs/authoring.md`, the README's commands, `scaffold/AGENTS.block.md` (run it only when asked, since it deletes committed files) and the diagram slide's notes in `scaffold/example/slides.md`. Verify that `dex check` and `dex fit` stay clean on the sample deck (the sample-deck test) and that `pnpm site` reports no broken links.
- [x] 3.2 Add `src/cli/prune.ts` to the repository map in `AGENTS.md`.

## 4. Verification

- [x] 4.1 `pnpm verify`, `nix develop -c pnpm test` (TeX tests included), `pnpm test:package` and `openspec validate --strict` all pass.

## Workflow follow-up

- Archive the change, then commit it with its implementation.
