/**
 * The engine's version: `version` in its package.json, which both a clone and
 * the installed npm package have at the engine root.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ENGINE_ROOT } from '../core/config.ts'

export function engineVersion(): string {
  const data: unknown = JSON.parse(readFileSync(join(ENGINE_ROOT, 'package.json'), 'utf8'))
  if (typeof data === 'object' && data !== null && 'version' in data) {
    const { version } = data
    if (typeof version === 'string') return version
  }
  return 'unknown'
}
