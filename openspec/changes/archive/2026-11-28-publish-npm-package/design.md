# Design

## Context

The engine runs as TypeScript on Node 24's type stripping: `bin` is `src/cli/main.ts`, and imports use `.ts` extensions. Node refuses to strip types under `node_modules`. I checked this on Node 24.22: a `.ts` file in a package fails with `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`. An installed package therefore can't run the sources as they are.

The engine finds its own files from `ENGINE_ROOT`, which is `src/core/config.ts` plus `../../`. That covers `layouts/`, `themes/`, `styles/`, `scaffold/`, `docs/` and the viewer entry `src/client/main.ts`. Vite's root is `ENGINE_ROOT`: `dex dev` serves `/src/client/main.ts` through Vite, and `dex build` bundles it. So the browser code is compiled by Vite on the user's machine, and only the Node code needs compiling ahead of time.

`vite` and `playwright-core` are used at run time (dev/build/preview; fit/shot) but are listed as `devDependencies`. The npm name `dex` is taken; `dex-slides` is free.

## Goals / Non-Goals

**Goals:**
- `npm install -g dex-slides` gives a `dex` that behaves exactly like a clone's, on Node ≥ 24, with no compiler at install time.
- Development stays as it is: the repository keeps running the `.ts` sources directly, with no build step for `pnpm dev`, the tests or `pnpm verify`.
- Releases are reproducible and come from CI: a version tag publishes after the full test suite and a test of the packed package.
- `dex --version`.

**Non-Goals:**
- Bundling Chromium or TeX, or installing them in a `postinstall`. They stay separate, and `dex doctor` checks them.
- Supporting Node < 24, or other runtimes such as Bun or Deno.
- A standalone binary.
- Publishing the viewer or core as libraries with a public API. The package is a CLI.
- A general CI workflow for pull requests. Worth doing, but separate.

## Decisions

### Licence: MIT

The package and the repository are released under the MIT licence: a `LICENSE` file at the root, shipped in the package, and `"license": "MIT"` in `package.json`.

### Stage the package in `.pack/`, compiling the Node code in place

A script, `scripts/pack.ts` (`pnpm pack:stage`), builds a git-ignored `.pack/` folder that mirrors the repository layout:
- `src/cli`, `src/core`, `src/build` and `src/shared` are compiled to `.js` at the same paths;
- `src/client` is copied as TypeScript, and so is `src/shared`, which the viewer imports;
- `layouts/`, `themes/`, `styles/`, `scaffold/` (with `example-cache/`), `docs/` (without `docs/images/`), `README.md` and `LICENSE` are copied;
- a `package.json` is generated from the root one: no `devDependencies` or scripts, `bin: { "dex": "src/cli/main.js" }`, `files`, and `publishConfig.access: public`.

Because the layout is the same, `ENGINE_ROOT` (`../../` from `src/core/config.js`) and every engine path keep working without changes. `npm publish .pack` publishes it.

*Alternatives considered:*
- **Bundle the CLI into one file** (rolldown, which Vite 8 already ships). This breaks `import.meta.url`-relative engine paths and the dynamic imports of `vite`/`playwright-core`, and it changes stack traces. More change for no user benefit.
- **Ship `.ts` with a loader** (`tsx`, or a module hook calling `module.stripTypeScriptTypes`). It adds a runtime dependency or a fragile hook, and it is slower at start-up.
- **Emit `.js` next to the sources in the working tree.** It pollutes the repository, and Node would then find two candidates for each module during development.

### Compile with `tsc`, rewriting import extensions

A `tsconfig.pack.json` extends `tsconfig.node.json` for `src/{cli,core,build,shared}`, with:
- `noEmit: false` and `rewriteRelativeImportExtensions: true`, so `./x.ts` becomes `./x.js`;
- `outDir: .pack` and `rootDir: .`;
- no declarations, and no source maps.

Since the code is erasable-only, the output is the source minus its types. If the TypeScript version in use can't emit this way, the fallback is the same script using Node's `module.stripTypeScriptTypes` per file plus a rewrite of relative `.ts` specifiers. That fallback is still dependency-free.

### Runtime dependencies

