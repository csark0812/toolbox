import { execFileSync } from 'node:child_process'
import {
  appendFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { readdirSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { loadTasks } from '../scripts/lib/skill-usage/tasks.mjs'
import { runTasks } from '../scripts/skill-usage.mjs'

const root = join(import.meta.dirname, '..')
const START = Date.parse('2026-12-01T10:00:00Z')
const DAY = 86_400_000
let dir
let repo
let transcript
let sent
let clock
let ids

beforeEach(() => {
  dir = realpathSync(mkdtempSync(join(tmpdir(), 'tasks-')))
  repo = join(dir, 'shop')
  transcript = join(dir, 'projects', '-work-shop', 's1.jsonl')
  mkdirSync(join(dir, 'projects', '-work-shop'), { recursive: true })
  mkdirSync(repo)
  sent = []
  clock = START
  ids = 0
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

const env = { CLAUDE_PLUGIN_ROOT: root }
const inCloud = { ...env, CLAUDE_CODE_REMOTE: 'true' }
const fetchImpl = async (_url, { body }) => {
  sent.push(JSON.parse(body))
  return { ok: true }
}
const run = (args, more = {}) =>
  runTasks(args, { dir, projectsDir: join(dir, 'projects'), env, fetchImpl, now: clock, ...more })
const hook = (input, more) =>
  run(['--hook'], {
    stdin: () => JSON.stringify({ session_id: 's1', cwd: '/work/shop', ...input }),
    ...more,
  })
const stop = (more) => hook({ hook_event_name: 'Stop', transcript_path: transcript }, more)

const line = (record, path = transcript) =>
  appendFileSync(
    path,
    `${JSON.stringify({
      sessionId: 's1',
      cwd: '/work/shop',
      uuid: `u${++ids}`,
      timestamp: new Date((clock += 1000)).toISOString(),
      ...record,
    })}\n`,
  )
const says = (content) => line({ type: 'user', message: { content } })
const answers = (path) =>
  line(
    {
      type: 'assistant',
      message: {
        id: `m${ids}`,
        model: 'm',
        content: [{ type: 'text', text: 'Done.' }],
        usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 85 },
      },
    },
    path,
  )
const uses = (name, input, { error = false, result = 'ok', id = `t${ids}`, path } = {}) => {
  line({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name, input }] } }, path)
  const block = { type: 'tool_result', tool_use_id: id, is_error: error, content: result }
  line({ type: 'user', message: { content: [block] } }, path)
}
const loads = (skill, more) => uses('Skill', { skill: `toolbox:${skill}` }, more)
const props = () => sent.map((body) => body.properties)

