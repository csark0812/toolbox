import { afterEach, describe, expect, it } from 'vitest'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { archiveAll, listTranscripts, loadArchived } from '../scripts/lib/skill-usage/archive.mjs'
import {
  listedSkillNames,
  skillListing,
  skillSlug,
} from '../scripts/lib/skill-usage/claude-transcript.mjs'
import {
  appendEvent,
  eventFromHook,
  loadEvents,
  summarizeEvents,
} from '../scripts/lib/skill-usage/events.mjs'
import {
  distinctId,
  posthogEvent,
  sendToPosthog,
  telemetryEnabled,
} from '../scripts/lib/skill-usage/posthog.mjs'
import { buildReport, renderReport } from '../scripts/lib/skill-usage/report.mjs'
import { RENAMED_SKILLS } from '../scripts/lib/renamed-skills.mjs'
import { runEvent } from '../scripts/skill-usage.mjs'
import { EXPECTED_SKILLS } from '../src/expected-skills.ts'

// Hook inputs captured from Claude Code 2.1.336 (`claude -p`), with paths replaced.
const hooks = join(import.meta.dirname, '..', 'agent-suites/fixtures/skill-usage/hooks')
const hook = (name) => JSON.parse(readFileSync(join(hooks, `${name}.json`), 'utf8'))
const now = () => '2026-12-04T19:00:00.000Z'
const skills = new Set(['taste', 'code-review'])
let dir

afterEach(() => dir && rmSync(dir, { recursive: true, force: true }))
const tmp = () => (dir = mkdtempSync(join(tmpdir(), 'skill-usage-events-')))

