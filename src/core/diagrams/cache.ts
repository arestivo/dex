/**
 * Which files of the diagram cache (`.dex/cache/diagrams/`) `dex prune` may
 * delete. Pure: file names only.
 */

/** A rendering, as the TeX renderer names it: `<sha-256>.<mode>.svg`. */
const RENDERING = /^[0-9a-f]{64}\.(light|dark)\.svg$/
/** What an interrupted write leaves behind: `<rendering>.<pid>.tmp`. */
const LEFTOVER = /^[0-9a-f]{64}\.(light|dark)\.svg\.\d+\.tmp$/

/**
 * The cache files to delete: renderings not in `inUse`, and leftovers from
 * interrupted writes. Files the renderer does not write are never listed.
 */
export function unusedCacheFiles(names: readonly string[], inUse: ReadonlySet<string>): string[] {
  return names
    .filter((name) => LEFTOVER.test(name) || (RENDERING.test(name) && !inUse.has(name)))
    .sort()
}
