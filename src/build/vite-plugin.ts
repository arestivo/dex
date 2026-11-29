/**
 * Vite integration. One pipeline for dev and build. Vite's root is the
 * engine (viewer code, styles, layouts); decks are read from, and the site
 * written to, the content locations given in the options.
 *
 * - `virtual:layouts.css`: scoped CSS of every layout: built-in, local and
 *   each deck's own.
 * - `virtual:themes.css`: every colour theme, scoped to `:root[data-theme]`.
 * - dev: serves the index, deck pages and deck files (dev-server.ts);
 *   reloads on changes (changes.ts).
 * - build: validates every deck, then emits the index, one page per deck
 *   and only the assets that slides reference, next to the client bundle
 *   (emit.ts).
 */
import { dirname, join, resolve } from 'node:path'
import type { Plugin, ResolvedConfig } from 'vite'
import {
  CLIENT_ENTRY,
  type ContentLocations,
  ENGINE_ROOT,
  LAYOUTS_DIR,
  SETTINGS_FILE,
} from '../core/config.ts'
import {
  type Diagnostic,
  formatDiagnostic,
  hasErrors,
  sortDiagnostics,
} from '../core/diagnostics.ts'
import { layoutsCss, STYLE_FILE } from '../core/layouts/load.ts'
import type { PageAssets } from '../core/render/html.ts'
import { themesCss } from '../core/themes/load.ts'
import {
  compileWorkspace,
  loadSettings,
  loadSiteLayouts,
  loadWorkspaceThemes,
  type ResolvedWorkspace,
  resolveOptions,
  texRendererFor,
  type WorkspaceResult,
} from '../core/workspace.ts'
import { classifyChange } from './changes.ts'
import { type DevContext, handleDevRequest } from './dev-server.ts'
import { siteFiles } from './emit.ts'

export interface DexPluginOptions {
  /** Where the decks are and where the site is built. */
  readonly content: ContentLocations
  /** Title of the site index page. */
  readonly siteTitle?: string
  /** Layouts folder (default: the engine's `layouts/`). */
  readonly layoutsDir?: string
  /** `dex build --publish-notes`: publish every deck's speaker notes in this build. */
  readonly publishNotes?: boolean
}

const VIRTUAL_CSS = 'virtual:layouts.css'
const RESOLVED_CSS = `\0${VIRTUAL_CSS}`
const VIRTUAL_THEMES = 'virtual:themes.css'
const RESOLVED_THEMES = `\0${VIRTUAL_THEMES}`
const APP_DIR = '_app'

