import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  annotateReadme,
  readmeSummary,
  setMarkersAside,
  splitArm,
  stripMarkers,
} from '../scripts/lib/skeleton-arm.mjs'
import { maskSkeleton, oneFactorApart, planPairs } from '../scripts/lib/skill-bench-material.mjs'
import {
  buildFactorialReport,
  cellOf,
  FACTORIAL_ARMS,
  factorialEffects,
  factorialSteps,
  judgedEffects,
  runShape,
} from '../scripts/skill-bench-factorial.mjs'

const [T0, T1, P0, P1] = FACTORIAL_ARMS

describe('Skeleton arms', () => {
  it('splits the +skeleton suffix from the skill arm', () => {
    expect(splitArm('full+skeleton')).toEqual({ base: 'full', skeleton: true })
    expect(splitArm('pack:pstack@poteto-mode+skeleton')).toEqual({
      base: 'pack:pstack@poteto-mode',
      skeleton: true,
    })
    expect(splitArm('pack:pstack@poteto-mode')).toEqual({
      base: 'pack:pstack@poteto-mode',
      skeleton: false,
    })
    expect(cellOf(P1)).toEqual({ pack: 'pack', skeleton: true })
  })

  it('annotates a README and strips it back byte for byte', () => {
    for (const readme of [
      '# Fish van\n\nCustomer list for the van. It goes out on Tuesdays.\n\n## Usage\n',
      '# Tight\nNo blank line after the title.\n',
      '# Only a title\n',
    ]) {
      const annotated = annotateReadme(readme, 'projects/fish-van', ['src', 'bin'])
      expect(annotated).toContain(
        '<!-- review-deps: paths=projects/fish-van/src/**,projects/fish-van/bin/**,projects/fish-van/package.json -->',
      )
      expect(stripMarkers(annotated)).toBe(readme)
    }
  })

  it('sets markers aside for a hidden check without dirtying a clean tree', () => {
    const dir = mkdtempSync(join(tmpdir(), 'markers-'))
    const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' })
    const plain = '# Bread club\n\nLoaves by subscription.\n'
    const annotated = annotateReadme(plain, 'projects/bread-club', ['src'])
    writeFileSync(join(dir, 'README.md'), annotated)
    git('init', '-q')
    git('add', '.')
    git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'base')
    const restore = setMarkersAside(dir)
    expect(readFileSync(join(dir, 'README.md'), 'utf8')).toBe(plain)
    expect(git('status', '--porcelain')).toBe('')
    restore()
    expect(readFileSync(join(dir, 'README.md'), 'utf8')).toBe(annotated)
    // A README the agent changed stays visible to Git while the markers are aside.
    writeFileSync(join(dir, 'README.md'), `${annotated}More.\n`)
    const again = setMarkersAside(dir)
    expect(git('status', '--porcelain')).toContain('README.md')
    again()
  })

  it('summarises a README by its first prose sentence', () => {
    expect(readmeSummary('# Co-op\n\n- `a`: list\n\nOrders for the co-op. More.\n')).toBe(
      'Orders for the co-op',
    )
  })
})

describe('factorial judging', () => {
  it('pairs only arms one factor apart', () => {
    expect(oneFactorApart(T0, T1)).toBe(true)
    expect(oneFactorApart(T0, P0)).toBe(true)
    expect(oneFactorApart(T1, P1)).toBe(true)
    expect(oneFactorApart(T0, P1)).toBe(false)
    expect(oneFactorApart(T1, P0)).toBe(false)
    const runs = FACTORIAL_ARMS.flatMap((arm) =>
      [0, 1].map((repetition) => ({ task: 't', arm, repetition })),
    )
    const pairs = planPairs(runs, [...FACTORIAL_ARMS].sort(), { matched: true, factorial: true })
    expect(pairs).toHaveLength(4 * 2)
  })

  it('names Skeleton neutrally for the judge', () => {
    expect(maskSkeleton('npx --no-install skeleton context "fees" && cat skeleton.toml')).toBe(
      'npx --no-install <tool> context "fees" && cat <tool>.toml',
    )
    expect(maskSkeleton('a skeleton loader while data loads')).toBe(
      'a skeleton loader while data loads',
    )
  })
})

