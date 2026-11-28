## ADDED Requirements

### Requirement: Installable package

The engine SHALL be published to npm as the package `dex-slides`, which installs the `dex` command. Installed globally or in a project, on Node.js 24 or later, every command SHALL behave as it does from a clone of the engine repository, with no clone, compiler or TeX needed to install it. Chromium and TeX SHALL stay optional, separate installs.

#### Scenario: Global install
- **WHEN** the user runs `npm install -g dex-slides` and then `dex init`, `dex check` and `dex build` in an empty folder
- **THEN** the folder gets the sample deck, the check reports no errors, and the built site is written to `dist/`, without TeX installed

#### Scenario: Dev server from the package
- **WHEN** the user runs `dex dev` from an installed package and opens a deck
- **THEN** the deck is shown with the working viewer, as from a clone

#### Scenario: Browser checks from the package
- **WHEN** Chromium is installed and the user runs `dex fit` from an installed package
- **THEN** the slides are measured as from a clone

### Requirement: Version

`dex --version` SHALL print the engine's version, as published in its package, and exit with status 0.

#### Scenario: Printing the version
- **WHEN** the user runs `dex --version` with version 0.2.0 installed
- **THEN** it prints `0.2.0` and the exit status is 0

## MODIFIED Requirements

### Requirement: Doctor command

`dex doctor` SHALL report whether the tools each feature needs are present, without needing a content folder or any deck: Node.js 24 or later (every command), Chromium (`dex fit`, `dex shot`), and the TeX programs and files that diagrams load (rendering new diagrams). Each missing item SHALL say what it is needed for and how to install it, including the engine's Nix shell when the engine is a clone that has one. The command SHALL exit with status 0 when everything is present and non-zero otherwise.

#### Scenario: Everything installed
- **WHEN** the user runs `dex doctor` with Node.js 24, Chromium and a complete TeX installation
- **THEN** each item is reported as found, with the path or version, and the exit status is 0

#### Scenario: Incomplete TeX
- **WHEN** `xelatex` and `dvisvgm` are installed but TeX can't find `FiraSans.sty`
- **THEN** the report says that `FiraSans.sty` (package `fira`) is missing and that rendering new diagrams needs it, shows how to install it, and the exit status is non-zero

#### Scenario: No Chromium
- **WHEN** no Chromium is found and `CHROMIUM_PATH` is not set
- **THEN** the report says that `dex fit` and `dex shot` need Chromium and how to provide it, and the other items are still checked

#### Scenario: Installed package
- **WHEN** the engine was installed from npm (it has no `flake.nix`) and Chromium is missing
- **THEN** the report says how to install Chromium without mentioning the Nix shell