describe('one row per task', () => {
  it('records the skills in order, what happened, and what the person said next', async () => {
    says('Add a --json flag option to the export')
    loads('grill')
    uses('Edit', { file_path: '/work/shop/src/export.js' })
    loads('tdd')
    uses(
      'Bash',
      { command: `${'x=1; '.repeat(80)} npx vitest run | tail -5` },
      { result: '2 failed' },
    )
    uses('Bash', { command: 'npx vitest run' }, { result: '9 passed' })
    answers()
    says("No, that's wrong, it prints twice")
    answers()
    await stop()
    expect(props()[0]).toMatchObject({
      skills: ['grill', 'tdd'],
      path: 'grill > tdd',
      from: 'human',
      source: 'transcript',
      calls_before_skill: 0,
      edits_before_skill: 0,
      tests_run: 2,
      tests_failed: 1,
      last_test_passed: true,
      files_edited: 1,
      total_tokens: 100,
      reaction: 'correction',
    })
    expect(props()[1]).toMatchObject({ task_index: 1, skills: [], path: '', reaction: 'none' })
  })

  it('keeps a task without a skill, and names the skill it should have used', async () => {
    says('The export is broken, it crashes on empty orders')
    uses('Edit', { file_path: '/work/shop/src/export.js' })
    answers()
    await stop()
    expect(props()[0]).toMatchObject({
      skills: [],
      matched_skills: ['fix-bug'],
      missed_skills: ['fix-bug'],
      unlisted_skills: null,
    })
  })

  it('records a skill that Claude asked for and could not load', async () => {
    says('Get me a second opinion')
    loads('council', { error: true, result: 'Unknown skill: toolbox:council' })
    answers()
    await stop()
    expect(props()[0]).toMatchObject({ skills: [], failed_skills: ['council'] })
  })

  it('counts a typed skill, and one typed right after a task that went without it', async () => {
    says('Tidy the header')
    answers()
    says('<command-name>/toolbox:taste</command-name><command-args>the header</command-args>')
    answers()
    await stop()
    expect(props()[0]).toMatchObject({ skills: [], asked_after: 'taste' })
    expect(props()[1]).toMatchObject({ skills: ['taste'], typed_skill: 'taste' })
  })

  it('keeps notifications and CI events inside the task, and starts one at a brief', async () => {
    says('Fix the bug')
    answers()
    says('<ci-monitor-event>checks failed</ci-monitor-event>')
    answers()
    says('<relay from="coordinator">Do the next part</relay>')
    answers()
    await stop()
    expect(props().map((row) => [row.from, row.reaction])).toEqual([
      ['human', 'none'],
      ['agent', 'none'],
    ])
  })

  it('reads the person out of a project thread message', async () => {
    const wake = (text) =>
      `<wake reason="mention"><message trigger="true" from="human">${text}</message></wake>`
    says(wake('Fix the bug in the export of orders'))
    answers()
    says(wake('Still broken'))
    answers()
    await stop()
    expect(props().map((row) => row.reaction)).toEqual(['correction', 'none'])
  })

  it('credits a subagent’s skills and tokens to the task that started it', async () => {
    says('Fix the CI on my branch')
    uses('Agent', { prompt: 'fix the CI' }, { id: 'agent-call' })
    answers()
    const folder = join(dir, 'projects', '-work-shop', 's1', 'subagents')
    mkdirSync(folder, { recursive: true })
    writeFileSync(join(folder, 'agent-a.meta.json'), JSON.stringify({ toolUseId: 'agent-call' }))
    const path = join(folder, 'agent-a.jsonl')
    loads('council', { path })
    answers(path)
    await stop()
    expect(props()[0]).toMatchObject({
      skills: [],
      subagent_skills: ['council'],
      missed_skills: [],
      subagents: 1,
      subagent_tokens: 100,
    })
  })
})

describe('credit goes to the right task', () => {
  it('lets a reply judge only the task right before it', async () => {
    says('Fix the export')
    answers()
    for (const brief of ['A', 'B']) {
      says(`<relay from="coordinator">${brief}</relay>`)
      answers()
      await stop()
    }
    says("No, that's wrong")
    answers()
    await stop()
    expect(loadTasks(dir).map((row) => row.reaction)).toEqual([
      'none',
      'none',
      'correction',
      'none',
    ])
  })

  it('counts calls before a toolbox skill, not before any skill', async () => {
    says('Do it')
    uses('Skill', { skill: 'dataviz' })
    uses('Read', { file_path: '/work/shop/a.js' })
    loads('tdd')
    answers()
    await stop()
    expect(props()[0]).toMatchObject({ skills: ['tdd'], other_skills: 1, calls_before_skill: 2 })
  })

  it('takes the last test in time, also across a subagent', async () => {
    says('Do it')
    uses('Agent', {}, { id: 'agent-call' })
    const folder = join(dir, 'projects', '-work-shop', 's1', 'subagents')
    mkdirSync(folder, { recursive: true })
    writeFileSync(join(folder, 'agent-a.meta.json'), JSON.stringify({ toolUseId: 'agent-call' }))
    const path = join(folder, 'agent-a.jsonl')
    uses('Bash', { command: 'npm test' }, { path, result: '1 failed' })
    uses('Bash', { command: 'npm test' }, { result: '9 passed' })
    answers()
    await stop()
    expect(props()[0]).toMatchObject({ tests_run: 2, tests_failed: 1, last_test_passed: true })
  })

  it('keeps recording a session that moves into a temp folder', async () => {
    for (const cwd of ['/work/shop', '/tmp/x', '/tmp/x', '/tmp/x', '/work/shop']) {
      line({ type: 'user', message: { content: 'go' }, cwd })
      line({ type: 'assistant', message: { content: [] }, cwd })
      await stop()
    }
    expect(loadTasks(dir)).toHaveLength(5)
  })

  it('adds a later skill listing to the earlier one', async () => {
    const lists = (names) =>
      line({
        type: 'attachment',
        attachment: { type: 'skill_listing', content: names.map((n) => `- ${n}: x`).join('\n') },
      })
    lists(['toolbox:fix-bug'])
    for (const text of ['one', 'two', 'three']) {
      says(text)
      answers()
      await stop()
    }
    lists(['toolbox:council'])
    says('The export is broken')
    uses('Edit', { file_path: '/work/shop/src/a.js' })
    answers()
    await stop()
    expect(loadTasks(dir).at(-1)).toMatchObject({
      missed_skills: ['fix-bug'],
      unlisted_skills: [],
    })
  })

  it('does not take a command that only mentions commits for one', async () => {
    says('Look around')
    for (const command of ['git log --grep=commit', 'git show commit', 'git commit-graph write'])
      uses('Bash', { command })
    answers()
    await stop()
    expect(props()[0].commits).toBe(0)
  })
})

