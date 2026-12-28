import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  formatEntry,
  matchesDrop,
  noneStreak,
  readEntries,
  status,
} from '../swatches/scripts/record.mjs'

const root = join(import.meta.dirname, '..')
const record = join(root, 'swatches/scripts/record.mjs')
const sheet = join(root, 'swatches/scripts/sheet.mjs')
const chrome = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/opt/pw-browsers/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((path) => path && existsSync(path))

let dir
let env
const git = (cwd, ...args) =>
  execFileSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...args], {
    cwd,
    stdio: 'pipe',
  })
const run = (script, args, cwd) =>
  spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8', env })
const add = (cwd, ...args) => run(record, ['add', ...args], cwd)
// Chrome processes still running on a round's profile; they keep writing into it after sheet.mjs exits.
const survivors = (round) =>
  spawnSync('pgrep', ['-f', join(round, 'shots', 'chrome-profile')], { encoding: 'utf8' })
    .stdout.trim()
    .split('\n')
    .filter(Boolean)

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'swatches-'))
  env = {
    ...process.env,
    SWATCHES_TRAITS: join(dir, 'traits.jsonl'),
    SWATCHES_RETROS: join(dir, 'retros-all.md'),
    TASTE_PROFILE: join(dir, 'profile.md'),
    CHROME_PATH: chrome ?? '',
    TOOLBOX_ANALYTICS_DIR: join(dir, 'analytics'),
    TOOLBOX_TELEMETRY: '0',
  }
})
// A headless Chrome the scripts start can still be writing into the round as it exits, so the
// first rmdir can meet a file created after the walk (ENOTEMPTY); rmSync retries that.
afterEach(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }))

