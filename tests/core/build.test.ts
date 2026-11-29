/**
 * The Vite plugin's two pure parts: what a changed file means for the dev
 * server (src/build/changes.ts) and the files a build writes (src/build/emit.ts).
 */
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { classifyChange } from '../../src/build/changes.ts'
import { type SiteOptions, siteFiles } from '../../src/build/emit.ts'
import { compileWorkspace } from '../../src/core/workspace.ts'
import { FIXTURES } from '../helpers.ts'

describe('classifyChange', () => {
  const folders = {
    root: '/c',
    decksDir: '/c/decks',
    layoutsDir: '/engine/layouts',
    localLayoutsDir: '/c/layouts',
    themesDir: '/engine/themes',
    localThemesDir: '/c/themes',
  }
  const cases: [string, string | undefined][] = [
    ['/engine/themes/slate/theme.css', 'theme-css'],
    ['/c/themes/mine/theme.css', 'theme-css'],
    ['/c/themes/mine/theme.md', 'themes'],
    ['/c/dex.yaml', 'themes'],
    ['/engine/layouts/center/style.css', 'layout-css'],
    ['/c/layouts/quote/style.css', 'layout-css'],
    ['/c/decks/http/layouts/wide/style.css', 'layout-css'],
    ['/c/layouts/quote/template.html', 'layouts'],
    ['/c/decks/http/layouts/wide/layout.md', 'layouts'],
    ['/c/decks/http/slides.md', 'decks'],
    ['/c/decks/http/assets/a.svg', 'decks'],
    ['/c/dist/index.html', undefined],
    ['/engine/src/client/main.ts', undefined],
  ]
  it.each(cases)('%s is %s', (file, kind) => {
    expect(classifyChange(folders, file)).toBe(kind)
  })
})

describe('siteFiles', () => {
  const root = join(FIXTURES, 'notes')
  const build = async (options: Partial<SiteOptions> = {}) =>
    siteFiles(await compileWorkspace({ root }), {
      siteTitle: 'Notes',
      assets: (prefix) => ({ scripts: [`${prefix}_app/app.js`], styles: [] }),
      publishNotes: false,
      folderPublishesNotes: undefined,
      decksDir: join(root, 'decks'),
      ...options,
    })
  const text = (site: Awaited<ReturnType<typeof build>>, name: string): string => {
    const file = site.files.find((f) => f.fileName === name)
    return typeof file?.source === 'string' ? file.source : ''
  }

  it('writes the index and one page per deck, with relative bundle paths', async () => {
    const site = await build()
    const names = site.files.map((f) => f.fileName)
    expect(names).toEqual(expect.arrayContaining(['index.html', 'talk/index.html']))
    expect(text(site, 'index.html')).toContain('"_app/app.js"')
    expect(text(site, 'talk/index.html')).toContain('"../_app/app.js"')
  })

  it('keeps notes, and the files only they use, private by default', async () => {
    const site = await build()
    expect(site.published).toEqual(['open'])
    expect(text(site, 'talk/index.html')).not.toContain('TALK-NOTE')
    expect(site.files.map((f) => f.fileName)).not.toContain('talk/assets/sketch.svg')
  })

  it('lets dex.yaml publish notes, unless a deck says no', async () => {
    const site = await build({ folderPublishesNotes: true })
    expect([...site.published].sort()).toEqual(['open', 'talk'])
    expect(site.files.map((f) => f.fileName)).toContain('talk/assets/sketch.svg')
  })

  it('publishes every deck’s notes with --publish-notes', async () => {
    const site = await build({ publishNotes: true })
    expect([...site.published].sort()).toEqual(['open', 'private', 'talk'])
    expect(text(site, 'private/index.html')).toContain('PRIVATE-NOTE')
  })
})
