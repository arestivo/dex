---
title: A tour of Dex
subtitle: Every feature, on one slide each
description: The sample deck dex init creates. Read it, present it, then delete it.
---

::slide{#title layout=title}

:::notes
This is the sample deck that `dex init` created. Its source is `decks/example/slides.md`: open it next to this window and compare.

Speaker notes like these never show on the slides. Press `s` to see them in the presenter window. They are left out of `dex build` unless you publish them.
:::

---

::slide{#contents layout=section}

# Contents

::toc

:::notes
`::toc` lists every slide whose layout is `section`, with links. This slide uses the `section` layout too, and is left out of its own list.
:::

---

::slide{#writing layout=section}

# Writing slides

Markdown, plus a few directives.

---

::slide{#slides-and-ids layout=two-columns}

# Slides and ids

::slot{name=left}

- Slides are separated by a line with only `---`.
- Each starts with `::slide{#an-id}`: the id is **permanent**.
- Every slide has its own link: this one is `#slides-and-ids`.
- Links between slides use ids: jump to [the steps](#steps).

::slot{name=right}

```markdown
---

::slide{#slides-and-ids}

# Slides and ids

Jump to [the steps](#steps).
```

:::notes
Ids key the links people share, so never rename one once a deck is published. Reword the heading instead.

From here on, the left of each slide shows a feature and the right shows the Markdown that makes it. The slide numbers in the corner are automatic.
:::

---

::slide{#layouts layout=two-columns}

# Layouts and slots

::slot{name=left}

A layout decides where content goes. This slide uses `two-columns`.

- `dex docs layouts` lists the layouts
- `dex new layout` makes your own

::slot{name=right}

```markdown
::slide{#layouts layout=two-columns}

# Layouts and slots

::slot{name=left}

Text for the left column.

::slot{name=right}

Text for the right column.
```

:::notes
The heading goes to the layout's title slot by itself. Each `::slot` starts a slot, which runs until the next one; text before the first `::slot` goes to the default slot.
:::

---

::slide{#callouts layout=two-columns}

# Callouts and classes

::slot{name=left}

:::info
Callouts: `:::info`, `:::warning`, `:::error`, `:::success` and `:::example`.
:::

:::warning[Careful]
A label in brackets becomes the title.
:::

Classes style a :span[few words]{.accent}, or a block.

::slot{name=right}

```markdown
:::info
Callouts: `:::info`, `:::warning`, …
:::

:::warning[Careful]
A label in brackets becomes the title.
:::

Classes style a :span[few words]{.accent},
or a block.
```

:::notes
Classes come from a fixed set (`dex docs` lists them): `:::div{.columns}` puts blocks side by side, `.small` shrinks text. Don't style single slides with your own CSS: make a layout instead.
:::

---

::slide{#code layout=two-columns}

# Code

::slot{name=left}

```ts
// Highlighted at build time.
export function greet(name: string) {
  return `Hello, ${name}!`
}
```

::slot{name=right}

````markdown
```ts
// Highlighted at build time.
export function greet(name: string) {
  return `Hello, ${name}!`
}
```
````

:::notes
Fenced code blocks name their language after the fence. The highlighting is done when the deck is built, so no script is needed to read it, and it follows the light and dark mode.

To show a fence inside a code block, as on the right, wrap it in a longer fence: four backticks around three.
:::

---

::slide{#images layout=two-columns}

# Images

::slot{name=left}

![Three stacked slides](assets/stack.svg)

::slot{name=right}

Files a deck uses live in its own `assets/` folder.

```markdown
![Three stacked slides](assets/stack.svg)
```

:::notes
Always give images alt text. Paths are relative to the deck folder. Only files that slides use are published.
:::

---

::slide{#showing layout=section}

# Showing things

Steps, live demos, diagrams.

---

::slide{#steps layout=two-columns}

# Steps

::slot{name=left}

Press `→` to reveal one part at a time:

:::steps
- each item of a list in `:::steps`
- a group of blocks in `:::step`
- words in a line, with `:step[…]`
:::

Who reveals them? :step[You do, with → and ←.]

::slot{name=right}

```markdown
:::steps
- each item of a list in `:::steps`
- a group of blocks in `:::step`
- words in a line, with `:step[…]`
:::

Who reveals them?
:step[You do, with → and ←.]
```

:::notes
A slide opens with its steps hidden. They keep their space, so nothing moves as they appear. `←` hides the last one shown. Print and `dex shot` show every step.
:::

---

::slide{#live-demo layout=two-columns}

# Live demos

::slot{name=left}

:::demo
```css
p {
  color: var(--color-accent);
  font-weight: 700;
}
```
```html
<p>Rendered from this code.</p>
```
:::

::slot{name=right}

::demo-result

````markdown
:::demo
```css
/* the CSS on the left */
```
```html
<!-- the HTML on the left -->
```
:::

::slot{name=right}

::demo-result
````

:::notes
A `:::demo` holds an `html` block and an optional `css` block. It shows them, and renders them in an isolated box: the demo's CSS can't touch the slide. The result goes right after the code, unless `::demo-result` puts it somewhere else, like the other slot here.
:::

---

::slide{#diagram layout=two-columns}

# Diagrams

::slot{name=left}

```tikz alt="Write leads to Check, which leads to Present; Check loops back to Write."
\begin{tikzpicture}[node distance=9mm, box/.style={draw=DexBorder,
    fill=DexSurface, rounded corners, inner sep=6pt, font=\Large}]
  \node[box] (w) {Write};
  \node[box, draw=DexAccent, below=of w] (c) {Check};
  \node[box, below=of c] (p) {Present};
  \draw[-{Latex}, DexAccent, thick] (w) -- (c);
  \draw[-{Latex}, DexAccent, thick] (c) -- (p);
  \draw[-{Latex}, DexMuted, dashed] (c.east) -- ++(8mm,0) |- (w.east);
\end{tikzpicture}
```

::slot{name=right}

::::div{.small}
````markdown
```tikz alt="Write leads to Check, …"
\begin{tikzpicture}[node distance=9mm,
    box/.style={draw=DexBorder,
    fill=DexSurface, rounded corners,
    inner sep=6pt, font=\Large}]
  \node[box] (w) {Write};
  \node[box, draw=DexAccent,
    below=of w] (c) {Check};
  \node[box, below=of c] (p) {Present};
  \draw[-{Latex}, DexAccent, thick]
    (w) -- (c);
  \draw[-{Latex}, DexAccent, thick]
    (c) -- (p);
  \draw[-{Latex}, DexMuted, dashed]
    (c.east) -- ++(8mm,0) |- (w.east);
\end{tikzpicture}
```
````
::::

:::notes
TikZ diagrams are rendered when the site is built, in the slide colours (`DexAccent`, `DexSurface`…), once for light and once for dark mode. Press `d` to see the switch. The `alt` text is required: it is what screen readers read.

Rendered diagrams are cached in `.dex/cache/`: commit that folder, and building needs TeX only for new diagrams. Old renderings stay there when a diagram changes: `dex prune` deletes the ones no deck uses.
:::

---

::slide{#presenting}

# Presenting

| Key | What it does |
| --- | --- |
| `→` `←` | next and previous step or slide |
| `s` | presenter window: notes, next slide, timer |
| `f` | fullscreen |
| `b` | blank the screen, and back |
| `d` | light or dark mode |
| `Ctrl+F` | search the slides |
| `?` | every shortcut |

:::notes
Press `s` now to open the presenter window. It shows this slide and the next one, these notes, the slide and step you're on, a timer and the clock. The timer starts when you first move, with Pause and Reset beside it.

On a slide with steps, the steps still to come show faintly there, and the next slide appears as the audience will first see it: try it on the Steps slide.

Both windows stay on the same slide and step, and every key works in either. Put this window on the projector and drive the talk from the other one: `b` there blanks this screen, and the presenter window says so until you bring the slide back.
:::

---

::slide{#agents layout=section}

# Working with agents

What an AI agent knows to do in a Dex folder.

:::notes
`dex init` writes an `AGENTS.md` and a set of skills into the content folder. Claude Code, Codex and other coding agents read them, so they know the format and the rules before they touch a deck.
:::

---

::slide{#what-agents-know}

# What agents know to do

| Ask for… | The agent… |
| --- | --- |
| a deck, or changes to one | writes the slides: permanent ids, your notes, steps only where they matter |
| a diagram | draws it in TikZ, in the slide colours, with alt text |
| a live example | writes a `:::demo`, so the result comes from the code shown |
| a new kind of slide | makes a layout: template, CSS and usage notes |
| other colours | picks a theme, or makes one that passes the contrast check |
| a remark.js deck | recreates it in Dex, and reports what needed judgement |

It learns all this from `AGENTS.md`, its skills and `dex docs`.

:::notes
Each row is backed by a skill that `dex init` installs: `author-deck` for writing, `author-layout` for layouts, `author-theme` for colours and `migrate-remark-deck` for remark.js decks. `AGENTS.md` holds the rules they share, such as never renaming a published slide id and keeping speaker notes private.

Agents only change a deck's theme when you ask: the colours are your choice.
:::

---

::slide{#agent-loop}

# How agents check their work

1. `dex check`: every mistake, with its file, line and how to fix it.
2. `dex fit`: slides that overflow, measured in a real browser.
3. `dex shot`: pictures of the slides, light and dark, that it looks at.
4. A report of its judgement calls: splits, new ids, dropped content.

A deck that doesn't check doesn't build.

:::notes
These are the steps an agent must finish before it says it is done. Because `dex check` explains how to fix each problem, the agent can fix its own mistakes, and you review the result instead of the process.
:::

---

::slide{#your-turn layout=center}

# Make it yours

Delete `decks/example/` when you're done with it, and start your own deck in `decks/<name>/slides.md`.

`dex docs` is the full reference. Agents: read `AGENTS.md`.

:::notes
Working with an AI agent? Ask it to write or migrate a deck: `dex init` gave it the instructions and skills, and `dex check`, `dex fit` and `dex shot` let it check its own work.
:::
