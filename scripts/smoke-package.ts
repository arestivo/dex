/**
 * Smoke test of the npm package, as a user gets it: stages it (pack.ts), packs
 * it with npm, installs the tarball globally in a temporary prefix and runs
 * that `dex` in an empty folder, without TeX: --version, init, check, build,
 * doctor, fit (when Chromium is found) and dev. It needs the npm registry to
 * install the dependencies, so it is not part of `pnpm verify`; the release
 * workflow runs it. `pnpm test:package`.
 */
import { type ChildProcess, execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { locateChromium } from '../src/cli/browser.ts'
import { ENGINE_ROOT } from '../src/core/config.ts'
import { stagePackage } from './pack.ts'

const PORT = 4791
const failures: string[] = []

function check(ok: boolean, what: string): void {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}`)
  if (!ok) failures.push(what)
}

/** PATH without TeX: the package must work for people who never install it. */
const pathWithoutTex = (process.env.PATH ?? '')
  .split(delimiter)
  .filter((dir) => !existsSync(join(dir, 'xelatex')) && !existsSync(join(dir, 'dvisvgm')))
  .join(delimiter)
const env = { ...process.env, PATH: pathWithoutTex }

interface Run {
  readonly code: number
  readonly output: string
}

function run(command: string, args: readonly string[], cwd: string): Run {
  try {
    const output = execFileSync(command, args, {
      cwd,
      env,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 300_000,
    })
    return { code: 0, output }
  } catch (error) {
    const failed = error as { status?: number; stdout?: string; stderr?: string; message?: string }
    const output = `${failed.stdout ?? ''}${failed.stderr ?? ''}`
    return { code: failed.status ?? 1, output: output === '' ? (failed.message ?? '') : output }
  }
}

async function waitForServer(url: string, server: ChildProcess): Promise<boolean> {
  for (let attempt = 0; attempt < 120; attempt++) {
    if (server.exitCode !== null) return false
    try {
      if ((await fetch(url)).ok) return true
    } catch {
      // Not listening yet.
    }
    await new Promise((done) => setTimeout(done, 250))
  }
  return false
}

async function main(): Promise<number> {
  const work = mkdtempSync(join(tmpdir(), 'dex-package-'))
  try {
    const staged = stagePackage()
    const packed = run('npm', ['pack', '--silent', '--pack-destination', work], staged)
    const tarball = join(work, packed.output.trim().split('\n').at(-1) ?? '')
    check(packed.code === 0 && existsSync(tarball), `npm pack (${tarball})`)

    const prefix = join(work, 'prefix')
    const installed = run('npm', ['install', '-g', '--prefix', prefix, tarball], work)
    check(installed.code === 0, `npm install -g ${installed.code === 0 ? '' : installed.output}`)
    const dex = join(prefix, 'bin', 'dex')

    const { version } = JSON.parse(readFileSync(join(ENGINE_ROOT, 'package.json'), 'utf8'))
    const shown = run(dex, ['--version'], work)
    check(shown.output.trim() === version, `dex --version prints ${version}`)

    const folder = join(work, 'talks')
    mkdirSync(folder)
    const init = run(dex, ['init'], folder)
    check(
      init.code === 0 && existsSync(join(folder, 'decks', 'example', 'slides.md')),
      'dex init creates the sample deck',
    )
    const checked = run(dex, ['check'], folder)
    check(checked.code === 0, `dex check, without TeX ${checked.code === 0 ? '' : checked.output}`)
    const built = run(dex, ['build'], folder)
    check(
      built.code === 0 && existsSync(join(folder, 'dist', 'example', 'index.html')),
      `dex build writes the site ${built.code === 0 ? '' : built.output}`,
    )

    const doctor = run(dex, ['doctor'], folder)
    check(
      doctor.output.includes('What Dex needs') && !/nix develop|Nix shell/.test(doctor.output),
      'dex doctor does not offer a Nix shell',
    )

    if ('path' in locateChromium(env, false)) {
      const fit = run(dex, ['fit'], folder)
      check(fit.code === 0, `dex fit ${fit.code === 0 ? '' : fit.output}`)
    } else {
      console.log('skip  dex fit: no Chromium found')
    }

    const server = spawn(dex, ['dev', '--port', String(PORT)], { cwd: folder, env, stdio: 'pipe' })
    let log = ''
    server.stdout?.on('data', (chunk) => {
      log += chunk
    })
    server.stderr?.on('data', (chunk) => {
      log += chunk
    })
    try {
      const base = `http://localhost:${PORT}`
      const up = await waitForServer(`${base}/`, server)
      check(up, `dex dev serves ${base}/ ${up ? '' : log}`)
      if (up) {
        const page = await fetch(`${base}/example/`)
        const html = await page.text()
        check(page.ok && html.includes('data-deck="example"'), 'dex dev serves the deck page')

        const viewer = await fetch(`${base}/src/client/main.ts`)
        const code = await viewer.text()
        const script = join(work, 'viewer.mjs')
        writeFileSync(script, code)
        const syntax = run(process.execPath, ['--check', script], work)
        check(
          viewer.ok &&
            (viewer.headers.get('content-type') ?? '').includes('javascript') &&
            syntax.code === 0,
          `dex dev serves the viewer as JavaScript ${syntax.code === 0 ? '' : syntax.output}`,
        )
      }
    } finally {
      server.kill()
    }
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
  console.log(
    failures.length === 0
      ? '\nThe installed package works.'
      : `\n${failures.length} check(s) failed.`,
  )
  return failures.length === 0 ? 0 : 1
}

process.exitCode = await main()
