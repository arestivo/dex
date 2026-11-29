/** What `dex prune` keeps: the cache files the decks use now (see src/core/diagrams/cache.ts). */
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { unusedCacheFiles } from '../../src/core/diagrams/cache.ts'
import { diagramCacheUse } from '../../src/core/workspace.ts'
import { FIXTURES } from '../helpers.ts'

const key = (c: string) => c.repeat(64)

describe('unusedCacheFiles', () => {
  it('lists unused renderings and leftovers, never other files', () => {
    const names = [
      `${key('a')}.light.svg`,
      `${key('a')}.dark.svg`,
      `${key('b')}.light.svg`,
      `${key('b')}.dark.svg`,
      `${key('c')}.dark.svg.4242.tmp`,
      'README.md',
      `${key('d')}.svg`,
      `${key('e')}.light.svg.tmp`,
    ]
    const inUse = new Set([`${key('a')}.light.svg`, `${key('a')}.dark.svg`])
    expect(unusedCacheFiles(names, inUse)).toEqual([
      `${key('b')}.dark.svg`,
      `${key('b')}.light.svg`,
      `${key('c')}.dark.svg.4242.tmp`,
    ])
  })

  it('lists nothing when every rendering is used', () => {
    const names = [`${key('a')}.light.svg`, `${key('a')}.dark.svg`]
    expect(unusedCacheFiles(names, new Set(names))).toEqual([])
  })
})

describe('diagramCacheUse', () => {
  it("finds the renderings of every deck's diagrams, without TeX", async () => {
    const use = await diagramCacheUse({ root: join(FIXTURES, 'viewer') })
    expect(use.diagnostics.filter((d) => d.severity === 'error')).toEqual([])
    expect([...use.inUse].sort()).toEqual(readdirSync(use.dir).sort())
    expect(use.inUse.size).toBeGreaterThan(0)
  })
})
