/**
 * The files of a built site, next to the client bundle: the index, one page
 * per deck, the assets its slides (and published notes) use, and the diagram
 * renderings, named by content so decks share identical ones.
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { DIAGRAMS_DIR } from '../core/diagrams/figure.ts'
import type { PageAssets } from '../core/render/html.ts'
import { renderDeckPage, renderIndexPage } from '../core/render/pages.ts'
import type { WorkspaceResult } from '../core/workspace.ts'

export interface SiteFile {
  /** Path in the output folder. */
  readonly fileName: string
  readonly source: string | Uint8Array
}

export interface SiteOptions {
  readonly siteTitle: string
  /** The client bundle, as a page at `prefix` (`''` or `'../'`) refers to it. */
  readonly assets: (prefix: string) => PageAssets
  /** `dex build --publish-notes`. */
  readonly publishNotes: boolean
  /** dex.yaml's `publishNotes`, when set. */
  readonly folderPublishesNotes: boolean | undefined
  readonly decksDir: string
}

export interface Site {
  readonly files: readonly SiteFile[]
  /** Decks whose speaker notes were published. */
  readonly published: readonly string[]
}

export async function siteFiles(built: WorkspaceResult, options: SiteOptions): Promise<Site> {
  const files: SiteFile[] = [
    {
      fileName: 'index.html',
      source: renderIndexPage(built.decks, options.assets(''), {
        title: options.siteTitle,
        deckHref: (slug) => `${slug}/`,
        theme: built.theme,
      }),
    },
  ]
  const published: string[] = []
  const diagrams = new Map<string, string>()

  for (const deck of built.decks) {
    for (const [name, svg] of deck.diagrams) diagrams.set(name, svg)
    // Speaker notes are private unless published: the build flag, then the
    // deck's front matter, then dex.yaml.
    const includeNotes =
      options.publishNotes || (deck.meta.publishNotes ?? options.folderPublishesNotes ?? false)
    if (includeNotes && deck.slides.some((slide) => slide.notes !== undefined)) {
      published.push(deck.slug)
    }
    files.push({
      fileName: `${deck.slug}/index.html`,
      source: renderDeckPage(deck, options.assets('../'), { includeNotes }),
    })
    for (const asset of includeNotes ? [...deck.assets, ...deck.noteAssets] : deck.assets) {
      files.push({
        fileName: `${deck.slug}/${asset}`,
        source: await readFile(join(options.decksDir, deck.slug, asset)),
      })
    }
  }
  for (const [name, svg] of diagrams) {
    files.push({ fileName: `${DIAGRAMS_DIR}/${name}`, source: svg })
  }
  return { files, published }
}
