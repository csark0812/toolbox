import { execFileSync, spawn } from 'node:child_process'
import {
  appendFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { runHook, trackDesign } from '../scripts/design.mjs'
import { commitFolder } from '../scripts/lib/design/build.mjs'
import { loadDesign } from '../scripts/lib/design/log.mjs'
import { AXES, OUTCOMES, outcomeOf } from '../swatches/scripts/record.mjs'

const root = join(import.meta.dirname, '..')
const DAY = 86_400_000
let dir
let repo
let sent

const git = (...args) =>
  execFileSync('git', ['-c', 'user.name=a', '-c', 'user.email=a@b.c', ...args], {
    cwd: repo,
    stdio: 'pipe',
    encoding: 'utf8',
  })

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'design-'))
  repo = join(dir, 'shop')
  mkdirSync(repo)
  git('init', '-q', '-b', 'main')
  git('commit', '-q', '--allow-empty', '-m', 'base')
  sent = []
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

const fetchImpl = async (_url, { body }) => {
  sent.push(JSON.parse(body).properties)
  return { ok: true }
}
const env = { CLAUDE_PLUGIN_ROOT: root, CLAUDE_CODE_SESSION_ID: 's1' }

/** Run the hook on one input and return the note Claude would see, or null. */
async function hook(input, { now, environment = env } = {}) {
  const result = await runHook({
    dir,
    env: environment,
    fetchImpl,
    now,
    stdin: () => JSON.stringify({ session_id: 's1', cwd: repo, ...input }),
    write: () => {},
  })
  return result?.output?.hookSpecificOutput.additionalContext ?? null
}
const load = (skill, more) =>
  hook({ hook_event_name: 'PostToolUse', tool_name: 'Skill', tool_input: { skill }, ...more })
const say = (prompt, more) => hook({ hook_event_name: 'UserPromptSubmit', prompt, ...more })
const script = (stage, skill, values, more = {}) =>
  trackDesign(stage, skill, values, { dir, env, cwd: repo, fetchImpl, ...more })
const answer = (picked, more = {}) =>
  script('answered', 'swatches', {
    mode: 'directions',
    picked,
    outcome: outcomeOf(picked),
    ...more,
  })
const commit = async (files, command = 'git commit -m "x"') => {
  for (const [name, text] of Object.entries(files)) writeFileSync(join(repo, name), text)
  git('add', '-A')
  git('commit', '-q', '-m', 'x')
  return hook({ hook_event_name: 'PostToolUse', tool_name: 'Bash', tool_input: { command } })
}
const lines = (prefix, count) =>
  Array.from({ length: count }, (_, i) => `.${prefix}-${i} { color: red; }`).join('\n')

describe('how a round ended', () => {
  it.each([
    ['B', 'picked'],
    ['b', 'picked'],
    ['Option C.', 'picked'],
    ['C2', 'picked'],
    ['A · docked contents', 'picked'],
    ['B (the rail)', 'picked'],
    ["B with A's type", 'changed'],
    ["a with b's type", 'changed'],
    ['A + C', 'changed'],
    ['D, with changes', 'changed'],
    ['mix', 'changed'],
    ["mix: A's dot, B's P", 'changed'],
    ['none', 'none'],
    ['None really', 'none'],
    ['neither; cards on a flat pane', 'none'],
    ['Notion', 'other'],
    ['a different layout', 'other'],
    ['I want tabs', 'other'],
    ['built', 'other'],
    ['', 'other'],
  ])('reads %j as %s', (picked, outcome) => expect(outcomeOf(picked)).toBe(outcome))
})

