## ADDED Requirements

### Requirement: Pruning the cache

`dex prune` SHALL delete every rendering in the content folder's diagram cache that no deck uses now, given each deck's current source, preambles and theme, plus leftover temporary files from interrupted renders. It SHALL list what it removed. With `--dry-run` it SHALL only list what it would remove. Other files in the cache folder SHALL be left alone. It SHALL NOT need TeX: uncached diagrams count as used and are not rendered.

#### Scenario: Edited diagram
- **WHEN** a diagram's source was edited and the deck was built again, and the user runs `dex prune`
- **THEN** the renderings of the old source are deleted and those of the new source are kept

#### Scenario: Other themes of the sample deck
- **WHEN** the user runs `dex prune` in a new `dex init` folder that uses the default theme
- **THEN** the sample deck's renderings for the other built-in themes are deleted, and `dex build` still succeeds without TeX

#### Scenario: Dry run
- **WHEN** the user runs `dex prune --dry-run`
- **THEN** the renderings that would be deleted are listed and no file is deleted

#### Scenario: Nothing to prune
- **WHEN** every cached rendering is used
- **THEN** `dex prune` says so, deletes nothing and exits 0

#### Scenario: Uncached diagram without TeX
- **WHEN** a deck has a diagram that is not cached and the machine has no TeX, and the user runs `dex prune`
- **THEN** pruning succeeds and the diagram is not rendered

#### Scenario: Unknown file in the cache
- **WHEN** the cache folder holds a file whose name Dex does not write
- **THEN** `dex prune` keeps it

### Requirement: Pruning covers the whole folder

`dex prune` SHALL work on every deck of the content folder. Given deck slugs, it SHALL fail without deleting anything. When any deck has an error, it SHALL fail without deleting anything and tell the user to run `dex check`: a deck with errors may use diagrams that pruning cannot see.

#### Scenario: Slugs given
- **WHEN** the user runs `dex prune http`
- **THEN** it exits non-zero, explains that pruning covers every deck, and deletes nothing

#### Scenario: Deck with an error
- **WHEN** a deck names a theme that does not exist, and the user runs `dex prune`
- **THEN** it exits non-zero, tells the user to run `dex check`, and deletes nothing