/** Runs where Skeleton halves tokens under toolbox and leaves pstack alone. */
function syntheticRuns() {
  const runs = []
  for (let t = 0; t < 6; t++)
    for (const arm of FACTORIAL_ARMS)
      for (let repetition = 0; repetition < 4; repetition++) {
        const base = 100000 * (1 + t) * (1 + repetition / 20)
        const tokens = arm === T1 ? base / 2 : base
        runs.push({
          task: `t${t}`,
          arm,
          repetition,
          tokens,
          durationMs: 60000,
          toolCalls: Array.from({ length: arm === T1 ? 5 : 10 }, () => ({
            name: 'Bash',
            args: {},
          })),
          hardCheck: { passed: true },
        })
      }
  return runs
}

describe('factorial effects', () => {
  it('recovers a token effect confined to one skill set as an interaction', () => {
    const { effects, tasks } = factorialEffects(syntheticRuns(), (run) => Math.log(run.tokens), {
      samples: 200,
    })
    expect(tasks).toBe(6)
    expect(Math.exp(effects.skeletonInToolbox.estimate)).toBeCloseTo(0.5, 5)
    expect(Math.exp(effects.skeletonInPack.estimate)).toBeCloseTo(1, 5)
    expect(Math.exp(effects.skeleton.estimate)).toBeCloseTo(Math.sqrt(0.5), 5)
    expect(Math.exp(effects.interaction.estimate)).toBeCloseTo(0.5, 5)
    expect(effects.interaction.upper).toBeLessThan(0)
  })

  it('leaves out tasks with an empty cell and infrastructure losses', () => {
    const runs = syntheticRuns().filter((run) => !(run.task === 't0' && run.arm === P1))
    runs.push({ task: 't1', arm: P1, repetition: 9, infrastructure: 'escape' })
    expect(factorialEffects(runs, (run) => Math.log(run.tokens), { samples: 10 }).tasks).toBe(5)
  })

  it('scores judged contrasts and their interaction', () => {
    const pair = (task, focus, other, winner) => {
      const [a, b] = [`${task}|${focus}|0`, `${task}|${other}|0`].sort()
      return {
        task,
        a,
        b,
        winner:
          winner === 'focus'
            ? `${task}|${focus}|0`
            : winner === 'other'
              ? `${task}|${other}|0`
              : 'tie',
      }
    }
    const resolved = [
      pair('t1', T1, T0, 'focus'),
      pair('t2', T1, T0, 'focus'),
      pair('t1', P1, P0, 'other'),
      pair('t2', P1, P0, 'tie'),
      pair('t1', T0, P0, 'focus'),
    ]
    const judged = judgedEffects(resolved, { samples: 100 })
    expect(judged.skeletonInToolbox).toMatchObject({ wins: 2, losses: 0, net: 1 })
    expect(judged.skeletonInPack).toMatchObject({ wins: 0, losses: 1, ties: 1, net: -0.5 })
    expect(judged.skeleton).toMatchObject({ wins: 2, losses: 1, ties: 1 })
    expect(judged.interaction.net).toBe(1.5)
    expect(judged.toolboxVsPackSkeletonOff).toMatchObject({ wins: 1, pairs: 1 })
  })

  it('counts Skeleton calls and document edits from a run', () => {
    expect(
      runShape({
        toolCalls: [
          { name: 'Bash', args: { command: 'npx --no-install skeleton context "fees"' } },
          { name: 'Bash', args: { command: 'node --test' } },
        ],
        diff: 'diff --git a/projects/x/README.md b/projects/x/README.md\n+x\ndiff --git a/projects/x/src/a.mjs b/projects/x/src/a.mjs\n',
      }),
    ).toEqual({ skeletonCalls: 1, contextCalls: 1, docEdits: 1 })
  })

  it('renders a report with every cell and effect row', () => {
    const { markdown, report } = buildFactorialReport('fx', syntheticRuns(), [])
    expect(report.cells.map((cell) => cell.arm)).toEqual(FACTORIAL_ARMS)
    expect(markdown).toContain('**Interaction**')
    expect(markdown).toContain('0.50x')
  })

  it('runs four arms, tops up, judges one-factor pairs, then reports', () => {
    const steps = factorialSteps({ taskset: 'holdout-v13', repeats: 4, workers: 4, id: 'fx' })
    expect(steps.map((step) => step[0])).toEqual([
      'scripts/fetch-pack.mjs',
      'scripts/skill-bench.mjs',
      'scripts/skill-bench.mjs',
      'scripts/skill-bench-judge.mjs',
      'scripts/skill-bench-factorial.mjs',
    ])
    expect(steps[1]).toContain(FACTORIAL_ARMS.join(','))
    expect(steps[3]).toEqual(['scripts/skill-bench-judge.mjs', 'fx', '--matched', '--factorial'])
  })
})
