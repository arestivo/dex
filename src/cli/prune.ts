/**
 * `dex prune [--dry-run]`: deletes the diagram renderings in `.dex/cache/`
 * that no deck uses now. Works out what is used by compiling every deck,
 * without TeX, and refuses when any deck has errors (a broken deck may use
 * diagrams this can't see). Returns the exit code.
 */
import { existsSync, readdirSync, rmSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import type { ContentLocations } from '../core/config.ts'
import { formatDiagnostic, sortDiagnostics } from '../core/diagnostics.ts'
import { unusedCacheFiles } from '../core/diagrams/cache.ts'
import { diagramCacheUse } from '../core/workspace.ts'

export interface PruneOptions {
  /** Only list what would be deleted. */
  readonly dryRun: boolean
}

export async function runPrune(
  content: ContentLocations,
  slugs: readonly string[],
  options: PruneOptions,
): Promise<number> {
  if (slugs.length > 0) {
    console.error(
      'dex prune works on every deck of the folder: renderings other decks use would look unused. Run it without deck names.',
    )
    return 1
  }

  const use = await diagramCacheUse({ root: content.root, decksDir: content.decksDir })
  const errors = sortDiagnostics(use.diagnostics.filter((d) => d.severity === 'error'))
  if (errors.length > 0) {
    for (const error of errors) console.error(formatDiagnostic(error))
    console.error(
      `\nNothing was pruned: ${errors.length} error(s) in decks, and a deck with errors may use diagrams pruning can't see. Fix them first (\`dex check\` lists them).`,
    )
    return 1
  }

  const folder = toPosix(relative(content.root, use.dir))
  const unused = existsSync(use.dir) ? unusedCacheFiles(readdirSync(use.dir), use.inUse) : []
  if (unused.length === 0) {
    console.log(`Nothing to prune: every rendering in ${folder}/ is in use.`)
    return 0
  }
  for (const name of unused) {
    if (!options.dryRun) rmSync(join(use.dir, name), { force: true })
    console.log(`${folder}/${name}`)
  }
  const verb = options.dryRun ? 'Would remove' : 'Removed'
  console.log(`\n${verb} ${unused.length} unused file(s) from ${folder}/.`)
  return 0
}

function toPosix(path: string): string {
  return path.split(sep).join('/')
}
