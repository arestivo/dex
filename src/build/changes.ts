/**
 * What a changed file means for the dev server: which generated stylesheet it
 * affects, and whether the page must reload. Pure: paths only.
 */
import { join, relative, sep } from 'node:path'
import { LAYOUTS_FOLDER, SETTINGS_FILE } from '../core/config.ts'
import { STYLE_FILE } from '../core/layouts/load.ts'
import { THEME_FILE } from '../core/themes/load.ts'
import type { ResolvedWorkspace } from '../core/workspace.ts'

/**
 * - `theme-css` / `layout-css`: only that stylesheet changed (hot update).
 * - `themes` / `layouts`: the set of themes or layouts, or their defaults, may
 *   have changed: rebuild the stylesheet and reload.
 * - `decks`: a deck source or asset: reload.
 */
export type ChangeKind = 'theme-css' | 'themes' | 'layout-css' | 'layouts' | 'decks'

type Folders = Pick<
  ResolvedWorkspace,
  'root' | 'decksDir' | 'layoutsDir' | 'localLayoutsDir' | 'themesDir' | 'localThemesDir'
>

/** The kind of change `file` is, or undefined when the dev server doesn't care. */
export function classifyChange(folders: Folders, file: string): ChangeKind | undefined {
  const inThemes = isInside(folders.themesDir, file) || isInside(folders.localThemesDir, file)
  if (inThemes && file.endsWith(THEME_FILE)) return 'theme-css'
  // theme.md, added/removed themes and dex.yaml change names or defaults.
  if (inThemes || file === join(folders.root, SETTINGS_FILE)) return 'themes'

  const inLayouts =
    isInside(folders.layoutsDir, file) ||
    isInside(folders.localLayoutsDir, file) ||
    isDeckLayoutFile(folders.decksDir, file)
  if (inLayouts && file.endsWith(STYLE_FILE)) return 'layout-css'
  // Templates, layout.md and added/removed layout folders can change the set of layouts.
  if (inLayouts) return 'layouts'
  return isInside(folders.decksDir, file) ? 'decks' : undefined
}

/** Whether `file` is inside a deck's own layouts folder (`<decks>/<slug>/layouts/`). */
function isDeckLayoutFile(decksDir: string, file: string): boolean {
  const [, folder, ...rest] = relative(decksDir, file).split(sep)
  return isInside(decksDir, file) && folder === LAYOUTS_FOLDER && rest.length > 0
}

export function isInside(dir: string, file: string): boolean {
  const rel = relative(dir, file)
  return rel !== '' && !rel.startsWith('..') && !rel.startsWith(sep)
}