describe('swatches record.mjs', () => {
  it('counts only the newest unbroken run of "none" answers', () => {
    const entries = readEntries(
      ['A', 'none', 'none']
        .map((picked, i) => formatEntry({ round: `r${i}`, mode: 'directions', asked: 'x', picked }))
        .join('\n'),
    )
    expect(noneStreak(entries)).toBe(2)
    expect(noneStreak(entries.slice(0, 2))).toBe(1)
  })

  it('matches option traits against dropped traits as whole hyphen words', () => {
    expect(matchesDrop(['accent flash', 'fade'], ['accent-flash', 'glow'])).toEqual([
      'accent-flash',
    ])
    expect(matchesDrop(['glowing'], ['glow'])).toEqual([])
  })

  it('writes the log into the common git directory, shared by a worktree', () => {
    const main = join(dir, 'main')
    mkdirSync(main)
    git(main, 'init', '-q')
    git(main, 'commit', '-q', '--allow-empty', '-m', 'base')
    git(main, 'worktree', 'add', '-q', join(dir, 'wt'))
    const result = add(
      join(dir, 'wt'),
      '--round',
      'r1',
      '--mode',
      'directions',
      '--asked',
      'arrival',
      '--picked',
      'B',
    )
    expect(result.status).toBe(0)
    const log = join(main, '.git', 'swatches', 'picks.md')
    expect(result.stdout).toContain(log)
    rmSync(join(dir, 'wt'), { recursive: true, force: true })
    git(main, 'worktree', 'prune')
    expect(readFileSync(log, 'utf8')).toContain('## ')
  })

  it('carries over an older per-checkout log and reads it before the first shared write', () => {
    git(dir, 'init', '-q')
    mkdirSync(join(dir, '.swatches'))
    writeFileSync(
      join(dir, '.swatches', 'picks.md'),
      formatEntry({ round: 'old', mode: 'directions', asked: 'x', picked: 'none', drop: 'glow' }),
    )
    const before = status(join(dir, '.git', 'swatches', 'picks.md'), dir)
    expect(before.dropped).toEqual(['glow'])
    const result = add(dir, '--round', 'r2', '--mode', 'variables', '--asked', 'y', '--picked', 'A')
    expect(result.stdout).toMatch(/carried over the older log/)
    expect(readFileSync(join(dir, '.git', 'swatches', 'picks.md'), 'utf8')).toMatch(/old[\s\S]*r2/)
  })

  it('prints STOP after two "none" answers and clears it when a question is recorded', () => {
    git(dir, 'init', '-q')
    add(dir, '--round', 'r1', '--mode', 'directions', '--asked', 'x', '--picked', 'none')
    const second = add(
      dir,
      '--round',
      'r2',
      '--mode',
      'directions',
      '--asked',
      'x',
      '--picked',
      'none',
    )
    expect(second.stdout).toMatch(/^STOP: 2 rounds of none/m)
    add(dir, '--round', 'q1', '--mode', 'question', '--asked', 'which axis', '--reason', 'motion')
    expect(run(record, ['status'], dir).stdout).not.toMatch(/STOP/)
  })

  const pick = (cwd, round, picked, ...extra) =>
    add(cwd, '--round', round, '--mode', 'directions', '--asked', 'x', '--picked', picked, ...extra)

  it('does not ban traits that lost to a slight pick, but keeps them in the log', () => {
    git(dir, 'init', '-q')
    pick(dir, 'r1', 'A', '--drop', 'glow', '--strength', 'clear')
    pick(dir, 'r2', 'B', '--drop', 'serif headline', '--strength', 'slight')
    pick(dir, 'r3', 'B', '--drop', 'tabs')
    expect(run(record, ['status'], dir).stdout).toMatch(/^dropped traits: glow, tabs$/m)
    const log = readFileSync(join(dir, '.git', 'swatches', 'picks.md'), 'utf8')
    expect(log).toMatch(/^Strength: slight\n(?:.*\n)*?Drop: serif headline$/m)
    expect(log.match(/^Strength:/gm)).toHaveLength(2)
  })

  it('bans a slightly lost trait once a later clear answer drops it', () => {
    git(dir, 'init', '-q')
    pick(dir, 'r1', 'B', '--drop', 'glow', '--strength', 'slight')
    pick(dir, 'r2', 'B', '--drop', 'glow', '--strength', 'clear')
    expect(run(record, ['status'], dir).stdout).toMatch(/^dropped traits: glow$/m)
  })

  it('rejects a strength other than slight or clear and records nothing', () => {
    git(dir, 'init', '-q')
    for (const bad of ['strong', 'Slight', '']) {
      const result = pick(dir, 'r1', 'B', '--strength', bad)
      expect(result.status).toBe(2)
      expect(result.stderr).toBe('record.mjs add: --strength takes slight or clear\n')
    }
    expect(pick(dir, 'r1', 'B', '--strength').status).toBe(2)
    expect(existsSync(join(dir, '.git', 'swatches', 'picks.md'))).toBe(false)
  })

  it('never offers a trait from a slight pick for the taste profile', () => {
    for (const name of ['one', 'two', 'three']) {
      mkdirSync(join(dir, name))
      git(join(dir, name), 'init', '-q')
    }
    pick(join(dir, 'one'), 'r', 'A', '--drop', 'glow', '--strength', 'slight')
    expect(pick(join(dir, 'two'), 'r', 'B', '--drop', 'glow').stdout).not.toMatch(/PROFILE\?/)
    const slight = pick(join(dir, 'three'), 'r', 'B', '--drop', 'glow', '--strength', 'slight')
    expect(slight.stdout).not.toMatch(/PROFILE\?/)
  })

  it('asks for a retro after rounds, and feeds its Next-time rules to the next session', () => {
    const project = join(dir, 'shop')
    mkdirSync(project)
    git(project, 'init', '-q')
    add(project, '--round', 'r1', '--mode', 'directions', '--asked', 'hero', '--picked', 'none')
    add(project, '--round', 'r2', '--mode', 'directions', '--asked', 'hero', '--picked', 'B')
    expect(run(record, ['status'], project).stdout).toMatch(/^RETRO DUE: 2 round\(s\)/m)

    const retro = (cwd, ...extra) =>
      run(
        record,
        [
          'retro',
          '--asked',
          'a hero for the shop',
          '--outcome',
          'B picked after one none',
          '--worked',
          'B: the stamp motif',
          '--missed',
          'round 1 options looked alike',
          '--process',
          'sheet run each round; hub skipped in round 1',
          '--next',
          'space directions further apart · start the hub before round 1',
          ...extra,
        ],
        cwd,
      )
    expect(retro(project).status).toBe(0)
    const local = readFileSync(join(project, '.git', 'swatches', 'retros.md'), 'utf8')
    expect(local).toMatch(/Picks: 2 round\(s\), 1 answered none \(none → B\)/)
    expect(local).toMatch(/^Recorded: 2$/m)
    expect(readFileSync(join(dir, 'retros-all.md'), 'utf8')).toContain('· shop · retro')

    const after = run(record, ['status'], project).stdout
    expect(after).not.toMatch(/RETRO DUE/)
    expect(after).toMatch(/next time \(this project, .*\): space directions further apart/)

    // Another project sees the shop's rules as cross-project lessons.
    const other = join(dir, 'cafe')
    mkdirSync(other)
    git(other, 'init', '-q')
    expect(run(record, ['status'], other).stdout).toMatch(
      /next time \(.* · shop · retro\): start the hub before round 1/,
    )
  })

  it('refuses a retro without its required parts', () => {
    git(dir, 'init', '-q')
    const result = run(record, ['retro', '--asked', 'x'], dir)
    expect(result.status).toBe(2)
    expect(result.stderr).toMatch(/missing --outcome/)
  })

  it('offers a trait for the profile only when another project recorded it too', () => {
    for (const name of ['one', 'two']) {
      mkdirSync(join(dir, name))
      git(join(dir, name), 'init', '-q')
    }
    const first = add(
      join(dir, 'one'),
      '--round',
      'r',
      '--mode',
      'directions',
      '--asked',
      'x',
      '--picked',
      'A',
      '--drop',
      'glow',
    )
    expect(first.stdout).not.toMatch(/PROFILE\?/)
    const second = add(
      join(dir, 'two'),
      '--round',
      'r',
      '--mode',
      'directions',
      '--asked',
      'x',
      '--picked',
      'B',
      '--drop',
      'glow',
    )
    expect(second.stdout).toMatch(/PROFILE\? drop "glow" also came up in one/)
    expect(existsSync(env.TASTE_PROFILE)).toBe(false)
  })
})

