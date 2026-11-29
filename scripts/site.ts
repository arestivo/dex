/**
 * Builds Dex's documentation website into a folder, next to the sample deck
 * the Pages workflow builds there (`example/`). Nothing is written twice: the
 * home page is README.md, and the reference pages are exactly what `dex docs`
 * prints (for a new content folder), so the site can't drift from what agents
 * read in the terminal. Repository links are rewritten to site pages, and the
 * build fails on a broken link between pages.
 *
 *   node scripts/site.ts <out-dir>
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, posix } from 'node:path'
import GithubSlugger from 'github-slugger'
import type { Element, ElementContent, Root as HastRoot } from 'hast'
import { raw } from 'hast-util-raw'
import { toHtml } from 'hast-util-to-html'
import { toString as hastText } from 'hast-util-to-string'
import type { Code, Root as MdRoot } from 'mdast'
import { toHast } from 'mdast-util-to-hast'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { SKIP, visit } from 'unist-util-visit'
import { DOC_TOPICS } from '../src/cli/docs.ts'
import { engineVersion } from '../src/cli/version.ts'
import { contentLocations, ENGINE_ROOT } from '../src/core/config.ts'
import { prepareHighlighter } from '../src/core/markdown/highlight.ts'

const REPOSITORY = 'https://github.com/arestivo/dex'
const SITE_URL = 'https://arestivo.github.io/dex/'
const ASSETS = '_site'
const TOUR = 'example/'

interface PageSource {
  /** Folder of the page in the site ('' for the home page). */
  readonly slug: string
  /** Its name in the navigation. */
  readonly label: string
  readonly title: string
  readonly description: string
  readonly markdown: string
  /** A note above the page. */
  readonly note?: string
}

/** Repository files that are pages of the site. */
const PAGE_OF_FILE: Readonly<Record<string, string>> = {
  'README.md': '',
  'docs/authoring.md': 'authoring/',
  'docs/layouts.md': 'layouts/',
  'docs/themes.md': 'themes/',
}