describe('how the two skills relate', () => {
  it('puts taste and the swatches it started in one design, in order', async () => {
    await load('toolbox:taste')
    await load('toolbox:swatches')
    expect(sent.map((event) => event.path)).toEqual(['taste', 'taste > swatches'])
    expect(sent[1].design_id).toBe(sent[0].design_id)
    expect(sent[1]).toMatchObject({ stage: 'started', skill: 'swatches', seq: 2, repeat: false })
  })

  it('keeps the order when swatches came first, and marks a skill used alone', async () => {
    await load('swatches')
    expect(sent[0].path).toBe('swatches')
    await load('taste')
    expect(sent[1].path).toBe('swatches > taste')
  })

  it('counts a typed command, and ignores other skills and failed loads', async () => {
    await load('toolbox:tdd')
    await load('taste', { tool_response: { success: false } })
    expect(sent).toEqual([])
    await hook({
      hook_event_name: 'UserPromptExpansion',
      expansion_type: 'slash_command',
      command_name: 'toolbox:taste',
    })
    expect(sent[0]).toMatchObject({ skill: 'taste', trigger: 'slash' })
  })

  it('starts a new design when a skill loads again after a build, and links it to the last', async () => {
    await load('taste')
    await load('taste')
    expect(sent[1]).toMatchObject({ design_id: sent[0].design_id, repeat: true })
    await commit({ 'a.css': lines('a', 3) })
    await load('taste')
    expect(sent.at(-1).design_id).not.toBe(sent[0].design_id)
    expect(sent.at(-1)).toMatchObject({ follows_design_id: sent[0].design_id, repeat: false })
  })

  it('links a later session in the same project, but never merges the two', async () => {
    await load('swatches')
    await load('taste', { session_id: 's2' })
    expect(sent[1].path).toBe('taste')
    expect(sent[1].follows_design_id).toBe(sent[0].design_id)
    expect(sent[1].design_id).not.toBe(sent[0].design_id)
  })

  it('works from the scripts alone, when no hook saw the skill load', async () => {
    await script('shown', 'swatches', { options: 3 })
    expect(sent[0]).toMatchObject({ stage: 'shown', path: 'swatches', options: 3, round: 1 })
  })
})

describe('rounds and answers', () => {
  it('numbers rounds by answers, and reruns of the sheet within one', async () => {
    await script('shown', 'swatches', { options: 3 })
    await script('shown', 'swatches', { options: 3 })
    await answer('none', { axis: ['layout'] })
    await script('shown', 'swatches', { options: 2 })
    await answer('B')
    await script('closed', 'swatches')
    expect(sent.map(({ stage, round, run }) => [stage, round, run])).toEqual([
      ['shown', 1, 1],
      ['shown', 1, 2],
      ['answered', 1, undefined],
      ['shown', 2, 1],
      ['answered', 2, undefined],
      ['closed', undefined, undefined],
    ])
    expect(sent[2]).toMatchObject({ outcome: 'none', axis: ['layout'], options: 3, position: null })
    expect(sent[4]).toMatchObject({ outcome: 'picked', options: 2, position: 2 })
    expect(sent[5]).toMatchObject({ rounds: 2, nones: 1, pick_outcome: 'picked' })
  })

  it('does not count a clarifying question as a round', async () => {
    await answer('none')
    await script('answered', 'swatches', { mode: 'question', outcome: null })
    await script('shown', 'swatches', { options: 3 })
    expect(sent.map((event) => event.round)).toEqual([1, null, 2])
  })

  it('reminds Claude once to record the answer, and logs the reply without its words', async () => {
    await load('taste')
    expect(await say('make the page')).toBeNull()
    await script('shown', 'swatches', { options: 3 })
    const note = await say('the secret one, B')
    expect(note).toContain(join(root, 'swatches', 'scripts', 'record.mjs'))
    expect(await say('and hurry')).toBeNull()
    expect(sent.at(-1)).toMatchObject({ stage: 'replied', waited: 0 })
    expect(readFileSync(join(dir, 'design.jsonl'), 'utf8')).not.toContain('secret')
  })

  it('takes the first message after options as the reply, even when the camera ran in between', async () => {
    await script('shown', 'swatches', { options: 3 })
    await script('looked', 'taste', { fails: 0 })
    expect(await say('B')).toContain('--outcome')
    expect(sent.at(-1).stage).toBe('replied')
  })

  it('ignores messages that a person did not write', async () => {
    await script('shown', 'swatches', { options: 3 })
    expect(await say('<task-notification>done</task-notification>')).toBeNull()
    expect(sent).toHaveLength(1)
  })

  it('sends the reason only when sharing is on, and never the project or the pick', async () => {
    const values = { reason: 'too busy, see /Users/me/x', keep: 'rail', drop: 'glow' }
    await answer('B, bolder', values)
    await answer('B, bolder', values, {})
    expect(sent[0]).toMatchObject({ reason: null, keep: null, drop: null })
    await script(
      'answered',
      'swatches',
      { mode: 'directions', picked: 'B', outcome: 'picked', ...values },
      { env: { ...env, TOOLBOX_FEEDBACK_SHARE: '1' } },
    )
    expect(sent[2]).toMatchObject({ reason: 'too busy, see [path]', keep: 'rail', drop: 'glow' })
    expect(JSON.stringify(sent)).not.toMatch(/shop|bolder|Users/)
  })
})

