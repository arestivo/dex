/**
 * Stages the npm package (`dex-slides`) in `.pack/`, with the repository's
 * layout, so the engine finds its files there exactly as in a clone. Node won't
 * strip types under node_modules, so the Node code (src/cli, core, build,
 * shared) is compiled to JavaScript next to where its sources would be. The
 * viewer (src/client, and src/shared, which it imports) stays TypeScript: Vite
 * builds it into each site. Publish with `npm publish .pack`.
 *
 * Run it as `pnpm pack:stage`; the smoke test (smoke-package.ts) imports it.
 */
import { execFileSync } from 'node:child_process'
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ENGINE_ROOT } from '../src/core/config.ts'

export const PACK_DIR = join(ENGINE_ROOT, '.pack')

/** Engine folders shipped as they are (`docs/images/` only illustrates the README). */
const COPIED = ['layouts', 'themes', 'styles', 'scaffold', 'docs', 'src/client', 'src/shared']
const FILES = ['README.md', 'LICENSE']

/** The fields of the repository's package.json that the published one keeps. */
const KEPT = [
  'name',
  'version',
  'description',
  'keywords',
  'license',
  'author',
  'homepage',
  'repository',
  'bugs',
  'type',
  'engines',
  'dependencies',
] as const

export function stagePackage(): string {
  rmSync(PACK_DIR, { recursive: true, force: true })
  execFileSync(join(ENGINE_ROOT, 'node_modules', '.bin', 'tsc'), ['-p', 'tsconfig.pack.json'], {
    cwd: ENGINE_ROOT,
    stdio: 'inherit',
  })
  for (const folder of COPIED) {
    cpSync(join(ENGINE_ROOT, folder), join(PACK_DIR, folder), {
      recursive: true,
      filter: (source) => !source.startsWith(join(ENGINE_ROOT, 'docs', 'images')),
    })
  }
  for (const file of FILES) cpSync(join(ENGINE_ROOT, file), join(PACK_DIR, file))

  const source: Record<string, unknown> = JSON.parse(
    readFileSync(join(ENGINE_ROOT, 'package.json'), 'utf8'),
  )
  const manifest: Record<string, unknown> = {}
  for (const key of KEPT) if (source[key] !== undefined) manifest[key] = source[key]
  manifest.bin = { dex: 'src/cli/main.js' }
  manifest.files = ['src', ...COPIED.filter((folder) => !folder.startsWith('src/'))]
  manifest.publishConfig = { access: 'public' }
  writeFileSync(join(PACK_DIR, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`)
  return PACK_DIR
}

if (import.meta.main) {
  const dir = stagePackage()
  console.log(`Staged the package in ${dir}. Publish it with: npm publish ${dir}`)
}
