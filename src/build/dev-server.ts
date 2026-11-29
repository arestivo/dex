/**
 * `dex dev`'s pages: the index, each deck compiled on request (or its error
 * page), the deck's files, and the diagram renderings of the decks served so
 * far. Anything else falls through to Vite (the viewer code and styles).
 */
import { createReadStream, existsSync, statSync } from 'node:fs'
import type { ServerResponse } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import type { ViteDevServer } from 'vite'
import { CLIENT_ENTRY } from '../core/config.ts'
import { type Diagnostic, DiagnosticBag, hasErrors, sortDiagnostics } from '../core/diagnostics.ts'
import { DIAGRAMS_DIR } from '../core/diagrams/figure.ts'
import type { DiagramRenderer } from '../core/diagrams/render.ts'
import { IDENTIFIER_PATTERN } from '../core/model.ts'
import type { PageAssets } from '../core/render/html.ts'
import { renderDeckPage, renderErrorPage, renderIndexPage } from '../core/render/pages.ts'
import {
  compileDeckAt,
  compileWorkspace,
  type DeckLocation,
  findDecks,
  loadDeckLayouts,
  loadThemeContext,
  loadWorkspaceLayouts,
  type ResolvedWorkspace,
} from '../core/workspace.ts'

export interface DevContext {
  readonly server: ViteDevServer
  readonly workspace: ResolvedWorkspace
  readonly siteTitle: string
  readonly renderer: DiagramRenderer
  /** The diagram files of the decks served so far, by file name. */
  readonly diagrams: Map<string, string>
  readonly report: (diagnostics: readonly Diagnostic[]) => void
}

const CONTENT_TYPES: Record<string, string> = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.json': 'application/json',
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.zip': 'application/zip',
}

const DEV_ASSETS: PageAssets = { scripts: [`/${CLIENT_ENTRY}`], styles: [] }

/** Answers `url`, or returns false to let Vite handle it. */
export async function handleDevRequest(
  context: DevContext,
  url: string,
  res: ServerResponse,
): Promise<boolean> {
  const path = decodeURIComponent(new URL(url, 'http://localhost').pathname)
  const html = async (body: string, status = 200): Promise<true> => {
    res.statusCode = status
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.end(await context.server.transformIndexHtml(path, body))
    return true
  }

  if (path === '/' || path === '/index.html') return html(await indexPage(context))
  if (path.startsWith(`/${DIAGRAMS_DIR}/`)) {
    serveDiagram(context, path.slice(DIAGRAMS_DIR.length + 2), res)
    return true
  }

  const [, slug, ...rest] = path.split('/')
  if (slug === undefined || !IDENTIFIER_PATTERN.test(slug)) return false
  const location = findDecks(context.workspace, new DiagnosticBag()).find(
    (deck) => deck.slug === slug,
  )
  if (location === undefined) return false

  if (rest.length === 0) {
    res.statusCode = 301
    res.setHeader('Location', `/${slug}/`)
    res.end()
    return true
  }
  const file = rest.join('/')
  if (file === '' || file === 'index.html') {
    const page = await deckPage(context, location)
    return html(page.body, page.status)
  }
  return serveDeckFile(location, rest, res)
}

async function indexPage(context: DevContext): Promise<string> {
  const result = await compileWorkspace(context.workspace)
  context.report(result.diagnostics)
  return renderIndexPage(result.decks, DEV_ASSETS, {
    title: context.siteTitle,
    deckHref: (slug) => `/${slug}/`,
    theme: result.theme,
  })
}

/** The deck, compiled now, or its error page. */
async function deckPage(
  context: DevContext,
  location: DeckLocation,
): Promise<{ body: string; status: number }> {
  const { workspace } = context
  const base = loadWorkspaceLayouts(workspace)
  const own = loadDeckLayouts(workspace, location, base.layouts)
  const themes = loadThemeContext(workspace)
  const { deck, diagnostics } = await compileDeckAt(location, own.layouts, context.renderer, themes)
  const all = [
    ...base.diagnostics.items,
    ...own.diagnostics.items,
    ...themes.diagnostics.items,
    ...diagnostics.items,
  ]
  context.report(all)
  if (deck === undefined || hasErrors(all)) {
    const body = renderErrorPage(sortDiagnostics(all), DEV_ASSETS, themes.choice.fallback)
    return { body, status: 500 }
  }
  for (const [name, svg] of deck.diagrams) context.diagrams.set(name, svg)
  // The dev server always shows the notes: they stay on this machine.
  return { body: renderDeckPage(deck, DEV_ASSETS, { includeNotes: true }), status: 200 }
}

function serveDiagram(context: DevContext, name: string, res: ServerResponse): void {
  const svg = context.diagrams.get(name)
  res.statusCode = svg === undefined ? 404 : 200
  res.setHeader('Content-Type', svg === undefined ? 'text/plain; charset=utf-8' : 'image/svg+xml')
  res.end(svg ?? 'Unknown diagram: reload the deck page.')
}

/** A file in the deck's folder, never outside it. */
function serveDeckFile(location: DeckLocation, parts: string[], res: ServerResponse): boolean {
  const file = resolve(location.dir, ...parts)
  if (!file.startsWith(location.dir + sep) || !existsSync(file) || !statSync(file).isFile())
    return false
  res.setHeader(
    'Content-Type',
    CONTENT_TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
  )
  createReadStream(file).pipe(res)
  return true
}
