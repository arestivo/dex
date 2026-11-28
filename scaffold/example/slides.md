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

::slide{#slides-and-ids}

# Slides and ids

- Slides are separated by a line with only `---`.
- Each starts with `::slide{#an-id}`: the id is **permanent**.
- Every slide has its own link: this one is `#slides-and-ids`.
- Links between slides use ids: jump to [the steps](#steps).

:::notes
Ids key the links people share, so never rename one once a deck is published. Reword the heading instead.

The slide numbers in the corner are automatic.
:::

---

::slide{#layouts layout=two-columns}

# Layouts and slots

A layout decides where content goes. This slide uses `two-columns`.

::slot{name=left}

**Left slot**

- Starts at `::slot{name=left}`
- Runs until the next slot

::slot{name=right}

**Right slot**

- `dex docs layouts` lists the layouts
- `dex new layout` makes your own

:::notes
The heading goes to the layout's title slot by itself. The text before the first `::slot` goes to the default slot.
:::

---

::slide{#callouts}

# Callouts and classes

:::info
Callouts: `:::info`, `:::warning`, `:::error`, `:::success` and `:::example`.
:::

:::warning[Careful]
A label in brackets becomes the callout's title.
:::

Classes style a block or a :span[few words]{.accent}: `:::div{.columns}` puts blocks side by side, `.small` shrinks text.

:::notes
Classes come from a fixed set (`dex docs` lists them). Don't style single slides with your own CSS: make a layout instead.
:::

---

::slide{#code}

# Code

```ts
// Highlighted at build time: no script needed to read it.
export function greet(name: string): string {
  return `Hello, ${name}!`
}
```

:::notes
Fenced code blocks name their language after the fence. The highlighting follows the light and dark mode.
:::

---

::slide{#images layout=two-columns}

# Images

::slot{name=left}

Files a deck uses live in its own `assets/` folder.

```markdown
![Three slides](assets/stack.svg)
```

::slot{name=right}

![Three slides stacked like cards](assets/stack.svg)

:::notes
Always give images alt text. Paths are relative to the deck folder. Only files that slides use are published.
:::

---

::slide{#showing layout=section}

# Showing things

Steps, live demos, diagrams.

---

::slide{#steps}

# Steps

Press `→` to reveal one part at a time:

:::steps
- `:::steps` around a list reveals each item
- `:::step` around blocks reveals them together
- `:step[text]` reveals words in a line
:::

So who reveals the steps? :step[You do, with → and ←.]

:::notes
A slide opens with its steps hidden. They keep their space, so nothing moves as they appear. Print and `dex shot` show every step.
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

:::notes
A `:::demo` shows its HTML and CSS, and renders them in an isolated box: the demo's CSS can't touch the slide. `::demo-result` puts the result in another slot.
:::

---

::slide{#diagram layout=center}

# Diagrams

```tikz alt="Write leads to Check, which leads to Present; Check loops back to Write."
\begin{tikzpicture}[node distance=14mm, every node/.style={font=\Large}]
  \node[draw=DexBorder, fill=DexSurface, rounded corners=2mm, inner sep=6pt] (w) {Write};
  \node[draw=DexAccent, fill=DexAccentSoft, rounded corners=2mm, inner sep=6pt, right=of w] (c) {Check};
  \node[draw=DexBorder, fill=DexSurface, rounded corners=2mm, inner sep=6pt, right=of c] (p) {Present};
  \draw[-{Latex}, DexAccent, thick] (w) -- (c);
  \draw[-{Latex}, DexAccent, thick] (c) -- (p);
  \draw[-{Latex}, DexMuted, dashed] (c.south) -- ++(0,-6mm) -| (w.south);
\end{tikzpicture}
```

:::notes
TikZ diagrams are rendered when the site is built, in the slide colours (`DexAccent`, `DexSurface`…), once for light and once for dark mode. Press `d` to see the switch.

Rendered diagrams are cached in `.dex/cache/`: commit that folder, and building needs TeX only for new diagrams.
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
The presenter window and this one stay on the same slide: you can drive the talk from either.
:::

---

::slide{#your-turn layout=center}

# Make it yours

Delete `decks/example/` when you're done with it, and start your own deck in `decks/<name>/slides.md`.

`dex docs` is the full reference. Agents: read `AGENTS.md`.

:::notes
Working with an AI agent? Ask it to write or migrate a deck: `dex init` gave it the instructions and skills, and `dex check`, `dex fit` and `dex shot` let it check its own work.
:::
