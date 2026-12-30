import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { runHook, runRecord } from '../scripts/feedback.mjs'
import { failureKey, promptSignal, typedText } from '../scripts/lib/feedback/detect.mjs'
import {
  cleanLesson,
  KINDS,
  LESSON_MAX,
  lessonsFor,
  loadFeedback,
  projectOf,
} from '../scripts/lib/feedback/store.mjs'

const root = join(import.meta.dirname, '..')
const script = join(root, 'scripts', 'feedback.mjs')
const fixture = (name) =>
  JSON.parse(
    readFileSync(join(root, 'agent-suites/fixtures/skill-usage/hooks', `${name}.json`), 'utf8'),
  )
let dir
let sent

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'feedback-'))
  sent = []
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

const fetchImpl = async (_url, { body }) => {
  sent.push(JSON.parse(body))
  return { ok: true }
}
const base = { session_id: 's1', cwd: '/work/shop' }
const env = { CLAUDE_PLUGIN_ROOT: root }

/** Run the hook on one input and return the note Claude would see, or null. */
async function hook(input, environment = env) {
  const result = await runHook({
    dir,
    env: environment,
    fetchImpl,
    stdin: () => JSON.stringify({ ...base, ...input }),
    write: () => {},
  })
  return result?.output?.hookSpecificOutput.additionalContext ?? null
}
const say = (prompt, more = {}) => hook({ hook_event_name: 'UserPromptSubmit', prompt, ...more })
const load = (skill, more = {}) =>
  hook({ hook_event_name: 'PostToolUse', tool_name: 'Skill', tool_input: { skill }, ...more })
const fail = (command, error, more = {}) =>
  hook({ ...fixture('bash-failure'), ...base, tool_input: { command }, error, ...more })
const record = (args, more = {}) =>
  runRecord(args, { dir, env: {}, cwd: '/work/shop', fetchImpl, ...more })

describe('what counts as a correction', () => {
  it.each([
    "no, that's not what I meant",
    'I don’t like the spacing',
    'i dont like this',
    'None really',
    'this is still broken',
    'it doesnt work on my phone',
    'You forgot the empty state',
    'why did you delete the test?',
    'sometimes it takes certain things I say too literally',
    `${'Some context about the page. '.repeat(20)} Also, your design sucks. There is that.`,
  ])('flags %j', (text) => expect(promptSignal(text)).toBe('correction'))

  it.each([
    'looks good, merge it',
    'add a page that lists the authors',
    'can you explain how the cache works?',
    'Cool. Yeah, we can go ahead and build it. I am excited to see where it goes.',
    'Done. Stop all work and merge where we are at',
    "I can make the picks. That's good.",
    `Build the export page. ${'Details here. '.repeat(40)} It is still broken in Safari 12.`,
  ])('leaves %j alone', (text) => expect(promptSignal(text)).toBeNull())

  it('tells a miss and a request apart from a plain correction', () => {
    expect(promptSignal('code review should have caught this')).toBe('missed')
    expect(promptSignal('review shoulda caught something here')).toBe('missed')
    expect(promptSignal('record some feedback: too many words')).toBe('request')
  })
})

describe('who typed the message', () => {
  const wake = (tag, text) =>
    `<wake reason="mention"><project><thread><message ${tag} id="1">${text}</message></thread></project></wake>`

  it("reads only the human's own message in a project thread", () => {
    expect(typedText(wake('trigger="true" from="human"', 'don&#39;t like it'))).toBe(
      "don't like it",
    )
    expect(typedText(wake('trigger="true" from="system"', 'that is wrong'))).toBe('')
    expect(typedText(wake('from="human"', 'an older message'))).toBe('')
  })

  it('ignores relays, notifications, reminders and pasted text', () => {
    expect(typedText('<relay from="coordinator">no, wrong</relay>')).toBe('')
    expect(typedText('<task-notification>no</task-notification>')).toBe('')
    expect(typedText('<system-reminder>wrong</system-reminder>go on')).toBe('go on')
    expect(typedText('fix it <pasted_content id="a">wrong</pasted_content id="a">')).toBe('fix it')
    expect(typedText(undefined)).toBe('')
  })
})

