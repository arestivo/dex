# Design

## Context

- `createTexRenderer` (`src/core/diagrams/render.ts`) computes each block's cache key from the wrapper version, the deck theme's palettes, the `tikz/` folder, the deck's `tikz.tex` and the source. It then reads `<key>.light.svg` and `<key>.dark.svg`, or renders them with TeX.
- Interrupted writes can leave `<file>.<pid>.tmp` files behind.
- The cache key is computed only inside the renderer. Nothing outside it knows which files a deck uses.
- `compileWorkspace` already accepts a `diagramRenderer` option, which tests use to inject fakes.
- `dex init` copies `scaffold/example-cache/` (the sample deck's diagram in every built-in theme) only when `decks/` doesn't exist yet. See proposal.md for why `dex check` stays silent.

## Goals / Non-Goals

**Goals:**
- One definition of "used": the same key computation that builds use, so pruning can never delete a file a build would read.
- No TeX, and no writes to the cache, while working out what is used.

**Non-Goals:**
- Pruning on its own during `dex build` or `dex dev`.
- Keeping renderings for themes a deck might switch to later: renders are cheap to redo with TeX, and committed files can be restored from git.
- Cleaning `.dex/shots/` or anything else under `.dex/`.

## Decisions

**A recording, non-rendering mode of the TeX renderer.** `TexRendererOptions` gains two options:
- `onCacheFiles?: (files: readonly string[]) => void`, called with both file names of every block it looks up;
- `renderMissing?: boolean`, default `true`. When `false`, an uncached block resolves to empty renderings without checking for or calling TeX.

Prune builds such a renderer and passes it to `compileWorkspace` as `diagramRenderer`, so every deck is compiled exactly as `dex check` compiles it, and keys come from the same code.

*Alternative:* export a pure `diagramKey(...)` and rebuild the inputs (palettes, preambles) in prune. Rejected: it duplicates the input gathering, and the two copies could drift, which is exactly the bug that deletes used files.

**Which files are candidates.** Only names Dex writes: `^[0-9a-f]{64}\.(light|dark)\.svg$`, plus temporary files matching `\.svg\.\d+\.tmp$`. Anything else, such as a README someone added, is left alone. Subfolders aren't touched.

**Refusing on errors.** Prune runs only when the workspace compiles with zero errors. A deck that fails before its diagrams are looked up (for example an unknown theme, so its palettes are unknown) would otherwise have its renderings deleted. Warnings don't block. Errors from diagrams can't occur in this mode, because nothing is rendered.

**CLI shape.** `src/cli/prune.ts` exports `runPrune(content, { dryRun })`, which returns the exit code, like `runCheck`. `main.ts` adds `prune` to the switch and the usage, rejects slugs, and accepts `--dry-run` only with `prune`. The output is one line per removed file, relative to the content folder, then a summary: `Removed N unused rendering(s) from .dex/cache/diagrams/.` (`Would remove` for a dry run, or `Nothing to prune: every cached rendering is in use.`).

## Risks / Trade-offs

- [Pruning after switching a deck's theme by mistake deletes the renderings of the theme it used before] → `--dry-run`, the per-file listing, and the cache being committed, so git restores it.
- [A deck on another git branch uses renderings this branch doesn't] → documented: prune what the current branch uses, and commit the result on that branch.