describe('skill usage hook events', () => {
  it('logs a skill the agent loads in the main session, with no prompt text', () => {
    const start = eventFromHook(hook('main-skill-pre'), { now })
    expect(start).toMatchObject({
      kind: 'skill-start',
      skill: 'taste',
      agentId: null,
      toolUseId: hook('main-skill-pre').tool_use_id,
      cwd: '/work/shop',
    })
    expect(eventFromHook(hook('main-skill-post'), { now })).toMatchObject({
      kind: 'skill-loaded',
      durationMs: 18,
    })
  })

  it('logs a typed /skill from the prompt expansion, where the Skill tool never runs', () => {
    const event = eventFromHook(hook('slash-expansion'), { now })
    expect(event).toMatchObject({ kind: 'slash', skill: 'taste', source: 'projectSettings' })
    expect(JSON.stringify(event)).not.toContain('"prompt"')
  })

  it('tags a skill loaded inside a subagent with the agent id and type', () => {
    expect(eventFromHook(hook('subagent-start'), { now })).toMatchObject({
      kind: 'subagent-start',
      agentType: 'general-purpose',
    })
    expect(eventFromHook(hook('subagent-skill-pre'), { now })).toMatchObject({
      kind: 'skill-start',
      skill: 'taste',
      agentId: 'aa0db632ac86f69f4',
      agentType: 'general-purpose',
    })
  })

  it('ignores other tools and bench sessions', () => {
    expect(eventFromHook(hook('agent-tool-pre'), { now })).toBeNull()
    expect(
      eventFromHook({ ...hook('main-skill-pre'), cwd: '/tmp/toolbox-bench-x/work' }, { now }),
    ).toBeNull()
    expect(eventFromHook(null)).toBeNull()
  })

  it('records a failed skill load', () => {
    const failed = eventFromHook(
      { ...hook('main-skill-post'), hook_event_name: 'PostToolUseFailure', error: 'Unknown skill' },
      { now },
    )
    expect(failed).toMatchObject({ kind: 'skill-failed', error: 'Unknown skill' })
  })

  it('appends from stdin and stays quiet on bad input', async () => {
    tmp()
    const sent = []
    const options = {
      dir,
      // A config dir with no settings.json, so the machine's own enabled toolbox plugin does not
      // make this clone-style call step aside.
      env: { TOOLBOX_TELEMETRY: '0', CLAUDE_CONFIG_DIR: dir },
      fetchImpl: async (...args) => sent.push(args),
    }
    const stdin = () => JSON.stringify(hook('main-skill-pre'))
    expect(await runEvent(['--hook'], { ...options, stdin })).toMatchObject({ skill: 'taste' })
    expect(await runEvent(['--hook'], { ...options, stdin: () => '{not json' })).toBeNull()
    expect(
      await runEvent(['--hook'], {
        ...options,
        stdin: () => JSON.stringify(hook('agent-tool-pre')),
      }),
    ).toBeNull()
    expect(loadEvents(dir)).toHaveLength(1)
    expect(sent).toHaveLength(0)
  })

  it('sends a toolbox skill call to PostHog unless telemetry is off', async () => {
    tmp()
    const sent = []
    const fetchImpl = async (url, init) => {
      sent.push({ url, body: JSON.parse(init.body) })
      return { ok: true }
    }
    const stdin = () => JSON.stringify(hook('subagent-skill-pre'))
    await runEvent(['--hook'], { dir, stdin, env: { CLAUDE_CONFIG_DIR: dir }, fetchImpl })
    await runEvent(['--hook'], {
      dir,
      stdin,
      env: { DO_NOT_TRACK: '1', CLAUDE_CONFIG_DIR: dir },
      fetchImpl,
    })
    expect(sent).toHaveLength(1)
    expect(sent[0].url).toMatch(/\/i\/v0\/e\/$/)
    expect(sent[0].body).toMatchObject({
      event: 'toolbox_skill_call',
      properties: {
        tool: 'toolbox',
        skill: 'taste',
        kind: 'start',
        origin: 'subagent',
        agent_type: 'general-purpose',
        $geoip_disable: true,
        $process_person_profile: false,
      },
    })
    const text = JSON.stringify(sent[0].body)
    expect(text).not.toContain('/work/shop')
    expect(text).not.toContain(hook('subagent-skill-pre').session_id)
  })

  it('never sends skills that are not toolbox skills, or non-call events', () => {
    const context = { skills, distinctId: 'id', version: 'abc1234' }
    const event = eventFromHook(hook('main-skill-pre'), { now })
    expect(posthogEvent({ ...event, skill: 'my-private-repo-skill' }, context)).toBeNull()
    expect(posthogEvent(eventFromHook(hook('main-skill-post'), { now }), context)).toBeNull()
    expect(posthogEvent(eventFromHook(hook('session-end'), { now }), context)).toBeNull()
    expect(posthogEvent(eventFromHook(hook('slash-expansion'), { now }), context)).toMatchObject({
      properties: { kind: 'slash', origin: 'slash', tool_version: 'abc1234' },
    })
  })

  it('reads opt-outs and the shared install id', async () => {
    expect(telemetryEnabled({})).toBe(true)
    expect(telemetryEnabled({ DO_NOT_TRACK: '1' })).toBe(false)
    expect(telemetryEnabled({ TOOLBOX_TELEMETRY: 'off' })).toBe(false)
    tmp()
    const path = join(dir, 'install-id')
    expect(distinctId(path)).not.toBe(distinctId(path))
    writeFileSync(path, 'machine-1\n')
    expect(distinctId(path)).toBe('machine-1')
    expect(
      await sendToPosthog(
        { x: 1 },
        { fetchImpl: async () => Promise.reject(new Error('offline')) },
      ),
    ).toBe(false)
  })

  it('counts calls by origin and how many reached the transcript archive', () => {
    const events = [
      'main-skill-pre',
      'main-skill-post',
      'slash-expansion',
      'subagent-start',
      'subagent-skill-pre',
      'subagent-skill-post',
      'session-end',
    ].map((name) => eventFromHook(hook(name), { now }))
    const archived = [{ id: `s__${hook('main-skill-pre').tool_use_id}` }]
    const summary = summarizeEvents(events, archived, skills)
    expect(summary.rows).toEqual([
      expect.objectContaining({
        skill: 'taste',
        calls: 3,
        main: 1,
        subagent: 1,
        slash: 1,
        failed: 0,
        archived: 1,
        subagentTypes: { 'general-purpose': 1 },
      }),
    ])
    const report = buildReport({
      episodes: [],
      candidates: [],
      judgments: new Map(),
      misses: new Map(),
      versions: new Map(),
      events: summary,
    })
    expect(renderReport(report)).toContain(
      '| `taste` | 3 | 1 | 1 | 1 | 0 | 1/2 | general-purpose ×1 |',
    )
  })

  it('says how to start the log when there are no events', () => {
    const report = buildReport({
      episodes: [],
      candidates: [],
      judgments: new Map(),
      misses: new Map(),
      versions: new Map(),
    })
    expect(renderReport(report)).toContain('No events logged yet.')
  })
})