describe('correction hook', () => {
  it('never flags the first message, which has no work to correct', async () => {
    expect(await say("don't use tabs in this repo")).toBeNull()
    expect(loadFeedback(dir)).toEqual([])
  })

  it('logs a detected signal with no text, and tells Claude how to record the lesson', async () => {
    await say('build the page')
    await load('toolbox:tdd')
    const note = await say("I don't like the secret-plan layout")
    expect(note).toContain(`node "${script}" record --source auto`)
    expect(note).toContain('Toolbox skills used so far: tdd.')
    expect(note).not.toContain('Want me to record')
    expect(readFileSync(join(dir, 'feedback.jsonl'), 'utf8')).not.toContain('secret-plan')
    expect(sent).toHaveLength(1)
    expect(sent[0]).toMatchObject({
      event: 'toolbox_feedback',
      properties: {
        stage: 'detected',
        kind: 'correction',
        skills_used: ['tdd'],
        lesson: null,
        install: 'plugin',
      },
    })
    expect(JSON.stringify(sent)).not.toMatch(/secret-plan|shop/)
  })

  it('offers to record feedback on the second correction only', async () => {
    await say('build the page')
    await say('no, wrong')
    expect(await say('still wrong')).toContain('Want me to record more feedback on this?')
    expect(await say('still wrong')).not.toContain('Want me to record')
  })

  it('asks for the skill that missed it when the user says a check should have', async () => {
    await say('ship it')
    const note = await say('review should have caught that')
    expect(note).toContain('--source latent')
    expect(sent[0].properties.kind).toBe('missed')
  })

  it('handles a request to record feedback, even as the first message, without logging one', async () => {
    expect(await say('record feedback: too wordy')).toContain('--source manual')
    expect(sent).toEqual([])
  })

  it('does nothing when turned off, in a bench session, or on unreadable input', async () => {
    await say('build it')
    expect(await say('no, wrong')).not.toBeNull()
    const input = { hook_event_name: 'UserPromptSubmit', prompt: 'no, wrong' }
    expect(await hook(input, { ...env, TOOLBOX_FEEDBACK: '0' })).toBeNull()
    expect(await hook({ ...input, cwd: '/tmp/agent-harness-seal-AB/workspace' })).toBeNull()
    expect(await runHook({ dir, env, stdin: () => 'not json' })).toBeNull()
  })

  it('keeps the signal local when telemetry is off', async () => {
    const off = { ...env, DO_NOT_TRACK: '1' }
    const input = (prompt) => ({ hook_event_name: 'UserPromptSubmit', prompt })
    await hook(input('build it'), off)
    await hook(input('no, wrong'), off)
    expect(loadFeedback(dir)).toHaveLength(1)
    expect(sent).toEqual([])
  })
})

describe('repeated failure hook', () => {
  it('fires once, on the third failure with the same output apart from numbers', async () => {
    expect(await fail('npm test', 'Exit code 1\n1 failed in 210ms')).toBeNull()
    expect(await fail('npm test', 'Exit code 1\n1 failed in 215ms')).toBeNull()
    expect(await fail('npm test', 'Exit code 1\n1 failed in 99ms')).toContain('--kind stuck')
    expect(await fail('npm test', 'Exit code 1\n1 failed in 98ms')).toBeNull()
    expect(sent.map((body) => body.properties.kind)).toEqual(['stuck'])
  })

  it('treats different output as progress, and ignores interrupts', async () => {
    for (const name of ['adds', 'removes', 'lists']) {
      expect(await fail('npm test', `Exit code 1\nFAIL ${name}`)).toBeNull()
      expect(await fail('sleep 9', 'stopped', { is_interrupt: true })).toBeNull()
    }
    expect(failureKey({ command: 'a', error: 'x' })).not.toBe(
      failureKey({ command: 'b', error: 'x' }),
    )
  })

  it("does not add one subagent's failures to another's", async () => {
    for (const agent_id of ['a', 'b', 'c'])
      expect(await fail('npm test', 'Exit code 1', { agent_id })).toBeNull()
  })
})

describe('replaying lessons', () => {
  it('shows a skill its own lessons when it loads, by tool or typed command', async () => {
    await record(['--kind', 'design', '--skill', 'toolbox:taste', '--lesson', 'Check phone width'])
    expect(await load('toolbox:taste')).toContain('- Check phone width')
    const slash = { ...fixture('slash-expansion'), command_name: 'toolbox:taste', ...base }
    expect(await hook(slash)).toContain('- Check phone width')
    expect(await load('toolbox:tdd')).toBeNull()
    expect(await load('page-shot')).toBeNull()
  })

  it('still shows lessons recorded before a skill was renamed', () => {
    const entry = (skill) => ({ stage: 'recorded', skill, scope: 'all', lesson: `From ${skill}` })
    const entries = [entry('evidence-based-debugging'), entry('tdd')]
    expect(lessonsFor(entries, { skill: 'fix-bug' }).map(({ lesson }) => lesson)).toEqual([
      'From evidence-based-debugging',
    ])
  })

  it('shows general lessons at session start, and nothing when there are none', async () => {
    const start = { hook_event_name: 'SessionStart', source: 'startup' }
    expect(await hook(start)).toBeNull()
    await record(['--kind', 'scope', '--lesson', 'Change only what was asked'])
    expect(await hook(start)).toContain('- Change only what was asked')
  })

  it('keeps a lesson to its project unless it was recorded for everywhere', async () => {
    const start = { hook_event_name: 'SessionStart', cwd: '/work/other' }
    await record(['--kind', 'scope', '--lesson', 'Local rule'])
    expect(await hook(start)).toBeNull()
    await record(['--kind', 'scope', '--lesson', 'Shared rule', '--everywhere'])
    expect(await hook(start)).toMatch(/- Shared rule$/)
  })

  it('merges near-identical lessons, puts repeated ones first and stops at five', () => {
    const entry = (lesson) => ({ stage: 'recorded', skill: null, scope: 'all', lesson })
    const words = ['alpha', 'bravo', 'delta', 'gamma', 'omega', 'sigma']
    const lessons = lessonsFor([
      entry('Open the page on a phone first'),
      entry('open the page on a phone first.'),
      ...words.map((word) => entry(`${word} ${word}one ${word}two`)),
    ])
    expect(lessons).toHaveLength(5)
    expect(lessons[0]).toMatchObject({ lesson: 'open the page on a phone first.', times: 2 })
    expect(lessons[1].lesson).toMatch(/^sigma/)
  })

  it('asks who missed the defect when a debugging skill loads', async () => {
    expect(await load('toolbox:fix-bug')).toContain('--source latent')
  })

  it('shares lessons between worktrees of one repository', () => {
    const repo = join(dir, 'shop')
    mkdirSync(repo)
    const git = (...args) => execFileSync('git', args, { cwd: repo, stdio: 'ignore' })
    git('init')
    git('-c', 'user.name=a', '-c', 'user.email=a@b.c', 'commit', '--allow-empty', '-m', 'x')
    git('worktree', 'add', join(dir, 'elsewhere'))
    expect(projectOf(join(dir, 'elsewhere'))).toBe('shop')
  })
})

