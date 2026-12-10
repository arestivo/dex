# The `dex` command, built from this repository the way the npm package is:
# scripts/pack.ts stages it (Node code compiled to JavaScript, engine folders
# copied), with only the runtime dependencies from pnpm-lock.yaml next to it.
#
# Like the npm package, Dex finds Chromium (`dex fit`, `dex shot`) and TeX
# (new diagrams) on PATH at run time; `dex doctor` reports what is missing.
#
# When pnpm-lock.yaml changes, update `hash` below: `nix build` fails and
# prints the new one.
{
  lib,
  stdenvNoCC,
  nodejs_24,
  pnpm,
  fetchPnpmDeps,
  pnpmConfigHook,
  makeBinaryWrapper,
}:

let
  packageJson = lib.importJSON ../package.json;

  # What the package is built from: everything except files only used to
  # develop the engine, so editing those doesn't rebuild it.
  root = ../.;
  src = lib.fileset.toSource {
    inherit root;
    fileset = lib.fileset.difference root (
      lib.fileset.unions (
        map lib.fileset.maybeMissing [
          ../nix
          ../flake.nix
          ../flake.lock
          ../tests
          ../openspec
          ../.github
          ../.agents
          ../.claude
          ../vitest.config.ts
          ../biome.json
        ]
      )
    );
  };
in
stdenvNoCC.mkDerivation (finalAttrs: {
  pname = "dex-slides";
  inherit (packageJson) version;
  inherit src;

  nativeBuildInputs = [
    nodejs_24
    pnpm
    pnpmConfigHook
    makeBinaryWrapper
  ];

  pnpmDeps = fetchPnpmDeps {
    inherit (finalAttrs) pname version src;
    inherit pnpm;
    fetcherVersion = 5;
    hash = "sha256-zwMR4HEwr0qahfqAbQTcGsK0FAsPoXbaP8iS/rr5gWE=";
  };

  buildPhase = ''
    runHook preBuild

    node scripts/pack.ts
    # Reinstall only the runtime dependencies (`dependencies` in package.json):
    # pnpm doesn't prune an existing install to them.
    rm -rf node_modules
    pnpm install --offline --prod --frozen-lockfile --ignore-scripts

    runHook postBuild
  '';

  installPhase = ''
    runHook preInstall

    mkdir -p $out/lib/dex-slides
    cp -r .pack/. node_modules $out/lib/dex-slides/
    makeWrapper ${lib.getExe nodejs_24} $out/bin/dex \
      --add-flags $out/lib/dex-slides/src/cli/main.js

    runHook postInstall
  '';

  meta = {
    inherit (packageJson) description;
    homepage = "https://github.com/arestivo/dex";
    license = lib.licenses.mit;
    mainProgram = "dex";
    platforms = lib.platforms.all;
  };
})