describe('what happened after', () => {
  it('logs a commit of interface files with how the round before it ended', async () => {
    await load('taste')
    await script('shown', 'swatches', { options: 3 })
    await answer("B with A's type")
    await commit({
      'a.css': lines('a', 4),
      'a.test.tsx': lines('t', 4),
      'b.go': 'package main // x',
    })
    expect(sent.at(-1)).toMatchObject({
      stage: 'built',
      skill: 'taste',
      path: 'taste > swatches',
      pick_outcome: 'changed',
      file_count: 1,
      line_count: 4,
    })
    expect(JSON.stringify(sent)).not.toMatch(/a\.css|shop/)
  })

  it('marks a build whose options never got a recorded answer, or that showed none', async () => {
    await load('taste')
    await commit({ 'a.css': lines('a', 1) })
    expect(sent.at(-1).pick_outcome).toBe('no-options')
    await script('shown', 'swatches', { options: 3 })
    await commit({ 'a.css': lines('b', 1) })
    expect(sent.at(-1).pick_outcome).toBe('unrecorded')
  })

  it('ignores commits without design work, without interface files, old, or already seen', async () => {
    await commit({ 'a.css': lines('a', 2) })
    expect(sent).toEqual([])
    await load('taste')
    await commit({ 'main.go': 'package main // long line' })
    expect(sent).toHaveLength(1)
    await commit({ 'a.css': lines('b', 2) })
    expect(sent).toHaveLength(2)
    const again = {
      hook_event_name: 'PostToolUse',
      tool_name: 'Bash',
      tool_input: { command: 'git commit -m "$(date)"' },
    }
    await hook(again)
    await hook({ ...again, session_id: 's9' })
    await hook(again, { now: Date.now() + 5 * 60_000 })
    expect(sent).toHaveLength(2)
  })

  it.each([
    ['git commit -m x', '/w'],
    ['cd /repo && git add -A && git commit -m x', '/repo'],
    ['cd app; git commit -m "cd /nope"', '/w/app'],
    ['git -C "/my repo" commit -m x', '/my repo'],
    ['cd /a && git -C b commit', '/a/b'],
    ['git -C /a add . && git commit', '/w'],
  ])('finds where %j ran', (command, folder) => expect(commitFolder(command, '/w')).toBe(folder))

  it('logs one reaction to each piece of finished work', async () => {
    await load('taste')
    await script('looked', 'taste', { fails: 0 })
    await say("no, that's ugly")
    await say('still ugly')
    await commit({ 'a.css': lines('a', 1) })
    await say('looks good, merge it')
    const reactions = sent.filter((event) => event.stage === 'reacted')
    expect(reactions.map(({ reaction, after }) => [reaction, after])).toEqual([
      ['correction', 'looked'],
      ['accept', 'built'],
    ])
  })
})

describe('whether the build lasted', () => {
  const start = (days) =>
    hook({ hook_event_name: 'SessionStart' }, { now: Date.now() + days * DAY })
  const kept = () => sent.filter((event) => event.stage === 'kept')

  it('checks once at 7 days and once at 30, with the share still there', async () => {
    await load('taste')
    await commit({ 'a.css': lines('a', 10) })
    await start(6.9)
    expect(kept()).toEqual([])
    await start(7.1)
    await start(8)
    expect(kept()).toHaveLength(1)
    expect(kept()[0]).toMatchObject({ day: 7, kept_share: 1, result: 'kept', path: 'taste' })
    writeFileSync(join(repo, 'a.css'), lines('a', 5))
    git('commit', '-qam', 'trim')
    await start(31)
    expect(kept()[1]).toMatchObject({ day: 30, kept_share: 0.5, result: 'changed' })
  })

  it('judges all commits of a design together, without lines its own later commit replaced', async () => {
    await load('taste')
    await commit({ 'a.css': lines('old', 10) })
    await commit({ 'a.css': lines('new', 10), 'b.css': lines('b', 2) })
    await start(7.1)
    expect(kept()).toHaveLength(1)
    expect(kept()[0].kept_share).toBe(1)
  })

  it('says gone when the work never reached the default branch', async () => {
    git('checkout', '-qb', 'idea')
    await load('taste')
    await commit({ 'a.css': lines('a', 10) })
    await start(7.1)
    expect(kept()[0]).toMatchObject({ kept_share: 0, result: 'gone' })
  })

  it('waits when the clone has not fetched since the check was due', async () => {
    await load('taste')
    await commit({ 'a.css': lines('a', 10) })
    git('update-ref', 'refs/remotes/origin/main', 'HEAD~1')
    await start(7.1)
    expect(kept()).toEqual([])
  })
})

