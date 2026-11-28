/**
 * Locates a Chromium executable for browser-based checks (`dex fit`,
 * `dex shot`, e2e tests). We use the system browser instead of downloading
 * one, which keeps the toolchain reproducible under Nix.
 */
import { existsSync } from 'node:fs'
import type { Page } from 'playwright-core'
import { ENGINE_HAS_NIX_SHELL, findProgram } from '../core/diagrams/toolchain.ts'

const CANDIDATES = ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable']

export type ChromiumLookup = { readonly path: string } | { readonly problem: string }

/** Finds Chromium (`CHROMIUM_PATH`, then PATH) without throwing. */
export function locateChromium(
  env: NodeJS.ProcessEnv = process.env,
  nixShell: boolean = ENGINE_HAS_NIX_SHELL,
): ChromiumLookup {
  const fromEnv = env.CHROMIUM_PATH
  if (fromEnv) {
    if (existsSync(fromEnv)) return { path: fromEnv }
    return { problem: `CHROMIUM_PATH points to "${fromEnv}", which does not exist.` }
  }
  for (const name of CANDIDATES) {
    const path = findProgram(name, env.PATH ?? '')
    if (path !== undefined) return { path }
  }
  return {
    problem: `No Chromium found on PATH (looked for ${CANDIDATES.join(', ')}). Install Chromium or Google Chrome${nixShell ? " (the engine's Nix shell, nix develop, provides one)" : ''}, or set CHROMIUM_PATH to a browser.`,
  }
}

/** Finds Chromium, or throws with how to provide one. */
export function findChromium(): string {
  const found = locateChromium()
  if ('path' in found) return found.path
  throw new Error(found.problem)
}

/**
 * Shows every step of every slide, whatever the viewer revealed: `dex fit`
 * and `dex shot` check a slide's full content. Unlayered, so it beats the
 * viewer's layered rules.
 */
export async function showEveryStep(page: Page): Promise<void> {
  await page.addStyleTag({ content: '.step { visibility: visible !important; }' })
}

/**
 * Loads every image of the page and waits until each has loaded (or failed):
 * diagrams are separate, lazy files, and one on a hidden slide would never
 * load on its own, so a check would measure or capture it empty.
 */
export async function waitForImages(page: Page): Promise<void> {
  await page.waitForLoadState('load')
  await page.evaluate(() =>
    Promise.all(
      [...document.images].map((image) => {
        image.loading = 'eager'
        if (image.complete) return undefined
        return new Promise<void>((done) => {
          image.addEventListener('load', () => done(), { once: true })
          image.addEventListener('error', () => done(), { once: true })
          // It may have finished between the check and the listeners.
          if (image.complete) done()
        })
      }),
    ),
  )
}
