/**
 * Renders the sample deck's diagrams (scaffold/example/) for every built-in
 * theme into scaffold/example-cache/, so `dex init` can ship them and a new
 * content folder builds without TeX. Run it (`pnpm scaffold:example-cache`)
 * when the palette, the diagram wrapper or the sample's diagrams change; it
 * needs TeX. A test fails, naming this script, when the files are stale.
 */
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ENGINE_ROOT, THEMES_DIR } from '../src/core/config.ts'
import { CACHE_DIR } from '../src/core/diagrams/render.ts'

const SAMPLE = join(ENGINE_ROOT, 'scaffold', 'example')
const OUT = join(ENGINE_ROOT, 'scaffold', 'example-cache')
const CLI = join(ENGINE_ROOT, 'src', 'cli', 'main.ts')

const themes = readdirSync(THEMES_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort()

rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })
for (const theme of themes) {
  const folder = mkdtempSync(join(tmpdir(), 'dex-example-cache-'))
  try {
    // The same paths as in an initialised folder, so the cache keys match.
    cpSync(SAMPLE, join(folder, 'decks', 'example'), { recursive: true })
    writeFileSync(join(folder, 'dex.yaml'), `theme: ${theme}\n`)
    execFileSync(process.execPath, [CLI, 'check', '--folder', folder], { stdio: 'inherit' })
    cpSync(join(folder, CACHE_DIR), OUT, { recursive: true })
    console.log(`${theme}: rendered`)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}
console.log(`${readdirSync(OUT).length} files in scaffold/example-cache/`)