function sources(): PageSource[] {
  // The reference as `dex docs` prints it for a new, empty content folder.
  const folder = mkdtempSync(join(tmpdir(), 'dex-site-'))
  try {
    const content = contentLocations({ folder })
    const topic = (name: keyof typeof DOC_TOPICS) => DOC_TOPICS[name].render(content)
    return [
      {
        slug: '',
        label: 'Overview',
        title: 'Dex: Markdown slide decks, built to work with AI agents',
        description:
          'Dex turns Markdown into slide decks with permanent, deep-linkable slides. Install it, write a deck, present it, publish it.',
        markdown: readFileSync(join(ENGINE_ROOT, 'README.md'), 'utf8'),
      },
      {
        slug: 'authoring',
        label: 'Writing decks',
        title: 'Writing decks · Dex',
        description: 'The complete reference for the Dex deck format.',
        markdown: topic('authoring'),
        note: 'This page is what <code>dex docs</code> prints.',
      },
      {
        slug: 'layouts',
        label: 'Layouts',
        title: 'Layouts · Dex',
        description: 'The built-in Dex layouts, and how to make your own.',
        markdown: topic('layouts'),
        note: 'This page is what <code>dex docs layouts</code> prints in a new content folder. Run it in yours to also see your own layouts.',
      },
      {
        slug: 'themes',
        label: 'Themes',
        title: 'Themes · Dex',
        description: 'The built-in Dex colour themes, and how to make your own.',
        markdown: topic('themes'),
        note: 'This page is what <code>dex docs themes</code> prints in a new content folder. Run it in yours to also see your own themes.',
      },
    ]
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}

interface Heading {
  readonly depth: number
  readonly id: string
  readonly text: string
}

interface RenderedPage {
  readonly source: PageSource
  readonly html: string
  readonly headings: Heading[]
  readonly ids: Set<string>
  readonly links: string[]
}

/** `../` for a page in a folder, '' for the home page. */
const upFrom = (slug: string) => (slug === '' ? '' : '../')

/** Where a link of the repository's Markdown points on the site. */
export function rewriteUrl(url: string, up: string): string {
  if (url.startsWith(SITE_URL)) return up + url.slice(SITE_URL.length) || './'
  if (/^([a-z]+:|\/\/|#)/i.test(url)) return url
  const [path = '', hash] = url.split('#')
  const anchor = hash === undefined ? '' : `#${hash}`
  const page = PAGE_OF_FILE[path]
  if (page !== undefined) return (up + page || './') + anchor
  if (path.startsWith('docs/images/')) {
    return `${up}${ASSETS}/images/${path.slice('docs/images/'.length)}`
  }
  return `${REPOSITORY}/blob/main/${path}${anchor}`
}

function render(source: PageSource, highlight: Awaited<ReturnType<typeof prepareHighlighter>>) {
  const up = upFrom(source.slug)
  const tree = unified().use(remarkParse).use(remarkGfm).parse(source.markdown) as MdRoot
  const hast = raw(
    toHast(tree, {
      allowDangerousHtml: true,
      handlers: { code: (_state, node: Code) => highlight.highlight(node.value, node.lang) },
    }) as HastRoot,
  ) as HastRoot

  const slugger = new GithubSlugger()
  const headings: Heading[] = []
  const ids = new Set<string>()
  const links: string[] = []
  visit(hast, 'element', (node: Element, _index, parent) => {
    const level = /^h([1-6])$/.exec(node.tagName)?.[1]
    if (level !== undefined) {
      const text = hastText(node).trim()
      const id = slugger.slug(text)
      node.properties.id = id
      ids.add(id)
      headings.push({ depth: Number(level), id, text })
      if (level !== '1') {
        node.children.push({
          type: 'element',
          tagName: 'a',
          properties: { className: ['anchor'], href: `#${id}`, ariaLabel: `Link to ${text}` },
          children: [{ type: 'text', value: '#' }],
        })
      }
    }
    for (const attribute of ['href', 'src'] as const) {
      const value = node.properties[attribute]
      if (typeof value === 'string') {
        node.properties[attribute] = rewriteUrl(value, up)
        links.push(node.properties[attribute] as string)
      }
    }
    const srcSet = node.properties.srcSet
    if (typeof srcSet === 'string' || Array.isArray(srcSet)) {
      const entries = typeof srcSet === 'string' ? srcSet.split(',') : srcSet
      node.properties.srcSet = entries
        .map((entry) => {
          const [url = '', ...rest] = String(entry).trim().split(/\s+/)
          const rewritten = rewriteUrl(url, up)
          links.push(rewritten)
          return [rewritten, ...rest].join(' ')
        })
        .join(', ')
    }
    // Colour values in inline code (the themes table) get a swatch.
    if (node.tagName === 'code' && parent?.type === 'element' && parent.tagName !== 'pre') {
      const text = hastText(node)
      if (/^#[0-9a-f]{6}$/i.test(text)) {
        const swatch: ElementContent = {
          type: 'element',
          tagName: 'span',
          properties: { className: ['swatch'], style: `background:${text}`, ariaHidden: 'true' },
          children: [],
        }
        node.children.unshift(swatch)
      }
    }
    return undefined
  })
  // Each built-in layout's section shows its wireframe (the README's pictures).
  if (source.slug === 'layouts') {
    visit(hast, 'element', (node: Element, index, parent) => {
      const name = /^(\S+) \(built-in\)$/.exec(
        node.tagName === 'h2' ? hastText(node).replace(/#$/, '').trim() : '',
      )?.[1]
      if (name === undefined || parent === undefined || index === undefined) return undefined
      if (!existsSync(join(ENGINE_ROOT, 'docs', 'images', 'layouts', `${name}.svg`)))
        return undefined
      const src = `${up}${ASSETS}/images/layouts/${name}.svg`
      links.push(src)
      parent.children.splice(index + 1, 0, {
        type: 'element',
        tagName: 'p',
        properties: { className: ['wireframe'] },
        children: [
          {
            type: 'element',
            tagName: 'img',
            properties: { src, alt: `The ${name} layout and its slots`, width: 320, height: 180 },
            children: [],
          },
        ],
      })
      return [SKIP, index + 2]
    })
  }
  // Wide tables scroll on their own instead of the page.
  visit(hast, 'element', (node: Element, index, parent) => {
    if (node.tagName !== 'table' || parent === undefined || index === undefined) return undefined
    parent.children[index] = {
      type: 'element',
      tagName: 'div',
      properties: { className: ['table-wrap'] },
      children: [node],
    }
    return [SKIP, index + 1]
  })
  return { source, html: toHtml(hast), headings, ids, links }
}

function layout(page: RenderedPage, pages: readonly RenderedPage[]): string {
  const { source } = page
  const up = upFrom(source.slug)
  const home = up || './'
  const href = (slug: string) => (slug === '' ? home : `${up}${slug}/`)
  const navigation = pages
    .map(({ source: other }) => {
      const current = other.slug === source.slug ? ' aria-current="page"' : ''
      return `<a href="${href(other.slug)}"${current}>${other.label}</a>`
    })
    .join('')
  const contents = page.headings
    .filter((heading) => heading.depth === 2)
    .map((heading) => `<li><a href="#${heading.id}">${escapeHtml(heading.text)}</a></li>`)
    .join('')
  const sidebar = pages
    .map(({ source: other }) => {
      const current = other.slug === source.slug
      const list = current && contents !== '' ? `<ol>${contents}</ol>` : ''
      return `<li${current ? ' class="current"' : ''}><a href="${href(other.slug)}"${current ? ' aria-current="page"' : ''}>${other.label}</a>${list}</li>`
    })
    .join('')
  const note = source.note === undefined ? '' : `<p class="page-note">${source.note}</p>`
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(source.title)}</title>
<meta name="description" content="${escapeHtml(source.description)}">
<link rel="icon" href="${up}${ASSETS}/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${up}${ASSETS}/site.css">
</head>
<body class="page-${source.slug || 'home'}">
<header class="topbar">
  <a class="brand" href="${home}">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="${up}${ASSETS}/images/logo-dark.svg">
      <img src="${up}${ASSETS}/images/logo.svg" alt="Dex" width="96" height="35">
    </picture>
  </a>
  <nav class="topbar__nav" aria-label="Pages">${navigation}</nav>
  <div class="topbar__end">
    <a class="button" href="${up}${TOUR}">Take the tour</a>
    <a class="topbar__link" href="${REPOSITORY}">GitHub</a>
  </div>
</header>
<div class="shell">
  <aside class="sidebar"><nav aria-label="Documentation"><ol>${sidebar}</ol></nav></aside>
  <main class="content">${note}${page.html}</main>
</div>
<footer class="footer">
  Dex ${escapeHtml(engineVersion())} · <a href="https://www.npmjs.com/package/dex-slides">npm</a> ·
  <a href="${REPOSITORY}">GitHub</a> · MIT licence
</footer>
</body>
</html>
`
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Every link between pages, and every image, must lead somewhere. */
function brokenLinks(pages: readonly RenderedPage[], out: string): string[] {
  const idsOf = new Map(pages.map((page) => [page.source.slug, page.ids]))
  const broken: string[] = []
  for (const page of pages) {
    const base = page.source.slug === '' ? '' : `${page.source.slug}/`
    for (const link of page.links) {
      if (/^([a-z]+:|\/\/)/i.test(link)) continue
      const [path = '', hash] = link.split('#')
      const target = posix.normalize(posix.join(base, path || '.')).replace(/^\.$/, '')
      if (target.startsWith(TOUR) || `${target}/` === TOUR) continue
      const slug = target.replace(/\/$/, '')
      const ids = idsOf.get(slug)
      if (ids === undefined) {
        if (!existsSync(join(out, target))) broken.push(`${page.source.slug || 'home'}: ${link}`)
      } else if (hash !== undefined && !ids.has(hash)) {
        broken.push(`${page.source.slug || 'home'}: ${link} (no such heading)`)
      }
    }
  }
  return broken
}

function copyAssets(out: string): void {
  const assets = join(out, ASSETS)
  mkdirSync(join(assets, 'images', 'layouts'), { recursive: true })
  mkdirSync(join(assets, 'fonts'), { recursive: true })
  copyFileSync(join(ENGINE_ROOT, 'scripts', 'site.css'), join(assets, 'site.css'))
  for (const image of [
    'logo.svg',
    'logo-dark.svg',
    'presenter.png',
    ...['center', 'default', 'section', 'title', 'two-columns'].map(
      (name) => `layouts/${name}.svg`,
    ),
  ]) {
    copyFileSync(join(ENGINE_ROOT, 'docs', 'images', image), join(assets, 'images', image))
  }
  // The logo's cards alone, as the icon: the wordmark falls outside this view box.
  const logo = readFileSync(join(ENGINE_ROOT, 'docs', 'images', 'logo.svg'), 'utf8')
  writeFileSync(
    join(assets, 'favicon.svg'),
    logo.replace(/viewBox="[^"]*" width="\d+" height="\d+"/, 'viewBox="470 140 420 440"'),
  )
  const fonts = [
    ['fira-sans', 'fira-sans-latin-400-normal.woff2'],
    ['fira-sans', 'fira-sans-latin-600-normal.woff2'],
    ['fira-sans', 'fira-sans-latin-700-normal.woff2'],
    ['fira-mono', 'fira-mono-latin-400-normal.woff2'],
  ] as const
  for (const [family, file] of fonts) {
    copyFileSync(
      join(ENGINE_ROOT, 'node_modules', '@fontsource', family, 'files', file),
      join(assets, 'fonts', file),
    )
  }
}

export async function buildSite(out: string): Promise<string[]> {
  const list = sources()
  const highlight = await prepareHighlighter(
    list.map((page) => unified().use(remarkParse).use(remarkGfm).parse(page.markdown) as MdRoot),
  )
  const pages = list.map((source) => render(source, highlight))
  copyAssets(out)
  for (const page of pages) {
    const file = join(out, page.source.slug, 'index.html')
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, layout(page, pages))
  }
  return brokenLinks(pages, out)
}

if (import.meta.main) {
  const out = process.argv[2]
  if (out === undefined) {
    console.error('Usage: node scripts/site.ts <out-dir>')
    process.exitCode = 1
  } else {
    const broken = await buildSite(out)
    if (broken.length > 0) {
      console.error(`Broken links:\n${broken.map((link) => `  ${link}`).join('\n')}`)
      process.exitCode = 1
    } else {
      console.log(`Documentation site written to ${out}.`)
    }
  }
}
