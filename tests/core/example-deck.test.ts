/**
 * The sample deck that `dex init` creates must check and build in every
 * built-in theme on a machine without TeX: its diagram ships pre-rendered in
 * scaffold/example-cache/. When the palette, the diagram wrapper or the sample
 * changes, re-render it with `pnpm scaffold:example-cache`.
 */
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { THEMES_DIR } from '../../src/core/config.ts'
import { findProgram } from '../../src/core/diagrams/toolchain.ts'
import { runDexWith } from '../helpers.ts'

const STALE =
  'The sample deck needs TeX here: its shipped diagrams are stale. Run `pnpm scaffold:example-cache`.'

/** This machine's PATH without the folders that hold TeX. */
const pathWithoutTex = (process.env.PATH ?? '')
  .split(delimiter)
  .filter((dir) => !['xelatex', 'dvisvgm', 'kpsewhich'].some((tool) => existsSync(join(dir, tool))))
  .join(delimiter)

const themes = readdirSync(THEMES_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)

describe('the sample deck', () => {
  it('has no TeX on the PATH these tests use', () => {
    expect(findProgram('xelatex', pathWithoutTex)).toBeUndefined()
  })

  for (const theme of themes) {
    it(`checks and builds without TeX in the ${theme} theme`, async () => {
      const folder = mkdtempSync(join(tmpdir(), 'dex-example-'))
      const env = { ...process.env, PATH: pathWithoutTex }
      try {
        const init = await runDexWith({ cwd: folder, env }, 'init', '--theme', theme)
        expect(init.code, init.stderr).toBe(0)
        const check = await runDexWith({ cwd: folder, env }, 'check')
        expect(check.code, `${STALE}\n${check.stdout}${check.stderr}`).toBe(0)
        expect(check.stdout).toContain('0 error(s), 0 warning(s)')
        const build = await runDexWith({ cwd: folder, env }, 'build')
        expect(build.code, `${STALE}\n${build.stderr}`).toBe(0)
        const page = readFileSync(join(folder, 'dist/example/index.html'), 'utf8')
        expect(page).toContain(`data-theme="${theme}"`)
        expect(page).toContain('class="diagram"')
      } finally {
        rmSync(folder, { recursive: true, force: true })
      }
    }, 120_000)
  }
})