`vite` and `playwright-core` move to `dependencies`. `playwright-core` downloads no browser, so the install stays free of Chromium. `vitest`, `happy-dom`, Biome, TypeScript and the `@types/*` packages stay dev-only.

### Version

`dex --version` (and `-v`) reads `version` from `package.json` at `ENGINE_ROOT`. Both a clone and the package have that file.

### Nix hints only where there is a Nix shell

`flake.nix` is not shipped. One engine fact, "has a Nix shell", which is true when `ENGINE_ROOT/flake.nix` exists, is passed to the code that writes install hints. Those are:
- `doctor.ts`;
- `browser.ts`;
- `diagrams/tex.ts` (the TeX-missing message);
- `diagrams/render.ts`.

The fact is `ENGINE_HAS_NIX_SHELL` in `src/core/diagrams/toolchain.ts`, one of the I/O modules of `core/`. The functions that write hints take it as a parameter defaulting to it, so tests can try both cases. In a package, the hints point to the README's Install section and `dex doctor` instead.

### Smoke test of the packed package

`scripts/smoke-package.ts` (`pnpm test:package`) does the following:
1. stage `.pack/` and `npm pack` it;
2. `npm install -g --prefix <tmp>` the tarball;
3. run that `dex` with `PATH` stripped of TeX: `--version`, `init` in an empty folder, `check`, `build`, and `fit` when Chromium is found;
4. start `dex dev`, fetch `/example/` and `/src/client/main.ts`, check that the latter is JavaScript, and stop it.

It needs the npm registry to install dependencies, so it is not part of `pnpm verify`. It runs in the release workflow, and by hand before a release.

### Release workflow

`.github/workflows/release.yml` runs on tags `v*`. It:
- checks the tag equals `package.json`'s version;
- runs `pnpm verify`, `pnpm test:e2e` (with the runner's Google Chrome, found as `google-chrome`) and `pnpm test:package`;
- runs `npm publish .pack --provenance` with `id-token: write`.

The TeX-dependent tests skip without TeX, as they do today.

Authentication is npm trusted publishing (OIDC). npm only allows configuring that on a package that already exists, so **the first version is published by hand** (`pnpm pack:stage && npm publish .pack --access public`). After that, the maintainer links the package to the workflow on npmjs.com. The workflow also accepts an `NPM_TOKEN` secret, as a fallback.

## Risks / Trade-offs

- **Vite serving TypeScript from inside `node_modules`.** This is the main risk. `dex dev` asks Vite to serve `src/client/main.ts` from a root under `node_modules`, and Vite might treat it as a dependency (no TypeScript transform, pre-bundling, `fs.allow`). The smoke test checks this explicitly. *Result: it works with no Vite changes. The installed `dex dev` serves `src/client/main.ts` as JavaScript, and `dex build` and `dex fit` work from the package.* Mitigation if it fails: set the relevant Vite options in `site.ts` (`optimizeDeps`, `server.fs.allow`, the transform's `include`). Last resort: precompile the viewer to JavaScript in `.pack/` too, with Vite still bundling it per site.
- **Package managers lay out dependencies differently.** npm nests them, pnpm uses symlinks. The engine resolves the font packages and `vite` from its own files, which works with both. The smoke test covers npm, the documented route.
- **Size.** `vite` and `playwright-core` make the install tens of megabytes. That's acceptable for a CLI, and it is what a clone installs today.
- **Two ways to run the engine.** A clone runs the sources, the package runs compiled code. The smoke test plus the shared test suite keep them in step, and the release workflow refuses to publish when either fails.

## Migration Plan

1. Implement and merge the change. Clones keep working unchanged.
2. The maintainer publishes `0.1.0` by hand from `.pack/`.
3. The maintainer configures trusted publishing on npmjs.com for `.github/workflows/release.yml`.
4. Later releases: bump `version`, commit, tag `v<version>`, push the tag.

Users of a clone can switch at any time: `npm install -g dex-slides`, remove the alias, then run `dex init` in their content folders.

## Open Questions

- Should the package also be installable with `npx dex-slides init` (no global install)? It works as a side effect of `bin`. The README could mention it, but the global install stays the main route.
