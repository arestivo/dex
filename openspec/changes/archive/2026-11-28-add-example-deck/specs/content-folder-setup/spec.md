## MODIFIED Requirements

### Requirement: Initialise a content folder

`dex init` SHALL prepare the content folder (the working directory or `--folder`). It SHALL create `decks/` if missing, write the Dex-managed instructions and skills, and print each file it created, updated or left unchanged. Existing decks SHALL never be modified.

#### Scenario: Empty folder
- **WHEN** the user runs `dex init` in an empty folder
- **THEN** it contains `decks/example/`, `AGENTS.md`, `CLAUDE.md`, `.gitignore`, `dex.yaml` and the Dex skills, and the command exits with status 0

#### Scenario: Existing content
- **WHEN** the user runs `dex init` in a folder that already has `decks/http/slides.md`
- **THEN** that deck is unchanged

## ADDED Requirements

### Requirement: Sample deck

When the content folder has no `decks/` folder, `dex init` SHALL create `decks/example/`: a deck that shows Dex's features (layouts, steps, notes, demos, diagrams, presenting) and passes `dex check` and `dex fit`. Its diagrams SHALL be pre-rendered for every built-in theme, so it builds without TeX. `dex init` SHALL then print how to open it. When `decks/` exists, `dex init` SHALL NOT create, update or report the sample deck.

#### Scenario: New folder
- **WHEN** the user runs `dex init` in an empty folder
- **THEN** `decks/example/slides.md` exists, `dex check` reports no problem, and the output says to run `dex dev` and open `/example/`

#### Scenario: Built without TeX
- **WHEN** the user runs `dex init --theme forest` in an empty folder on a machine without TeX, then `dex build`
- **THEN** the build succeeds, with the sample deck's diagram in `forest`'s colours

#### Scenario: Author's decks
- **WHEN** the folder already has `decks/`, empty or not, and the user runs `dex init`
- **THEN** no `decks/example/` is created

#### Scenario: Deleted sample
- **WHEN** the author deleted `decks/example/` and runs `dex init` again
- **THEN** it is not recreated