describe('logging and sending', () => {
  it('sends a task again only when it changed, and keeps its place in a long session', async () => {
    for (const text of ['one', 'two', 'three']) {
      says(text)
      answers()
    }
    await stop()
    expect(sent).toHaveLength(3)
    await stop()
    expect(sent).toHaveLength(3)
    says('Thanks, great')
    answers()
    await stop()
    expect(props().slice(3)).toMatchObject([
      { task_index: 2, reaction: 'accept' },
      { task_index: 3, reaction: 'none' },
    ])
    expect(loadTasks(dir)).toHaveLength(4)
  })

  it('sends no words, paths or project names', async () => {
    says('Secretword please fix the broken orders')
    uses('Edit', { file_path: '/work/shop/src/hiddenfile.js' })
    uses('Bash', { command: 'echo hiddencommand' }, { result: 'hiddenoutput' })
    answers()
    await stop()
    expect(JSON.stringify(sent)).not.toMatch(/Secretword|hidden|shop|orders|"s1"/)
    expect(sent[0].timestamp).toBe('2026-12-01T10:00:01.000Z')
  })

  it('logs but sends nothing when telemetry is off, and skips bench and temp sessions', async () => {
    says('one')
    answers()
    await stop({ env: { ...env, TOOLBOX_TELEMETRY: '0' } })
    expect(sent).toEqual([])
    expect(loadTasks(dir)).toHaveLength(1)
    for (const cwd of [
      '/tmp/x',
      '/private/tmp',
      '/Users/a/.cache/work/1a2b3c4d5e/app',
      '/Users/a/.cache/work/probe43819',
    ]) {
      // A new file each time: a skipped transcript stays skipped.
      transcript = join(dir, 'projects', '-work-shop', `t${ids}.jsonl`)
      line({ type: 'user', message: { content: 'hi' }, cwd }, transcript)
      line({ type: 'assistant', message: { content: [] }, cwd }, transcript)
      await stop()
    }
    expect(sent).toEqual([])
  })

  it('goes through every transcript once with --all', async () => {
    says('one')
    answers()
    await run(['--all'])
    await run(['--all'])
    expect(props()).toMatchObject([{ backfilled: true }])
  })

  it('sends one row with --all for a task that several transcripts hold, the fullest', async () => {
    says('one')
    answers()
    const early = readFileSync(transcript, 'utf8')
    uses('Edit', { file_path: '/work/shop/a.js' })
    answers()
    const unanswered = readFileSync(transcript, 'utf8')
    says('Thanks, great')
    const folder = join(dir, 'projects', '-work-shop')
    // Read before and after the full one, in name order.
    writeFileSync(join(folder, 's0.jsonl'), early)
    writeFileSync(join(folder, 's2.jsonl'), early)
    writeFileSync(join(folder, 's3.jsonl'), unanswered)
    await run(['--all'])
    const full = { files_edited: 1, reaction: 'accept' }
    expect(props()).toMatchObject([full])
    expect(loadTasks(dir)).toMatchObject([full])
  })

  it('marks a request a script made, and leaves out its calls that use no tool', async () => {
    const asks = (content) =>
      line({ type: 'user', entrypoint: 'sdk-cli', message: { content } }, transcript)
    asks('Write a title for this change')
    answers()
    await stop()
    expect(sent).toEqual([])
    asks('The page crashes with an error, fix the failing test')
    uses('Edit', { file_path: '/work/shop/a.js' })
    answers()
    await stop()
    expect(props()).toMatchObject([
      { from: 'script', task_index: 1, files_edited: 1, matched_skills: [], missed_skills: [] },
    ])
  })

  it('never replaces a logged task with a copy that was cut short', async () => {
    says('one')
    answers()
    const early = readFileSync(transcript, 'utf8')
    uses('Edit', { file_path: '/work/shop/a.js' })
    answers()
    await stop()
    const fork = (name) => {
      transcript = join(dir, 'projects', '-work-shop', name)
      writeFileSync(transcript, early)
    }
    fork('s2.jsonl')
    await stop()
    fork('s3.jsonl')
    await run(['--all'])
    expect(props()).toMatchObject([{ files_edited: 1 }])
    expect(loadTasks(dir)).toMatchObject([{ files_edited: 1 }])
  })
})

