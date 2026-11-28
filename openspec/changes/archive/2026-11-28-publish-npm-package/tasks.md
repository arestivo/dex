# Tasks

## 1. Package metadata and dependencies

- [x] 1.1 In `package.json`: name `dex-slides`, keep `"private": true` (only the staged package is published), add `description`, `keywords`, `repository`, `homepage`, `bugs`, `license: "MIT"`. Move `vite` and `playwright-core` to `dependencies`; run `pnpm install` and commit `pnpm-lock.yaml`.
- [x] 1.2 Add a `LICENSE` file with the MIT licence text (copyright André Restivo, 2026).
- [x] 1.3 Add `/.pack/` to `.gitignore`.

## 2. `dex --version`

- [x] 2.1 Read `version` from `package.json` at `ENGINE_ROOT`; `dex --version` / `-v` prints it and exits 0. List it in the usage text.
- [x] 2.2 Test (`tests/core`, via `runDex`): `--version` prints the version from `package.json` and exits 0.

## 3. Nix hints only with a Nix shell

- [x] 3.1 Add an engine fact "has a Nix shell" (`ENGINE_ROOT/flake.nix` exists) in `src/core/config.ts` or the CLI, and pass it to the pure code that builds install hints.
- [x] 3.2 `dex doctor`, the Chromium-missing message (`browser.ts`) and the TeX messages (`diagrams/tex.ts`, `diagrams/render.ts`): mention `nix develop` only when the engine has a Nix shell; otherwise point to the README's Install section and `dex doctor`.
- [x] 3.3 Tests: doctor items and the TeX-missing diagnostics with and without a Nix shell (spec scenarios "Installed package" in `deck-build` and `diagrams`).

## 4. Staging the package

- [x] 4.1 `tsconfig.pack.json`: extends `tsconfig.node.json`, includes only `src/{cli,core,build,shared}`, `noEmit: false`, `rewriteRelativeImportExtensions: true`, `outDir: .pack`, `rootDir: .`, no declarations or source maps. Check the TypeScript in use emits it; if not, use the `module.stripTypeScriptTypes` fallback from the design.
- [x] 4.2 `scripts/pack.ts` (`pnpm pack:stage`): empty `.pack/`, compile, copy `src/client`, `src/shared` (`.ts`), `layouts/`, `themes/`, `styles/`, `scaffold/`, `docs/` (without `images/`), `README.md` and `LICENSE`; write the staged `package.json` (no `private`, `devDependencies` or scripts; `bin.dex = src/cli/main.js`; `files`; `publishConfig.access = public`).
- [x] 4.3 Check `.pack/` by hand: `node .pack/src/cli/main.js --help` and `--version` run, no `.ts` file outside `src/client` and `src/shared`, no tests, specs, decks or `flake.nix`.

## 5. Smoke test of the installed package

- [x] 5.1 `scripts/smoke-package.ts` (`pnpm test:package`): stage, `npm pack`, `npm install -g --prefix <tmp>` the tarball; with TeX removed from `PATH`, run the installed `dex`: `--version`, `init` in an empty folder, `check`, `build` (site in `dist/` with the sample deck), and `fit` when Chromium is found.
- [x] 5.2 In the same script, start the installed `dex dev`, fetch `/example/` (the deck page) and `/src/client/main.ts` (must be JavaScript, with no type annotations), then stop it. Fix the Vite configuration in `src/build/site.ts` if serving from `node_modules` fails (design: Risks).
- [x] 5.3 Check the installed `doctor` doesn't mention `nix develop`.
- [x] 5.4 Run `pnpm test:package` locally until it passes.

## 6. Release workflow

- [x] 6.1 `.github/workflows/release.yml` on tags `v*`: Node 24 and pnpm; check the tag equals `v` + `package.json` version; `pnpm install --frozen-lockfile`, `pnpm verify`, `pnpm test:e2e` (the runner's Google Chrome), `pnpm test:package`; then `npm publish .pack --provenance` with `id-token: write`, using trusted publishing, or `NODE_AUTH_TOKEN` from an `NPM_TOKEN` secret when it is set.

## 7. Documentation

- [x] 7.1 README Install: `npm install -g dex-slides` first, then the per-system Chromium/TeX commands (without Node/pnpm, except Node 24), then `dex doctor`. Updating: `npm update -g dex-slides`, then `dex init`. Move cloning, `pnpm install` and the alias to "Working on Dex", with `nix develop`.
- [x] 7.2 AGENTS.md: repository map (`scripts/pack.ts`, `scripts/smoke-package.ts`, `tsconfig.pack.json`, `release.yml`, `.pack/`), the `pnpm pack:stage` / `pnpm test:package` commands, and a short "Releasing" section (bump version, tag, push; first publish by hand).
- [x] 7.3 Check the messages and docs that `dex docs` prints and the scaffolded `AGENTS.block.md`/skills don't assume a clone (no `node <engine>/src/cli/main.ts`, no "pull the engine").

## 8. Verification

- [x] 8.1 `pnpm verify`, `pnpm test:e2e` and `pnpm test:package` pass; `openspec validate --strict` passes.

## Workflow follow-up

- Before the first publish, the maintainer publishes `0.1.0` by hand (`pnpm pack:stage && npm publish .pack --access public`) and sets up npm trusted publishing for `release.yml`.
- Archive the change after review.