export function dex(options: DexPluginOptions): Plugin {
  const siteTitle = options.siteTitle ?? 'Slides'
  const { content } = options
  const workspace: ResolvedWorkspace = resolveOptions({
    root: content.root,
    decksDir: content.decksDir,
    layoutsDir: options.layoutsDir ?? LAYOUTS_DIR,
  })
  let config: ResolvedConfig
  /** Renders tikz blocks for the dev server (cached in the content folder). */
  const diagramRenderer = texRendererFor(workspace)
  /** Compiled in buildStart, emitted in generateBundle. */
  let built: WorkspaceResult | undefined
  /** Dev: the diagram files of the decks served so far, by file name. */
  const devDiagrams = new Map<string, string>()

  const report = (diagnostics: readonly Diagnostic[]): void => {
    for (const d of sortDiagnostics(diagnostics)) {
      const line = formatDiagnostic(d)
      if (d.severity === 'error') config.logger.error(line)
      else config.logger.warn(line)
    }
  }

  return {
    name: 'dex',

    config() {
      return {
        root: ENGINE_ROOT,
        appType: 'custom',
        base: './',
        build: {
          outDir: content.outDir,
          // The output folder is dedicated to the site, even when it is
          // outside the engine root (where Vite would refuse to empty it).
          emptyOutDir: true,
          assetsDir: APP_DIR,
          rolldownOptions: { input: { app: join(ENGINE_ROOT, CLIENT_ENTRY) } },
        },
      }
    },

    configResolved(resolved) {
      config = resolved
    },

    resolveId(id) {
      if (id === VIRTUAL_CSS) return RESOLVED_CSS
      return id === VIRTUAL_THEMES ? RESOLVED_THEMES : undefined
    },

    load(id) {
      if (id === RESOLVED_THEMES) {
        const { themes, diagnostics } = loadWorkspaceThemes(workspace)
        report(diagnostics.items)
        for (const theme of themes.values()) {
          this.addWatchFile(resolve(workspace.root, theme.file))
        }
        return themesCss(themes.values())
      }
      if (id !== RESOLVED_CSS) return undefined
      const { layouts, diagnostics } = loadSiteLayouts(workspace)
      report(diagnostics.items)
      for (const layout of layouts) {
        this.addWatchFile(join(dirname(resolve(workspace.root, layout.file)), STYLE_FILE))
      }
      return layoutsCss(layouts)
    },

    hotUpdate({ file }) {
      const kind = classifyChange(workspace, file)
      if (kind === undefined) return undefined
      const graph = this.environment.moduleGraph
      const css = graph.getModuleById(kind.startsWith('theme') ? RESOLVED_THEMES : RESOLVED_CSS)
      if (kind === 'theme-css' || kind === 'layout-css') return css ? [css] : []
      // The set of themes or layouts may have changed: rebuild their CSS on reload.
      if (css && kind !== 'decks') graph.invalidateModule(css)
      this.environment.hot.send({ type: 'full-reload' })
      return []
    },

    configureServer(server) {
      // Decks and local layouts usually live outside the engine root, which is
      // all Vite watches by default.
      server.watcher.add([
        workspace.decksDir,
        workspace.localLayoutsDir,
        workspace.localThemesDir,
        join(workspace.root, SETTINGS_FILE),
      ])
      return () => {
        server.middlewares.use((req, res, next) => {
          handleDevRequest(devContext(server), req.url ?? '/', res).then(
            (handled) => handled || next(),
            (error: unknown) => next(error),
          )
        })
      }
    },

    configurePreviewServer(server) {
      // Behave like a plain static host: `/http/` serves `/http/index.html`.
      server.middlewares.use((req, _res, next) => {
        if (req.url !== undefined) {
          const url = new URL(req.url, 'http://localhost')
          if (url.pathname.endsWith('/')) req.url = `${url.pathname}index.html${url.search}`
        }
        next()
      })
    },

    async buildStart() {
      if (config.command !== 'build') return
      const result = await compileWorkspace(workspace)
      report(result.diagnostics)
      if (hasErrors(result.diagnostics)) {
        const count = result.diagnostics.filter((d) => d.severity === 'error').length
        this.error(`${count} error(s) in decks; nothing was built. Run \`dex check\` for details.`)
      }
      built = result
    },

    async generateBundle(_, bundle) {
      if (built === undefined) return
      const entry = Object.values(bundle).find(
        (chunk) => chunk.type === 'chunk' && chunk.isEntry && chunk.name === 'app',
      )
      if (entry?.type !== 'chunk') this.error('Client entry chunk not found.')
      const css = [...(entry.viteMetadata?.importedCss ?? [])]
      const assetsFrom = (prefix: string): PageAssets => ({
        scripts: [`${prefix}${entry.fileName}`],
        styles: css.map((file) => `${prefix}${file}`),
      })

      const site = await siteFiles(built, {
        siteTitle,
        assets: assetsFrom,
        publishNotes: options.publishNotes === true,
        folderPublishesNotes: loadSettings(workspace).settings.publishNotes,
        decksDir: workspace.decksDir,
      })
      for (const file of site.files) this.emitFile({ type: 'asset', ...file })
      if (site.published.length > 0) {
        config.logger.info(`Speaker notes published for: ${site.published.join(', ')}.`)
      }
    },
  }

  function devContext(server: DevContext['server']): DevContext {
    return {
      server,
      workspace,
      siteTitle,
      renderer: diagramRenderer,
      diagrams: devDiagrams,
      report,
    }
  }
}
