/**
 * The documentation website (scripts/site.ts) is built from README.md and
 * the `dex docs` topics, so an edit to either can break it: every link
 * between its pages, and every image, must resolve.
 */
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { buildSite, rewriteUrl } from '../../scripts/site.ts'

describe('documentation site', () => {
  let out: string
  let broken: string[]

  beforeAll(async () => {
    out = mkdtempSync(join(tmpdir(), 'dex-site-test-'))
    broken = await buildSite(out)
  })
  afterAll(() => rmSync(out, { recursive: true, force: true }))

  it('has no broken links or images', () => {
    expect(broken).toEqual([])
  })

  it('makes the README the home page and the dex docs topics its reference', () => {
    for (const page of ['', 'authoring', 'layouts', 'themes']) {
      expect(existsSync(join(out, page, 'index.html'))).toBe(true)
    }
    const home = readFileSync(join(out, 'index.html'), 'utf8')
    expect(home).toContain('href="example/"')
    expect(home).not.toContain('docs/images/')
    expect(readFileSync(join(out, 'layouts', 'index.html'), 'utf8')).toContain('class="wireframe"')
  })

  it('rewrites repository links to site pages', () => {
    expect(rewriteUrl('docs/authoring.md#files', '')).toBe('authoring/#files')
    expect(rewriteUrl('docs/images/logo.svg', '../')).toBe('../_site/images/logo.svg')
    expect(rewriteUrl('https://arestivo.github.io/dex/example/#steps', '../')).toBe(
      '../example/#steps',
    )
    expect(rewriteUrl('https://arestivo.github.io/dex/', '')).toBe('./')
    expect(rewriteUrl('AGENTS.md', '')).toBe('https://github.com/arestivo/dex/blob/main/AGENTS.md')
    expect(rewriteUrl('#install', '')).toBe('#install')
  })
})