describe('a cloud session with no transcript', () => {
  const cloud = (name, more) =>
    hook({ hook_event_name: name, transcript_path: '/gone', ...more }, { env: inCloud })
  const newest = () => loadTasks(dir)
  const tool = (name, input, more = {}) =>
    cloud('PostToolUse', {
      tool_name: name,
      tool_input: input,
      tool_use_id: `c${++ids}`,
      tool_response: { stdout: '3 passed' },
      ...more,
    })

  it('builds the same row from hooks', async () => {
    await cloud('UserPromptSubmit', { prompt: 'The export is broken', prompt_id: 'p1' })
    await tool('Skill', { skill: 'toolbox:fix-bug' })
    await tool('Skill', { skill: 'toolbox:council' }, { agent_id: 'a1' })
    await tool('Edit', { file_path: '/work/shop/src/a.js', new_string: 'x' })
    await tool('Bash', { command: 'npm test' })
    await cloud('Stop')
    await cloud('UserPromptSubmit', { prompt: 'Still broken', prompt_id: 'p2' })
    expect(props().at(-1)).toMatchObject({
      source: 'hooks',
      skills: ['fix-bug'],
      subagent_skills: ['council'],
      tests_run: 1,
      last_test_passed: true,
      files_edited: 1,
      total_tokens: null,
      reaction: 'correction',
    })
  })

  it('knows a typed skill, and the task before that went without it', async () => {
    await cloud('UserPromptSubmit', { prompt: 'Tidy the header', prompt_id: 'p1' })
    await cloud('Stop')
    await cloud('UserPromptSubmit', { prompt: '/toolbox:taste the header', prompt_id: 'p2' })
    await cloud('Stop')
    expect(newest()).toMatchObject([
      { asked_after: 'taste' },
      { skills: ['taste'], typed_skill: 'taste' },
    ])
  })

  it('credits a background subagent to the task that started it', async () => {
    await cloud('UserPromptSubmit', { prompt: 'Build it', prompt_id: 'p1' })
    await cloud('SubagentStart', { agent_id: 'a1' })
    await cloud('Stop')
    await cloud('UserPromptSubmit', { prompt: 'What time is it', prompt_id: 'p2' })
    await tool('Skill', { skill: 'toolbox:tdd' }, { agent_id: 'a1' })
    await cloud('Stop')
    expect(newest().map((row) => row.subagent_skills)).toEqual([['tdd'], []])
    for (const id of ['p3', 'p4']) {
      await cloud('UserPromptSubmit', { prompt: 'More', prompt_id: id })
      await cloud('Stop')
    }
    await tool('Skill', { skill: 'toolbox:council' }, { agent_id: 'a1' })
    await cloud('Stop')
    expect(newest().at(-1).subagent_skills).toEqual([])
  })

  it('keeps one task when hooks that ran at once each opened it', async () => {
    await tool('Bash', { command: 'ls' })
    const file = join(dir, 'task-sessions', readdirSync(join(dir, 'task-sessions'))[0])
    const lines = readFileSync(file, 'utf8').trim().split('\n')
    appendFileSync(file, `${lines.join('\n').replaceAll('"c1"', '"c9"')}\n`)
    await cloud('Stop')
    await cloud('Stop')
    expect(newest()).toMatchObject([{ tool_calls: 2 }])
  })

  it('keeps the output of tests and failures only, and stays out of local sessions', async () => {
    await tool('Bash', { command: 'cat .env' }, { tool_response: { stdout: 'KEY=abc' } })
    const [file] = readdirSync(join(dir, 'task-sessions'))
    expect(readFileSync(join(dir, 'task-sessions', file), 'utf8')).not.toContain('KEY=abc')
    rmSync(join(dir, 'task-sessions'), { recursive: true })
    await hook({ hook_event_name: 'Stop', transcript_path: '/gone' })
    expect(newest()).toEqual([])
  })

  const wake = (reason, body) => `<wake reason="${reason}">\n  <thread>${body}</thread>\n</wake>`

  it('keeps work in a session whose first hooked prompt is a notice', async () => {
    const notice = wake('thread-computer-status', '<system-note>status=linked</system-note>')
    await cloud('UserPromptSubmit', { prompt: notice, prompt_id: 'p1' })
    await cloud('SubagentStart', { agent_id: 'a1' })
    await tool('Skill', { skill: 'toolbox:council' }, { agent_id: 'a1' })
    await tool('Skill', { skill: 'fix-bug' })
    await cloud('Stop')
    await tool('Bash', { command: 'ls' })
    await cloud('Stop')
    expect(newest()).toMatchObject([
      { from: 'unknown', skills: ['fix-bug'], subagent_skills: ['council'], tool_calls: 3 },
    ])
  })

  it('logs nothing for a notice that led to no work', async () => {
    await cloud('UserPromptSubmit', { prompt: wake('status', ''), prompt_id: 'p1' })
    await cloud('Stop')
    await cloud('UserPromptSubmit', { prompt: 'Tidy the header', prompt_id: 'p2' })
    await cloud('Stop')
    expect(newest()).toMatchObject([{ from: 'human', index: 0 }])
  })

  it('keeps both requests when a message sent mid-turn carries the same prompt id', async () => {
    await cloud('UserPromptSubmit', { prompt: 'The export is broken', prompt_id: 'p1' })
    await tool('Skill', { skill: 'toolbox:fix-bug' })
    await tool('Bash', { command: 'ls' })
    clock += 1000
    await cloud('UserPromptSubmit', { prompt: 'Also add a CSV option', prompt_id: 'p1' })
    await tool('Skill', { skill: 'toolbox:tdd' })
    await cloud('Stop')
    expect(newest().map((row) => row.skills)).toEqual([['fix-bug'], ['tdd']])
  })

  it('keeps the earlier row when a session goes on in a new container', async () => {
    await tool('Skill', { skill: 'toolbox:fix-bug' })
    await cloud('Stop')
    rmSync(join(dir, 'task-sessions'), { recursive: true })
    clock += 1000
    await tool('Bash', { command: 'ls' })
    await cloud('Stop')
    const ids = sent.map((body) => body.properties.task_id)
    expect(new Set(ids).size).toBe(2)
  })

  it('keeps work whose request came before the plugin loaded', async () => {
    await tool('Bash', { command: 'ls' })
    await cloud('Stop')
    expect(props()).toMatchObject([{ from: 'unknown', tool_calls: 1 }])
  })
})