describe('swatches sheet.mjs', () => {
  const option = (file, caption, traits, font) =>
    writeFileSync(
      file,
      `<!doctype html><meta charset="utf-8"><meta name="swatch" content="${caption}"><meta name="swatch-traits" content="${traits}"><meta name="swatch-data" content="fake: 12 rows"><style>h1,button{font-family:${font}}</style><h1>Same headline</h1><button>Go</button>`,
    )

  it('prints usage and exits 2 without a round', () => {
    const result = spawnSync(process.execPath, [sheet], { encoding: 'utf8' })
    expect(result.status).toBe(2)
    expect(result.stderr).toMatch(/Usage/)
  })

  it('refuses a new round after two "none" answers and exits 3', () => {
    git(dir, 'init', '-q')
    add(dir, '--round', 'r1', '--mode', 'directions', '--asked', 'x', '--picked', 'none')
    add(dir, '--round', 'r2', '--mode', 'directions', '--asked', 'x', '--picked', 'none')
    const round = join(dir, '.swatches', 'r3')
    mkdirSync(round, { recursive: true })
    option(join(round, 'a.html'), 'A', '', 'serif')
    option(join(round, 'b.html'), 'B', '', 'serif')
    const result = run(sheet, [round], dir)
    expect(result.status).toBe(3)
    expect(result.stderr).toMatch(/STOP/)
  })

  it.skipIf(!chrome)(
    'photographs set folders and warns on foreign fonts and dropped traits',
    () => {
      git(dir, 'init', '-q')
      add(
        dir,
        '--round',
        'r0',
        '--mode',
        'directions',
        '--asked',
        'x',
        '--picked',
        'A',
        '--drop',
        'glow',
      )
      mkdirSync(join(dir, '.swatches', '_shell'), { recursive: true })
      writeFileSync(
        join(dir, '.swatches', '_shell', 'shell.css'),
        'body{font-family: "Source Serif 4", serif}',
      )
      for (const set of ['set-1', 'set-2']) {
        const folder = join(dir, '.swatches', 'r1', set)
        mkdirSync(folder, { recursive: true })
        option(join(folder, 'a.html'), `${set} a`, 'fade', 'serif')
        option(join(folder, 'b.html'), `${set} b`, 'glow, particles', '"IBM Plex Mono", serif')
      }
      const result = run(sheet, [join(dir, '.swatches', 'r1'), '--widths', '600'], dir)
      expect(result.status, result.stderr).toBe(0)
      expect(survivors(join(dir, '.swatches', 'r1'))).toEqual([])
      expect(result.stdout).toMatch(/4 options in 2 sets at 600px/)
      expect(result.stdout).toMatch(
        /WARN set-1\/b at 600px: fonts that are not the project's: IBM Plex Mono/,
      )
      expect(result.stdout).toMatch(/WARN set-2\/b: repeats traits the user dropped: glow/)
      expect(result.stdout).not.toMatch(/set-1\/a at 600px: fonts/)
      expect(existsSync(join(dir, '.swatches', 'r1', 'set-2', 'sheet.png'))).toBe(true)
      expect(readFileSync(join(dir, '.swatches', 'r1', 'set-1', 'index.html'), 'utf8')).toContain(
        'data: fake: 12 rows',
      )
    },
    120000,
  )

  it.skipIf(!chrome)(
    'warns when an option caught an error and drew a message instead',
    () => {
      git(dir, 'init', '-q')
      const round = join(dir, '.swatches', 'r1')
      mkdirSync(round, { recursive: true })
      const page = (script) =>
        `<!doctype html><meta name="viewport" content="width=device-width"><h1>Same</h1><script>${script}</script>`
      writeFileSync(join(round, 'a.html'), page('console.error("a plain message")'))
      writeFileSync(
        join(round, 'b.html'),
        page(
          'try { null.rows } catch (error) { console.error("in PaperList", error); document.body.append("Something went wrong") }',
        ),
      )
      const result = run(sheet, [round, '--widths', '600'], dir)
      expect(result.status, result.stderr).toBe(0)
      expect(result.stdout.match(/^WARN .*/gm)).toEqual([
        "WARN b at 600px: caught error, so part of it may be missing: TypeError: Cannot read properties of null (reading 'rows')",
      ])
    },
    120000,
  )

  it.skipIf(!chrome)(
    'stacks the photographs on a phone without sideways scroll',
    () => {
      git(dir, 'init', '-q')
      const round = join(dir, '.swatches', 'r1')
      mkdirSync(round, { recursive: true })
      for (const id of ['a', 'b', 'c']) option(join(round, `${id}.html`), id, '', 'serif')
      expect(run(sheet, [round], dir).status).toBe(0)
      // The round's own index.html, photographed as an option at phone width: no overflow WARN.
      const check = join(dir, '.swatches', 'r2')
      mkdirSync(check)
      for (const id of ['a', 'b'])
        writeFileSync(join(check, `${id}.html`), readFileSync(join(round, 'index.html')))
      const result = run(sheet, [check, '--widths', '390'], dir)
      expect(result.status, result.stderr).toBe(0)
      expect(result.stdout).not.toMatch(/past the right edge/)
    },
    120000,
  )

  it.skipIf(!chrome)(
    'puts live frames in the index with --live',
    () => {
      git(dir, 'init', '-q')
      const round = join(dir, '.swatches', 'r1')
      mkdirSync(round, { recursive: true })
      option(join(round, 'a.html'), 'A', '', 'serif')
      option(join(round, 'b.html'), 'B', '', 'serif')
      const result = run(sheet, [round, '--live', '--widths', '600'], dir)
      expect(result.status, result.stderr).toBe(0)
      expect(survivors(round)).toEqual([])
      const index = readFileSync(join(round, 'index.html'), 'utf8')
      expect(index).toContain('<iframe src="a.html"')
      expect(index).not.toContain('data:image/png')
    },
    120000,
  )
})