describe('subagent transcripts', () => {
  const record = (fields) =>
    JSON.stringify({ sessionId: 'parent', cwd: '/work/shop', isSidechain: true, ...fields })

  function writeSession(projects) {
    const project = join(projects, '-work-shop')
    const subagents = join(project, 'parent', 'subagents')
    mkdirSync(subagents, { recursive: true })
    writeFileSync(
      join(project, 'parent.jsonl'),
      `${JSON.stringify({
        sessionId: 'parent',
        cwd: '/work/shop',
        isSidechain: false,
        type: 'user',
        uuid: 'p1',
        message: { content: 'Review the export change' },
      })}\n`,
    )
    writeFileSync(
      join(subagents, 'agent-a1.jsonl'),
      [
        record({ type: 'user', uuid: 'b1', message: { content: 'Review the diff in src/export' } }),
        record({
          type: 'assistant',
          message: {
            id: 'm1',
            content: [
              { type: 'tool_use', id: 'toolu_sub', name: 'Skill', input: { skill: 'code-review' } },
            ],
          },
        }),
        record({
          type: 'user',
          isMeta: true,
          message: {
            content: [{ type: 'text', text: 'Base directory for this skill: /x\n\nReview.' }],
          },
        }),
        record({
          type: 'assistant',
          message: { id: 'm2', content: [{ type: 'text', text: 'Done' }] },
        }),
      ].join('\n'),
    )
    writeFileSync(
      join(subagents, 'agent-a1.meta.json'),
      JSON.stringify({ agentType: 'code-reviewer', toolUseId: 'toolu_parent' }),
    )
    return project
  }

  it('lists and archives skill calls made inside subagents', () => {
    tmp()
    const projects = join(dir, 'projects')
    writeSession(projects)
    expect(listTranscripts(projects).map((path) => path.split('/').slice(-2).join('/'))).toEqual(
      expect.arrayContaining(['-work-shop/parent.jsonl', 'subagents/agent-a1.jsonl']),
    )
    archiveAll({ projectsDir: projects, dir: join(dir, 'out'), skills })
    const [episode] = loadArchived(join(dir, 'out'))
    expect(episode).toMatchObject({
      id: 'parent__toolu_sub',
      skill: 'code-review',
      promptFrom: 'agent',
      prompt: 'Review the diff in src/export',
      subagent: { agentId: 'a1', agentType: 'code-reviewer', parentToolUseId: 'toolu_parent' },
    })
    expect(existsSync(join(dir, 'out', 'candidates'))).toBe(false)
  })

  it('archives the subagents of the one session a SessionEnd hook names', () => {
    tmp()
    const project = writeSession(join(dir, 'projects'))
    const totals = archiveAll({
      projectsDir: join(dir, 'projects'),
      dir: join(dir, 'out'),
      skills,
      only: join(project, 'parent.jsonl'),
    })
    expect(totals).toMatchObject({ transcripts: 2, episodes: 1 })
  })
})