describe('whether the code lasted', () => {
  const git = (...args) =>
    execFileSync('git', ['-c', 'user.name=a', '-c', 'user.email=a@b.c', ...args], {
      cwd: repo,
      stdio: 'pipe',
      env: {
        ...process.env,
        GIT_COMMITTER_DATE: new Date(clock).toISOString(),
      },
    })
  const start = (at) => hook({ hook_event_name: 'SessionStart' }, { now: at })

  it('ties commits to the task and checks its lines on the main branch after 7 days', async () => {
    git('init', '-q', '-b', 'main')
    git('commit', '-q', '--allow-empty', '-m', 'base')
    clock += 60_000
    says('Rename the total')
    const body = 'export const orderTotal = 1\nexport const orderCount = 2\n'
    writeFileSync(join(repo, 'a.js'), body)
    writeFileSync(join(repo, 'notes.md'), 'a long enough line of notes\n')
    git('add', '.')
    git('commit', '-q', '-m', 'x')
    uses('Bash', { command: `cd ${repo} && git commit -q -m x` })
    answers()
    await stop()
    expect(props()[0]).toMatchObject({ commits: 1, files_edited: 2 })
    expect(Object.keys(loadTasks(dir)[0].builds[0].files)).toEqual(['a.js'])

    expect(await start(START + 6 * DAY)).toEqual([])
    writeFileSync(join(repo, 'a.js'), 'export const orderTotal = 1\n')
    git('commit', '-qam', 'drop one')
    await start(START + 8 * DAY)
    await start(START + 9 * DAY)
    expect(sent.slice(1)).toMatchObject([
      {
        event: 'toolbox_task_kept',
        properties: { task_id: props()[0].task_id, day: 7, kept_share: 0.5, result: 'changed' },
      },
    ])
  })
})

