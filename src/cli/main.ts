#!/usr/bin/env node
/**
 * The `dex` command. Run it in a content folder (one that contains a
 * `decks/` folder), or point at one with `--folder`.
 */
import { parseArgs } from 'node:util'
import { buildSite, startDevServer, startPreview } from '../build/site.ts'
import { contentLocations } from '../core/config.ts'
import { runCheck } from './check.ts'
import { runDocs } from './docs.ts'
import { runDoctor } from './doctor.ts'
import { runFit } from './fit.ts'
import { runInit } from './init.ts'
import { runNew } from './new.ts'
import { runPrune } from './prune.ts'
import { runShot } from './shot.ts'
import { engineVersion } from './version.ts'

const USAGE = `Usage: dex <command> [options] [args...]

Commands:
  init                  prepare this folder for decks and agents (safe to re-run)
  new layout <name>     create a local layout in layouts/<name>/
  dev                   serve the decks with live reload
  build                 build the static site
  preview               serve the built site like a static host
  check [slug...]       validate decks (no build)
  fit [slug...]         build, then report slides whose content does not fit
  shot <slug> [id...]   save slide images (light + dark) to .dex/shots/
  prune                 delete cached diagram renderings no deck uses (.dex/cache/)
  docs [topic]          print the reference: authoring (default), layouts, themes
  doctor                check this machine for what dex needs (Node, Chromium, TeX)

Options:
  --folder <dir>        content folder containing decks/ (default: current folder)
  --dist <dir>          output folder for the site (default: <folder>/dist)
  --port <n>            port for dev and preview
  --deck <slug>         with new layout and docs layouts: that deck's own layouts
  --theme <name>        with init: the folder's default theme, written to dex.yaml
  --publish-notes       with build: publish every deck's speaker notes (private by default)
  --list                with docs: list the topics
  --dry-run             with prune: only list what would be deleted
  -v, --version         print the version of Dex
  -h, --help            show this help
`

async function main(argv: readonly string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args: [...argv],
    allowPositionals: true,
    strict: true,
    options: {
      folder: { type: 'string' },
      dist: { type: 'string' },
      port: { type: 'string' },
      deck: { type: 'string' },
      theme: { type: 'string' },
      'publish-notes': { type: 'boolean' },
      list: { type: 'boolean' },
      'dry-run': { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
      version: { type: 'boolean', short: 'v' },
    },
  })

  if (values.version) {
    console.log(engineVersion())
    return 0
  }

  const [command, ...args] = positionals
  if (values.help || command === undefined) {
    console.log(USAGE)
    return values.help ? 0 : 1
  }

  const content = contentLocations({ folder: values.folder, dist: values.dist })
  const port = values.port === undefined ? undefined : Number(values.port)
  if (port !== undefined && !Number.isInteger(port)) {
    console.error(`Invalid --port "${values.port}".`)
    return 1
  }

  // Only deck layouts are per deck; elsewhere --deck would be silently ignored.
  const takesDeck =
    (command === 'new' && args[0] === 'layout') || (command === 'docs' && args[0] === 'layouts')
  if (values.deck !== undefined && !takesDeck) {
    console.error(`--deck only works with \`new layout\` and \`docs layouts\`.\n\n${USAGE}`)
    return 1
  }

  if (values.theme !== undefined && command !== 'init') {
    console.error(`--theme only works with \`init\`.\n\n${USAGE}`)
    return 1
  }

  if (values['publish-notes'] !== undefined && command !== 'build') {
    console.error(`--publish-notes only works with \`build\`.\n\n${USAGE}`)
    return 1
  }

  if (values['dry-run'] !== undefined && command !== 'prune') {
    console.error(`--dry-run only works with \`prune\`.\n\n${USAGE}`)
    return 1
  }

  switch (command) {
    case 'dev': {
      const server = await startDevServer(content, { port })
      server.printUrls()
      return 0
    }
    case 'build':
      await buildSite(content, values['publish-notes'] ? { publishNotes: true } : {})
      return 0
    case 'preview': {
      const server = await startPreview(content, { port })
      server.printUrls()
      return 0
    }
    case 'init':
      return runInit(content, values.theme)
    case 'new':
      return runNew(content, args[0], args[1], values.deck)
    case 'check':
      return runCheck(content, args)
    case 'fit':
      return runFit(content, args)
    case 'shot':
      return runShot(content, args)
    case 'prune':
      return runPrune(content, args, { dryRun: values['dry-run'] === true })
    case 'doctor':
      return runDoctor()
    case 'docs':
      return runDocs(content, args[0], values.list === true, values.deck)
    default:
      console.error(`Unknown command "${command}".\n\n${USAGE}`)
      return 1
  }
}

try {
  process.exitCode = await main(process.argv.slice(2))
} catch (error) {
  // Vite and the checks have already printed diagnostics; keep the summary short.
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