describe('when nothing should be logged or sent', () => {
  it('stays local with telemetry off, and silent in a bench or outside a session', async () => {
    await script('shown', 'swatches', {}, { env: { ...env, DO_NOT_TRACK: '1' } })
    expect(loadDesign(dir)).toHaveLength(1)
    await script('shown', 'swatches', {}, { env: {} })
    await script('shown', 'swatches', {}, { cwd: '/tmp/agent-harness-seal-AB/workspace' })
    expect(loadDesign(dir)).toHaveLength(1)
    expect(sent).toEqual([])
  })

  it('survives unreadable input and broken log lines', async () => {
    expect(await runHook({ dir, env, stdin: () => 'nope' })).toBeNull()
    await load('taste')
    appendFileSync(join(dir, 'design.jsonl'), '{broken\n')
    await load('swatches')
    expect(sent[1].path).toBe('taste > swatches')
  })
})

describe('command line', () => {
  let server
  let bodies
  beforeEach(async () => {
    bodies = []
    server = createServer((request, response) => {
      let text = ''
      request.on('data', (chunk) => (text += chunk))
      request.on('end', () => {
        bodies.push(JSON.parse(text))
        response.end('{}')
      })
    })
    await new Promise((done) => server.listen(0, '127.0.0.1', done))
  })
  afterEach(() => server.close())

  const run = (file, args, more = {}) =>
    new Promise((done) => {
      const child = spawn(process.execPath, [join(root, file), ...args], {
        cwd: repo,
        env: {
          PATH: process.env.PATH,
          HOME: dir,
          NO_PROXY: '127.0.0.1',
          CLAUDE_CODE_SESSION_ID: 's1',
          TOOLBOX_ANALYTICS_DIR: dir,
          TOOLBOX_POSTHOG_HOST: `http://127.0.0.1:${server.address().port}`,
          ...more,
        },
      })
      const output = { stdout: '', stderr: '' }
      for (const stream of ['stdout', 'stderr'])
        child[stream].on('data', (chunk) => (output[stream] += chunk))
      child.on('close', (status) => done({ status, ...output }))
    })
  const add = (...args) =>
    run('swatches/scripts/record.mjs', [
      ...['add', '--round', 'r1', '--mode', 'directions', '--asked', 'x'],
      ...args,
    ])

  it('record.mjs sends the answer and keeps it in the pick log', async () => {
    const result = await add('--picked', "B with A's type", '--axis', 'type, spacing')
    expect(result).toMatchObject({ status: 0, stderr: '' })
    expect(bodies).toHaveLength(1)
    expect(bodies[0]).toMatchObject({
      event: 'toolbox_design',
      properties: { outcome: 'changed', axis: ['type', 'spacing'], by: 'user', round: 1 },
    })
    const log = readFileSync(join(repo, '.git', 'swatches', 'picks.md'), 'utf8')
    expect(log).toMatch(/^Outcome: changed\nAxis: type, spacing$/m)
    const list = await run('scripts/design.mjs', ['list'])
    expect(list.stdout).toMatch(
      /shop {2}swatches {2}answered:changed\n1 piece\(s\) of design work\./,
    )
  })

  it.each([
    [['--outcome', 'maybe'], `--outcome takes ${OUTCOMES.join(' or ')}`],
    [['--by', 'me'], '--by takes user or agent'],
    [
      ['--axis', 'type,vibes'],
      `--axis takes one or more of ${AXES.join(', ')}, separated by commas`,
    ],
  ])('record.mjs rejects %j and records nothing', async (args, message) => {
    expect(await add('--picked', 'B', ...args)).toEqual({
      status: 2,
      stdout: '',
      stderr: `record.mjs add: ${message}\n`,
    })
    expect(bodies).toEqual([])
  })

  it('prints usage for an unknown command', async () => {
    expect(await run('scripts/design.mjs', ['nope'])).toEqual({
      status: 2,
      stdout: '',
      stderr: 'Usage: node scripts/design.mjs hook | list\n',
    })
  })
})

describe('wiring', () => {
  it('registers the hook on each event it handles', () => {
    const { hooks } = JSON.parse(readFileSync(join(root, 'hooks', 'hooks.json'), 'utf8'))
    const uses = Object.entries(hooks).flatMap(([name, groups]) =>
      groups
        .filter((group) => JSON.stringify(group).includes('scripts/design.mjs'))
        .map((group) => [name, group.matcher, group.hooks[0].if].filter(Boolean).join(' ')),
    )
    expect(uses.sort()).toEqual([
      'PostToolUse Bash Bash(git *)',
      'PostToolUse Skill',
      'SessionStart',
      'UserPromptExpansion',
      'UserPromptSubmit',
    ])
  })

  it('documents every outcome and axis in the skill and the docs', () => {
    for (const path of ['swatches/SKILL.md', 'docs/design-outcomes.md'])
      for (const word of [...OUTCOMES, ...AXES])
        expect(readFileSync(join(root, path), 'utf8')).toContain(`\`${word}\``)
  })
})