describe('skill listing', () => {
  it('reads skill names from a listing line with or without a source', () => {
    expect(
      listedSkillNames(
        '- taste: Load before writing markup.\n- session-start-hook (startup-hook-skill): Hooks.\n- anthropic-skills:pdf: PDFs.\nnot a line',
      ),
    ).toEqual(['taste', 'session-start-hook', 'anthropic-skills:pdf'])
  })

  it('reads a name-only line, a cut description and a plugin prefix', () => {
    const listing = skillListing(
      '- toolbox:grill\n- toolbox:probe: Load first, before…\n- tdd: Tests.\n- init',
    )
    expect([...listing.listed]).toEqual(
      expect.arrayContaining(['toolbox:grill', 'grill', 'probe', 'tdd', 'init']),
    )
    expect([...listing.shortened].sort()).toEqual(
      ['grill', 'init', 'probe', 'toolbox:grill', 'toolbox:probe'].sort(),
    )
  })

  it('marks a candidate shown only by name, and counts a plugin-prefixed skill as listed', () => {
    tmp()
    const project = join(dir, 'projects', '-work-shop')
    mkdirSync(project, { recursive: true })
    const line = (fields) =>
      JSON.stringify({ sessionId: 's', cwd: '/work/shop', isSidechain: false, ...fields })
    writeFileSync(
      join(project, 's.jsonl'),
      [
        line({
          type: 'attachment',
          attachment: {
            type: 'skill_listing',
            content: '- toolbox:fix-bug\n- toolbox:tdd: Tests.',
          },
        }),
        line({
          type: 'user',
          uuid: 'u1',
          message: { content: 'The export is broken, fix the bug' },
        }),
        line({
          type: 'assistant',
          message: {
            id: 'm1',
            content: [
              { type: 'tool_use', id: 't1', name: 'Edit', input: { file_path: 'src/export.js' } },
            ],
          },
        }),
      ].join('\n'),
    )
    archiveAll({
      projectsDir: join(dir, 'projects'),
      dir: join(dir, 'out'),
      skills: new Set(['fix-bug', 'tdd']),
    })
    const [candidate] = loadArchived(join(dir, 'out'), 'candidates')
    expect(candidate.candidates).toContain('fix-bug')
    expect(candidate.unlisted).toEqual([])
    expect(candidate.shortened).toEqual(['fix-bug'])
  })

  it('marks a candidate whose skill the model was never shown', () => {
    tmp()
    const project = join(dir, 'projects', '-work-shop')
    mkdirSync(project, { recursive: true })
    const line = (fields) =>
      JSON.stringify({ sessionId: 's', cwd: '/work/shop', isSidechain: false, ...fields })
    writeFileSync(
      join(project, 's.jsonl'),
      [
        line({
          type: 'attachment',
          attachment: { type: 'skill_listing', content: '- tdd: Tests.' },
        }),
        line({
          type: 'user',
          uuid: 'u1',
          message: { content: 'The export is broken, fix the bug' },
        }),
        line({
          type: 'assistant',
          message: {
            id: 'm1',
            content: [
              { type: 'tool_use', id: 't1', name: 'Edit', input: { file_path: 'src/export.js' } },
            ],
          },
        }),
      ].join('\n'),
    )
    archiveAll({
      projectsDir: join(dir, 'projects'),
      dir: join(dir, 'out'),
      skills: new Set(['fix-bug', 'tdd']),
    })
    const [candidate] = loadArchived(join(dir, 'out'), 'candidates')
    expect(candidate.candidates).toContain('fix-bug')
    expect(candidate.unlisted).toEqual(['fix-bug'])
  })
})

describe('renamed skills', () => {
  it('counts a call under the name the skill has today', () => {
    expect(skillSlug('toolbox:evidence-based-debugging')).toBe('fix-bug')
    expect(skillSlug('evidence-based-debugging')).toBe('fix-bug')
    expect(skillSlug('toolbox:feedback')).toBe('lessons')
    expect(skillSlug('toolbox:tdd')).toBe('tdd')
    expect(skillSlug(null)).toBeNull()
  })

  it("leaves Claude Code's own /feedback out", () => {
    expect(skillSlug('feedback')).toBe('feedback')
  })

  it('reads events and archived episodes logged under an old name', () => {
    tmp()
    appendEvent(dir, { kind: 'skill-start', skill: 'evidence-based-debugging' })
    appendEvent(dir, { kind: 'skill-start', skill: 'fix-bug' })
    expect(summarizeEvents(loadEvents(dir), [], new Set(['fix-bug'])).rows).toMatchObject([
      { skill: 'fix-bug', calls: 2 },
    ])
    mkdirSync(join(dir, 'episodes'))
    const old = { skill: 'evidence-based-debugging', skillsAfter: ['strict-english', 'tdd'] }
    writeFileSync(join(dir, 'episodes', 'a.json'), JSON.stringify(old))
    expect(loadArchived(dir)).toEqual([{ skill: 'fix-bug', skillsAfter: ['plain-english', 'tdd'] }])
  })

  it('maps every old name to a skill that exists', () => {
    for (const [old, now] of Object.entries(RENAMED_SKILLS)) {
      expect(EXPECTED_SKILLS).toContain(now)
      expect(EXPECTED_SKILLS).not.toContain(old)
    }
  })
})