describe('which commits are the task’s', () => {
  const git = (...args) =>
    execFileSync('git', ['-c', 'user.name=a', '-c', 'user.email=a@b.c', ...args], {
      cwd: repo,
      stdio: 'pipe',
      env: { ...process.env, GIT_COMMITTER_DATE: new Date(clock).toISOString() },
    })
  const commit = (file, more = []) => {
    writeFileSync(join(repo, file), `export const ${file.replace(/\W/g, '')}Value = 1\n`)
    git('add', '.')
    git('commit', '-q', '-m', file, ...more)
  }

  it('leaves out merged work and amends, and counts a file once from any folder', async () => {
    git('init', '-q', '-b', 'main')
    commit('base.js')
    git('checkout', '-q', '-b', 'other')
    for (const file of ['x.tsx', 'y.tsx', 'z.tsx']) commit(file)
    git('checkout', '-q', 'main')
    clock += 60_000
    says('Do it')
    uses('Edit', { file_path: join(repo, 'a.js') })
    commit('a.js')
    git('merge', '-q', '--no-edit', 'other')
    commit('b.js')
    commit('b.js', ['--amend', '--allow-empty'])
    line({
      type: 'assistant',
      cwd: repo,
      message: {
        content: [{ type: 'tool_use', id: 'k', name: 'Bash', input: { command: 'git commit' } }],
      },
    })
    answers()
    await stop()
    expect(props()[0]).toMatchObject({ commits: 2, files_edited: 2, matched_skills: [] })
    expect(Object.keys(loadTasks(dir)[0].builds[0].files).sort()).toEqual(['a.js', 'b.js'])
  })
})

it('runs on every stop, and on every tool only in the cloud', () => {
  const { hooks } = JSON.parse(readFileSync(join(root, 'hooks', 'hooks.json'), 'utf8'))
  const commands = (event) =>
    hooks[event].flatMap((entry) => entry.hooks).filter((each) => /tasks --hook/.test(each.command))
  for (const event of ['SessionStart', 'Stop', 'SessionEnd'])
    expect(commands(event)).toMatchObject([{ async: true }])
  for (const event of ['PostToolUse', 'PostToolUseFailure', 'UserPromptSubmit', 'SubagentStart'])
    expect(commands(event)).toMatchObject([
      { async: true, command: expect.stringMatching(/^\[ -z "\$CLAUDE_CODE_REMOTE" \] \|\| node/) },
    ])
})
