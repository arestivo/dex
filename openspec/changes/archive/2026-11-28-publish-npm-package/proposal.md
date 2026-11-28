# Proposal

## Why

Installing Dex today means cloning the engine, running `pnpm install` and adding a shell alias to `node <clone>/src/cli/main.ts`. Teachers and their agents just want a `dex` command. An npm package turns installation into one line, `npm install -g dex-slides`, and updating into `npm update -g dex-slides`.

It can't be done by just publishing the repository: Node.js runs our TypeScript by stripping types, and it refuses to do that for files under `node_modules` (`ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`, checked on Node 24.22). So the package needs a build step.

## What Changes

- The engine is published to npm as **`dex-slides`** (`dex` is taken). The command it installs is still `dex`.
- The package ships compiled JavaScript for the Node code (`src/cli`, `src/core`, `src/build`, `src/shared`). The viewer (`src/client`) stays TypeScript: Vite builds it into each site, as it does today. The engine's data folders (`layouts/`, `themes/`, `styles/`, `scaffold/`, `docs/`) ship as they are.
- `vite` and `playwright-core`, which the command uses at run time, move from `devDependencies` to `dependencies`.
- `dex --version` prints the installed version, so users and agents can tell which Dex they run.
- Every command works the same from an installed package as from a clone. A smoke test packs the package, installs it in a temporary prefix, and runs `init`, `check`, `build`, `dev` and `fit` from it.
- Hints that say to use "the engine's Nix shell" (`dex doctor`, missing TeX or Chromium) only do so when the engine is a clone that has `flake.nix`. An installed package has none.
- A GitHub Actions workflow publishes a release: pushing a tag `v<version>` matching `package.json` runs `pnpm verify`, the e2e tests and the smoke test, then publishes with npm provenance.
- The README's Install section starts with `npm install -g dex-slides`, followed by the per-system commands for Chromium and TeX. Updating becomes `npm update -g dex-slides`, then `dex init` in each content folder. Cloning stays documented under "Working on Dex".

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `deck-build`: the `dex` command is also delivered as the npm package `dex-slides`, and behaves the same installed as from a clone. A new `dex --version`. `dex doctor` mentions the Nix shell only when the engine has one.
- `diagrams`: the TeX install hints of the diagram diagnostics and the missing-toolchain check mention the Nix shell only when the engine has one.

## Impact

- **Code:**
  - `package.json` (name, `files`, `bin`, `dependencies`, `publishConfig`, scripts);
  - a new build configuration for compiling the Node code;
  - `src/core/config.ts` (how the engine is found must work for both layouts);
  - `src/cli/doctor.ts`, `src/cli/browser.ts`, `src/core/diagrams/tex.ts` and `render.ts` (the Nix hints).
- **CI:** a new release workflow, and a smoke test of the packed package.
- **Docs:** `README.md` (Install, updating, Working on Dex) and `AGENTS.md` (commands, release steps).
- **Unchanged for users:** the deck format, URLs and the built site. A clone keeps working exactly as today, for development.
- **Licence:** Dex is released under the MIT licence (a new `LICENSE` file).
- **Before the first publish (the maintainer):** an npm account that owns `dex-slides`, and either an npm token stored as a repository secret or npm trusted publishing set up for the workflow.
