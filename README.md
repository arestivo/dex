<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">
    <img src="docs/images/logo.svg" alt="Dex" width="360">
  </picture>
</h1>

Dex turns Markdown into slide decks: static pages that work on any web server, in print, and even without JavaScript. Every slide has a permanent id, so a link to a slide (`/<deck>/#<slide-id>`, such as `/http/#cors-preflight` for the `cors-preflight` slide of an `http` deck) keeps working however the deck changes.

**[See it live: a tour of Dex](https://arestivo.github.io/dex/example/)**, the sample deck, with each feature on a slide next to the Markdown that makes it. Press `?` there for the keys, and `s` for its speaker notes.

## Built to work with AI agents

Dex is meant to be used **with an AI coding agent** (Claude Code, Codex, …): you say what a deck should teach, and the agent writes and maintains it, while Dex keeps the result correct.

- **The agent learns the format from Dex.** `dex init` writes an `AGENTS.md` and skills into your folder: the rules (permanent ids, private notes, layouts before custom CSS…) and step-by-step guides for writing decks, layouts and themes, and for migrating remark.js decks. `dex docs` prints the full, up-to-date reference.
- **The agent checks its own work.** `dex check` reports every mistake with its file, line and how to fix it. `dex fit` finds slides that overflow, in a real browser. `dex shot` saves images of slides, in light and dark mode, so the agent can look at what it made.
- **Mistakes are caught before class.** A deck that doesn't check doesn't build.

You can also write decks by hand: it's Markdown, and everything works the same way.

## Install

Dex runs on Linux and macOS; on Windows, use WSL. It needs:

- **Node.js 24 or later**, for every command;
- **Chromium** (or Google Chrome), for `dex fit` and `dex shot`;
- **TeX** (XeLaTeX and dvisvgm), only to draw new TikZ diagrams. Decks whose diagrams are already in `.dex/cache/` build without it.

Each section below installs all of them, then Dex itself: the npm package `dex-slides`, which provides the `dex` command. Leave out the Chromium or TeX lines if you don't need them. Finish with `dex doctor`, which checks everything and says how to fix what is missing.

### Debian and Ubuntu

```sh
# Node.js 24, from NodeSource: Debian and Ubuntu ship an older one
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt install -y nodejs

# Chromium (Debian; for Ubuntu, see below)
sudo apt install -y chromium

# TeX (texlive-fonts-extra is large: it is where the Fira fonts live)
sudo apt install -y texlive-xetex texlive-latex-recommended texlive-latex-extra \
  texlive-pictures texlive-fonts-extra dvisvgm

# Dex
sudo npm install -g dex-slides
dex doctor
```

On Ubuntu, Chromium is a snap package. Install Google Chrome instead (x86-64):

```sh
wget https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
sudo apt install -y ./google-chrome-stable_current_amd64.deb
```

### Fedora

```sh
sudo dnf install -y nodejs24-bin nodejs24-npm-bin chromium   # Node.js 24 and Chromium
sudo dnf install -y texlive-xetex texlive-fontspec texlive-standalone texlive-pgf \
  texlive-pgfplots texlive-fira texlive-dvisvgm               # TeX
sudo npm install -g dex-slides
dex doctor
```

### Arch Linux (and Manjaro, EndeavourOS)

```sh
sudo pacman -S --needed nodejs npm chromium
sudo pacman -S --needed texlive-xetex texlive-latexrecommended texlive-latexextra \
  texlive-pictures texlive-fontsextra texlive-binextra   # TeX (dvisvgm is in binextra)
sudo npm install -g dex-slides
dex doctor
```

### macOS

With [Homebrew](https://brew.sh):

```sh
brew install node
brew install --cask google-chrome
echo 'export CHROMIUM_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"' >> ~/.zprofile
brew install --cask mactex-no-gui    # TeX: complete, about 5 GB
npm install -g dex-slides
```

Then open a new terminal, so that TeX and `CHROMIUM_PATH` are found, and run `dex doctor`.

For a smaller TeX, install BasicTeX and the packages Dex uses instead of MacTeX:

```sh
brew install --cask basictex
# in a new terminal:
sudo tlmgr update --self
sudo tlmgr install standalone pgf pgfplots fontspec fira dvisvgm
```

### Nix and NixOS

The engine's flake builds the `dex` command. It needs [flakes](https://nixos.wiki/wiki/Flakes) enabled.

```sh
nix run github:arestivo/dex -- doctor      # try it without installing
nix profile install github:arestivo/dex    # or install it for your user
```

On NixOS or with Home Manager, add the flake as an input and its package to your packages, with Chromium and TeX next to it (Dex finds both on your `PATH`):

```nix
# flake.nix
inputs.dex = {
  url = "github:arestivo/dex";
  inputs.nixpkgs.follows = "nixpkgs";
};

# a module that receives `dex` (for example through specialArgs)
environment.systemPackages = [     # or home.packages
  dex.packages.${pkgs.stdenv.hostPlatform.system}.default
  pkgs.chromium
  (pkgs.texliveSmall.withPackages (ps: [
    ps.standalone ps.pgf ps.pgfplots ps.fontspec ps.xetex ps.dvisvgm ps.fira
  ]))
];
```

`nix flake update dex` updates it. On macOS, install Google Chrome and set `CHROMIUM_PATH` as in the macOS steps.

### Windows

Install WSL with Ubuntu (`wsl --install` in an administrator PowerShell, then restart), open Ubuntu, and follow the [Debian and Ubuntu](#debian-and-ubuntu) steps there. Native Windows is not supported. Your content folder can live in WSL's file system, and `dex dev` is reachable from Windows browsers at `http://localhost:5173/`.

### Notes

- **Without `sudo`:** give npm a folder of your own first (`npm config set prefix ~/.local`, with `~/.local/bin` on your `PATH`), then run `npm install -g dex-slides` without `sudo`.
- **Updating:** `npm update -g dex-slides` (with `sudo` if you installed with it), then run `dex init` again in each content folder, to refresh its agent instructions and skills. `dex --version` says which version you have.
- **Finding the browser:** Dex looks for `chromium`, `chromium-browser`, `google-chrome` or `google-chrome-stable` on your `PATH`. For a browser anywhere else, set `CHROMIUM_PATH` to its executable.

## Quick start

```sh
mkdir ~/talks && cd ~/talks
dex init             # creates decks/example/ (a tour of Dex), AGENTS.md, skills, dex.yaml
dex dev              # then open http://localhost:5173/example/
```

The sample deck is the [tour you can see online](https://arestivo.github.io/dex/example/). It shows every feature on its own slide, and its speaker notes (press `s`) explain how each slide is written. Open `decks/example/slides.md` next to it. Delete `decks/example/` when you no longer need it.

With an agent, open it in `~/talks` and ask, for example: *"Make a deck on HTTP caching for second-year students, about 20 slides, in decks/http-caching."*

## Writing a deck

A content folder holds one folder per deck:

```text
talks/
  decks/
    http/
      slides.md        the deck (its folder name is its URL: /http/)
      assets/          its images and files
  dex.yaml             folder settings: the default colour theme
  AGENTS.md            instructions for agents (written by dex init)
  .dex/cache/          rendered diagrams: commit it
  dist/                the built site
```

A deck is Markdown. Slides are separated by `---`, and each starts with its permanent id:

```markdown
---
title: HTTP
subtitle: Hypertext Transfer Protocol
---

::slide{#title layout=title}

---

::slide{#status-codes}

# Status codes

- 200 OK
- 404 Not Found

:::notes
Ask who has seen a 418.
:::
```

Beyond plain Markdown, decks have layouts, callouts, steps revealed one at a time, live HTML/CSS demos, TikZ diagrams, speaker notes and more. **`dex docs`** prints the complete reference, which is also [online](https://arestivo.github.io/dex/authoring/), and the sample deck shows each feature.

## Layouts

A layout decides where a slide's content goes. A slide picks one with `::slide{#id layout=<name>}`, or gets `default`. Its heading fills the `title` slot by itself; `::slot{name=left}` starts the content of another slot, and the text before the first `::slot` goes to the default slot.

| Layout | Slots | Use it for |
| --- | --- | --- |
| [**`default`**](https://arestivo.github.io/dex/example/#presenting)<br><img src="docs/images/layouts/default.svg" width="240" alt="default: a title bar and a body"> | `title`, default | most slides: a heading and text, lists, code, tables or images |
| [**`two-columns`**](https://arestivo.github.io/dex/example/#layouts)<br><img src="docs/images/layouts/two-columns.svg" width="240" alt="two-columns: a title, an optional intro, and left and right columns"> | `title`, default (optional intro), `left`, `right` | comparing two things, or an explanation next to its example |
| [**`center`**](https://arestivo.github.io/dex/example/#your-turn)<br><img src="docs/images/layouts/center.svg" width="240" alt="center: a title and content, centred on the slide"> | `title`, default | one thing to show: a large diagram, a key statement, an image |
| [**`section`**](https://arestivo.github.io/dex/example/#writing)<br><img src="docs/images/layouts/section.svg" width="240" alt="section: a chapter title with a short line under it, on the accent background"> | `title`, default | opening each part of a deck; `::toc` lists these slides |
| [**`title`**](https://arestivo.github.io/dex/example/#title)<br><img src="docs/images/layouts/title.svg" width="240" alt="title: title, subtitle, body and footer, on the accent background"> | `title`, `subtitle`, default, `footer` | the first slide; empty slots show the deck's title, subtitle and author |

`dex docs layouts` lists the layouts with their usage notes (also [online](https://arestivo.github.io/dex/layouts/)). Each name above links to a slide of the live tour that uses it.

**Need another one? Ask your agent.** Layouts are plain files, so agents create them too: say *"make a layout with a large image on the left and its caption on the right"*. The `author-layout` skill that `dex init` installs tells it how. A layout is a folder with an HTML template that places `<slot>`s, and optional CSS that only applies to that layout's slides. `dex new layout <name>` creates one for the whole content folder, and `dex new layout <name> --deck <slug>` one that only that deck can use.

## Presenting

Run `dex dev` and open the deck, or open the built site. Press `?` for the shortcuts:

| Key | Action |
| --- | --- |
| `→` `↓` `Space` `PageDown` `n` | next step of the slide, then next slide |
| `←` `↑` `Shift+Space` `PageUp` `p` | hide the last shown step, then previous slide |
| `Home` / `End` | first / last slide |
| `d` | toggle light/dark mode |
| `f` | fullscreen on or off |
| `b` or `.` | blank the audience's screen in the slides' background colour, or bring the slide back (also `Esc`); from the presenter window it blanks the deck window |
| `Ctrl+F` (`Cmd+F`) | search every slide (highlights matches as you type) |
| `F3` / `Shift+F3`, or `Enter` / `Shift+Enter` in the field | next / previous match |
| `Esc` | close the search |
| `s` | open the presenter window (current and next slides, speaker notes, timer); both windows stay on the same slide and step |
| `?` or `h` | list the shortcuts of the window you're in |

Swipe left/right on touch screens. The 🔗 button copies a link to the current slide.

### Presenter view

Put the deck window on the projector and press `s`. A second window opens, for you only:

<img src="docs/images/presenter.png" alt="The presenter window: the current slide with its remaining steps shown faintly, the next slide, the speaker notes, and a bar with the position (slide 10 of 14, step 2 of 4), a timer with Pause and Reset, and the clock.">

- **the current slide**, with the steps still to come shown faintly, so you know what's next;
- **the next slide**, as the audience will first see it;
- **your speaker notes**;
- **where you are** (slide and step), **a timer** that starts when you first move, with Pause and Reset, and **the clock**.

Both windows stay on the same slide and step, and every key works in either, so you can drive the talk from the presenter window. `b` there blanks the projector, and the presenter window says so until you bring the slide back. Try it on the [live tour](https://arestivo.github.io/dex/example/#presenting).

**Speaker notes are private.** `dex dev` shows them, but `dex build` leaves them out unless you publish them (`publishNotes: true` in a deck or in `dex.yaml`, or `dex build --publish-notes`). Without them, the presenter window of a built site still works, and says the notes aren't published.

## Checking

```sh
dex check                      # every deck: errors and warnings, with file, line and how to fix
dex check <deck>...            # only these decks
dex fit                        # slides whose content overflows (needs Chromium)
dex fit <deck>...              # only these decks
dex shot <deck>                # images of every slide, light and dark, in .dex/shots/<deck>/
dex shot <deck> <slide-id>...  # images of some slides
```

`<deck>` is the deck's folder name in `decks/` (also its URL: `decks/http/` is `/http/`), and `<slide-id>` a slide's id, from its `::slide{#id}` line. For example, `dex shot http status-codes`.

## Publishing

```sh
dex build            # the site in ./dist (or --dist ~/www/slides)
dex preview          # serve dist/ like a plain web server
```

Copy `dist/` to any web server, at any path: all links are relative. The built site has an index page listing your decks. Commit `.dex/cache/` with your decks: it holds the rendered diagrams, so other machines build without TeX. Renderings of old versions of a diagram stay there until you run `dex prune`, which deletes the ones no deck uses (`dex prune --dry-run` lists them first).

## Making it yours

- **Colours.** `dex docs themes` lists the colour themes (also [online](https://arestivo.github.io/dex/themes/)). Set the folder's default in `dex.yaml` (`theme: forest`, or `dex init --theme forest`), or one deck's with `theme:` in its front matter. `dex new theme <name>` makes your own.
- **Layouts.** See [Layouts](#layouts): `dex new layout <name>` makes one for the whole folder, `--deck <slug>` for one deck.
- **Updating Dex.** After `npm update -g dex-slides`, run `dex init` again in your folder. It refreshes the agent instructions and skills, and leaves your decks, your `dex.yaml` and your own notes in `AGENTS.md` alone.

## Coming from remark.js

Ask your agent to migrate a deck: the `migrate-remark-deck` skill, installed by `dex init`, tells it how. It maps remark's `???` notes, `--` increments, `.class[…]` and layouts to Dex, and reports anything that needs your judgement.

## Requirements

What you need depends on what you do:

| To… | You need |
| --- | --- |
| build, preview and check decks (including decks whose diagrams are already in `.dex/cache/`) | Node.js ≥ 24 |
| run `dex fit` or `dex shot` | Chromium (found on `PATH`, or set `CHROMIUM_PATH`) |
| draw **new or changed** TikZ diagrams | XeLaTeX and dvisvgm, with the TeX packages `standalone`, `pgf`, `fontspec` and `fira` (`pgfplots` for charts) |

Readers of the built site need nothing: diagrams are plain SVG, and the Fira fonts are bundled. [Install](#install) has the commands for each system.

`dex doctor` checks all of the above (Node.js, Chromium, the TeX programs and packages) and says how to install what is missing. `dex check` also tells you when a diagram needs rendering and TeX is missing or incomplete.

## Working on Dex

This repository is only the engine. To change it, work from a clone, which runs the TypeScript sources directly:

```sh
git clone https://github.com/arestivo/dex.git && cd dex
nix develop          # Node, pnpm, Chromium and TeX; or install them yourself (see Install, plus pnpm)
pnpm install
alias dex="node $PWD/src/cli/main.ts"   # this clone's dex, instead of the installed one
```

[AGENTS.md](AGENTS.md) explains the engine's structure, commands, conventions, the OpenSpec workflow behind every change, and how releases are published. Inside the clone, `pnpm dev`, `pnpm check:decks` and `pnpm build` use the repository itself as a content folder (its `decks/` and `dist/` are git-ignored); `pnpm verify`, `pnpm test:e2e` and `pnpm test:package` (the npm package, installed in a temporary folder) run the checks.
