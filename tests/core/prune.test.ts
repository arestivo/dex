/**
 * `dex prune`: deletes the cached diagram renderings no deck uses, without
 * TeX, and refuses (deleting nothing) for deck names or decks with errors.
 */
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { THEMES_DIR } from '../../src/core/config.ts'
import { CACHE_DIR } from '../../src/core/diagrams/render.ts'
import { FIXTURES, runDexWith } from '../helpers.ts'

/** This machine's PATH without the folders that hold TeX: pruning must not need it. */
const pathWithoutTex = (process.env.PATH ?? '')
  .split(delimiter)
  .filter((dir) => !['xelatex', 'dvisvgm', 'kpsewhich'].some((tool) => existsSync(join(dir, tool))))
  .join(delimiter)
const env = { ...process.env, PATH: pathWithoutTex }

const STALE = [`${'a'.repeat(64)}.light.svg`, `${'a'.repeat(64)}.dark.svg`]
const LEFTOVER = `${'b'.repeat(64)}.dark.svg.4242.tmp`
const OTHER = 'notes.txt'

let folder: string
let cache: string
const prune = (...args: string[]) => runDexWith({ cwd: folder, env }, 'prune', ...args)
const cached = () => readdirSync(cache).sort()

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'dex-prune-'))
  cpSync(join(FIXTURES, 'viewer'), folder, { recursive: true })
  cache = join(folder, CACHE_DIR)
  for (const name of [...STALE, LEFTOVER, OTHER]) writeFileSync(join(cache, name), '<svg/>')
})
afterEach(() => rmSync(folder, { recursive: true, force: true }))

describe('dex prune', () => {
  it('deletes unused renderings and leftovers, keeping used and unknown files', async () => {
    const before = cached()
    const { code, stdout } = await prune()
    expect(code).toBe(0)
    expect(cached()).toEqual(before.filter((name) => ![...STALE, LEFTOVER].includes(name)))
    expect(cached()).toContain(OTHER)
    for (const name of [...STALE, LEFTOVER]) expect(stdout).toContain(`.dex/cache/diagrams/${name}`)
    expect(stdout).toContain('Removed 3 unused file(s) from .dex/cache/diagrams/.')
    // What is left is exactly what the build uses.
    expect((await runDexWith({ cwd: folder, env }, 'build')).code).toBe(0)
  })

  it('only lists the files with --dry-run', async () => {
    const before = cached()
    const { code, stdout } = await prune('--dry-run')
    expect(code).toBe(0)
    expect(stdout).toContain('Would remove 3 unused file(s)')
    expect(cached()).toEqual(before)
  })

  it('says when there is nothing to prune', async () => {
    await prune()
    const { code, stdout } = await prune()
    expect(code).toBe(0)
    expect(stdout).toContain('Nothing to prune')
  })

  it('keeps an uncached diagram as used, without TeX and without rendering it', async () => {
    const slides = join(folder, 'decks', 'demo', 'slides.md')
    const source = readFileSync(slides, 'utf8').replace(
      '\\begin{tikzpicture}[node distance=8mm]',
      '\\begin{tikzpicture}[node distance=9mm]',
    )
    writeFileSync(slides, source)
    const { code } = await prune()
    expect(code).toBe(0)
    // The old renderings of that diagram go; nothing new is written.
    expect(cached().filter((name) => name.endsWith('.svg'))).toHaveLength(0)
  })

  it('refuses deck names, deleting nothing', async () => {
    const before = cached()
    const { code, stderr } = await prune('demo')
    expect(code).not.toBe(0)
    expect(stderr).toContain('every deck')
    expect(cached()).toEqual(before)
  })

  it('refuses when a deck has an error, deleting nothing', async () => {
    const slides = join(folder, 'decks', 'demo', 'slides.md')
    writeFileSync(slides, readFileSync(slides, 'utf8').replace(/^---\n/, '---\ntheme: nosuch\n'))
    const before = cached()
    const { code, stderr } = await prune()
    expect(code).not.toBe(0)
    expect(stderr).toContain('dex check')
    expect(cached()).toEqual(before)
  })

  it('accepts --dry-run with prune only', async () => {
    const { code, stderr } = await runDexWith({ cwd: folder, env }, 'check', '--dry-run')
    expect(code).not.toBe(0)
    expect(stderr).toContain('--dry-run only works with `prune`')
  })
})

describe('dex prune in a new folder', () => {
  it("removes the sample deck's other themes, and the folder still builds without TeX", async () => {
    const fresh = mkdtempSync(join(tmpdir(), 'dex-prune-init-'))
    try {
      const run = (...args: string[]) => runDexWith({ cwd: fresh, env }, ...args)
      expect((await run('init')).code).toBe(0)
      const themes = readdirSync(THEMES_DIR, { withFileTypes: true }).filter((e) => e.isDirectory())
      const { code, stdout } = await run('prune')
      expect(code, stdout).toBe(0)
      expect(stdout).toContain(`Removed ${2 * (themes.length - 1)} unused file(s)`)
      expect(readdirSync(join(fresh, CACHE_DIR))).toHaveLength(2)
      const build = await run('build')
      expect(build.code, build.stderr).toBe(0)
    } finally {
      rmSync(fresh, { recursive: true, force: true })
    }
  })
})