describe('recording', () => {
  it('sends categories but not the words, unless sharing is on', async () => {
    const args = ['--kind', 'false-done', '--skill', 'tdd', '--lesson', 'Run it before saying done']
    await record(args)
    await record([...args, '--share'])
    await record(args, { env: { TOOLBOX_FEEDBACK_SHARE: '1' } })
    expect(sent.map((body) => body.properties.lesson)).toEqual([
      null,
      'Run it before saying done',
      'Run it before saying done',
    ])
    expect(sent[0].properties).toMatchObject({
      stage: 'recorded',
      source: 'manual',
      kind: 'false-done',
      skill: 'tdd',
      scope: 'project',
      has_lesson: true,
    })
    expect(JSON.stringify(sent)).not.toContain('shop')
  })

  it.each([
    [['--lesson', 'x'], /--kind must be one of/],
    [['--kind', 'bad'], /--kind must be one of/],
    [['--kind', 'scope', '--source', 'guess'], /--source must be one of/],
    [['--kind', 'scope', '--skill', 'nope'], /--skill must be one of/],
  ])('rejects %j and stores nothing', async (args, message) => {
    await expect(record(args)).rejects.toThrow(message)
    expect(existsSync(join(dir, 'feedback.jsonl'))).toBe(false)
  })

  it('strips links, addresses, home paths and tokens, and caps the length', () => {
    expect(
      cleanLesson(
        'See https://a.b/c?d or me@x.com\nin /Users/me/app/x.ts with build-7f3a-90bc-41de-8a2b-55aa',
      ),
    ).toBe('See [link] or [email] in [path] with [token]')
    expect(cleanLesson('x'.repeat(999))).toHaveLength(LESSON_MAX)
    expect(cleanLesson('  \n ')).toBeNull()
  })
})

describe('command line', () => {
  const run = (...args) =>
    spawnSync(process.execPath, [script, ...args], {
      encoding: 'utf8',
      cwd: dir,
      env: { ...process.env, TOOLBOX_ANALYTICS_DIR: join(dir, 'data'), TOOLBOX_TELEMETRY: '0' },
    })

  it('records, lists and deletes a lesson', () => {
    const recorded = run('record', '--kind', 'scope', '--lesson', 'Do less')
    const id = recorded.stdout.match(/^Recorded feedback (\S{8}) /)[1]
    expect(recorded.stdout).toBe(
      `Recorded feedback ${id} (scope); telemetry is off, so nothing was sent.\n`,
    )
    expect(run('list').stdout).toMatch(new RegExp(`^${id} .*Do less\n1 recorded, 0 detected`))
    expect(run('forget', id).stdout).toBe(`Deleted feedback ${id} from this machine.\n`)
    expect(run('list').stdout).toBe('0 recorded, 0 detected by hooks.\n')
  })

  it('fails with a message and exit code', () => {
    expect(run('record')).toMatchObject({ status: 1, stdout: '' })
    expect(run('forget', 'nope')).toMatchObject({
      status: 1,
      stderr: 'No feedback has the id nope\n',
    })
    expect(run('nope').status).toBe(2)
  })
})

describe('wiring', () => {
  it('registers the hook on each event it handles', () => {
    const { hooks } = JSON.parse(readFileSync(join(root, 'hooks', 'hooks.json'), 'utf8'))
    const events = Object.entries(hooks)
      .filter(([, groups]) => JSON.stringify(groups).includes('scripts/feedback.mjs'))
      .map(([name]) => name)
    expect(events.sort()).toEqual([
      'PostToolUse',
      'PostToolUseFailure',
      'SessionStart',
      'UserPromptExpansion',
      'UserPromptSubmit',
    ])
  })

  it('documents every kind in the skill and the docs', () => {
    for (const path of ['lessons/SKILL.md', 'docs/feedback.md'])
      for (const kind of KINDS)
        expect(readFileSync(join(root, path), 'utf8')).toContain(`\`${kind}\``)
  })
})
