// One row per task, with or without a skill: which toolbox skills it used, tried and missed, what it
// cost, how it ended, and later whether its code lasted. Rows without a skill are the comparison.
//
// A task runs from a request to the next one. Notifications and CI events in between belong to it.
// A row is written again when more is known (the person's reply, a late subagent); the newest wins.
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { CHECKS, commitFolder, commitsBetween, countOf, survivalOf } from '../design/build.mjs'
import { reactionOf, typedText } from '../feedback/detect.mjs'
import { currentSkill } from '../renamed-skills.mjs'
import { subagentOf, subagentTranscripts } from './archive.mjs'
import {
  isBenchPath,
  readTranscript,
  skillBodyText,
  skillSlug,
  slashCommand,
  textOf,
  userRecordKind,
  withoutReminders,
} from './claude-transcript.mjs'
import { actionsOf, normalizeSkillBody, sha, tokensOf } from './episodes.mjs'
import { candidateSkills } from './fingerprints.mjs'
import { captureBody } from './posthog.mjs'
import { artifactsOf, errorsIn, GIT_COMMIT, isTest } from './signals.mjs'

export const TASK_SCHEMA = 1
const DAY = 86_400_000
/** Newest tasks read again at each stop: the open one, and the one it reacts to. */
const REREAD = 2
/** Kept checks per session start, and how long after its due day one is still worth making. */
const CHECKS_PER_START = 5
const CHECK_WINDOW_DAYS = 14
const EDITS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit'])
const NOT_CODE =
  /\.(?:md|json|ya?ml|lock|txt|snap|svg|csv)$|(?:^|\/)(?:dist|build|generated|vendor)\//i
const TEMP = /^(?:\/private)?\/(?:tmp|var\/folders)(?:\/|$)/
const FAILED = /\b[1-9]\d* (?:tests? )?fail(?:ed|ures?|ing)?\b|^FAIL\b|^# fail [1-9]/im
const REVERT =
  /\bgit\b[^;&|\n]*\s(?:revert\b|restore\s(?!--staged)|reset\s+--hard\b(?!\s+(?:origin|upstream)\/)|checkout\s+--\s)/

/** Bench runs, and scripts that start Claude in a temp folder, are not real work. */
const synthetic = (cwd = '') => isBenchPath(cwd) || TEMP.test(cwd)

/**
 * `{ from, text }` when a record opens a task, else null. `from` is `human`, `agent`, `script` for a
 * program that ran `claude -p`, or `unknown` when no hook saw the request. A program
 * wraps the request in its own instructions, so its words say nothing about which skills fit.
 */
export function opening(record) {
  if (record.type !== 'user' || record.isSidechain) return null
  if (record.unseen) return { from: 'unknown', text: '' }
  const kind = userRecordKind(record)
  if (kind === 'relay') return { from: 'agent', text: '' }
  if (kind === 'slash') {
    const command = slashCommand(record)
    return {
      from: 'human',
      text: `/${command?.name} ${command?.args}`.trim(),
      slash: command?.name,
    }
  }
  if (kind !== 'prompt') return null
  if (record.entrypoint === 'sdk-cli') return { from: 'script', text: '' }
  const raw = withoutReminders(textOf(record.message?.content))
  const text = typedText(raw)
  // A hook sees a typed command as `/name args`, without the tags a transcript has.
  const slash = record.recorded && text.match(/^\/([\w:-]+)(?=\s|$)/)?.[1]
  if (text) return { from: 'human', text, ...(slash ? { slash } : {}) }
  if (/^\s*<pasted_content\b/.test(raw)) return { from: 'human', text: '' }
  return /<(?:coordinator-relay|relay)\b/.test(raw) ? { from: 'agent', text: '' } : null
}

const answered = (task) => task.records.some((record) => record.type === 'assistant')

/** Work a hook saw: a tool call, or anything a subagent did. */
const isWork = (record) =>
  record.recorded &&
  (record.helper || (record.type === 'assistant' && record.message.content.length > 0))

/**
 * The tasks of a session. In a cloud session the first prompt a hook sees can be a notice that opens
 * no task; work that follows it gets a task of its own. A subagent recorded from hooks belongs to the task it was first seen in,
 * however long it runs; one of the `earlier` ones belongs to a task before these records.
 */
function split(records, earlier = []) {
  const tasks = []
  const owners = new Map()
  let notice = null
  for (const record of records) {
    if (record.isSidechain) continue
    if (!tasks.length && notice && isWork(record))
      tasks.push({ from: 'unknown', text: '', start: notice, records: [] })
    if (record.helper) {
      if (!owners.has(record.helper) && !earlier.includes(record.helper))
        owners.set(record.helper, tasks.at(-1))
      owners.get(record.helper)?.records.push(record)
      continue
    }
    // Hooks that ran at once can each have noted the same unseen request.
    if (record.unseen && tasks.length) continue
    const opened = opening(record)
    if (opened) tasks.push({ ...opened, start: record, records: [] })
    else if (tasks.length) tasks.at(-1).records.push(record)
    else if (record.recorded && record.type === 'user') notice ??= record
  }
  // A command Claude never answered (/model, /clear) says nothing about the task before it.
  return tasks.filter((task) => answered(task) || !task.slash)
}

const unique = (list) => [...new Set(list)]
const isSkill = (action) => action.name === 'Skill' && action.args.skill
const editedPaths = (actions) =>
  actions
    .filter((action) => EDITS.has(action.name) && !action.isError)
    .map((action) => String(action.args.file_path ?? action.args.notebook_path ?? ''))

/** Toolbox skills a list of tool calls loaded, and those it asked for and did not get. */
function skillsIn(actions, toolbox) {
  const calls = actions.filter(isSkill).map((action) => ({
    skill: skillSlug(action.args.skill),
    named: String(action.args.skill).startsWith('toolbox:'),
    failed: action.isError,
  }))
  const ours = calls.filter(({ skill, named }) => named || toolbox.has(skill))
  return {
    loaded: unique(ours.filter((call) => !call.failed).map((call) => call.skill)).filter((skill) =>
      toolbox.has(skill),
    ),
    failed: unique(ours.filter((call) => call.failed).map((call) => call.skill)).filter((skill) =>
      toolbox.has(skill),
    ),
    others: calls.length - ours.length,
  }
}

/** `tdd@1a2b3c4d`: a skill with a hash of the text it loaded, to compare versions of one skill. */
function versionsIn(records, toolbox) {
  return unique(
    records
      .filter((record) => record.type === 'user' && userRecordKind(record) === 'skill-body')
      .flatMap((record) => {
        const folder = currentSkill(
          textOf(record.message?.content).match(
            /^Base directory for this skill:[^\n]*\/([\w-]+)\/?\s*$/m,
          )?.[1],
        )
        return toolbox.has(folder)
          ? [`${folder}@${sha(normalizeSkillBody(skillBodyText(record))).slice(0, 8)}`]
          : []
      }),
  )
}

/** Commits of a task from git, joined over the folders it committed in. Null when git knows none. */
function commitsOf(actions, cwd, start, end) {
  const folders = unique(
    actions
      .filter((action) => action.name === 'Bash' && GIT_COMMIT.test(action.args.command))
      .map((action) => commitFolder(action.args.command, action.cwd ?? cwd)),
  )
  return folders
    .map((folder) => commitsBetween(folder, start, end, (path) => !NOT_CODE.test(path)))
    .filter(Boolean)
}

const testFailed = (action) => action.isError || FAILED.test(action.result)

const sumOf = (tokens) => Object.values(tokens).reduce((sum, count) => sum + count, 0)

/** The subagents of a task recorded from hooks, whose records sit among its own. */
const helpersIn = (records) =>
  unique(records.map((record) => record.helper).filter(Boolean)).map((id) => ({
    actions: actionsOf(
      records.filter((record) => record.helper === id),
      { whole: true },
    ),
  }))

function rowOf(task, { index, next, toolbox, listed, agents }) {
  const { start } = task
  const recorded = Boolean(start.recorded)
  const records = task.records.filter((record) => !record.helper)
  const actions = actionsOf(records, { whole: true })
  const cwd = start.cwd ?? records.find((record) => record.cwd)?.cwd ?? ''
  const at = start.timestamp ?? records.find((record) => record.timestamp)?.timestamp
  const ended = records.findLast((record) => record.type === 'assistant' && record.timestamp)
  const end = Date.parse(ended?.timestamp ?? at)
  const helpers = recorded
    ? helpersIn(task.records)
    : agents.filter(({ parent }) => actions.some((action) => action.id === parent))
  const everyAction = [...actions, ...helpers.flatMap((agent) => agent.actions)].sort(
    (a, b) => Date.parse(a.at) - Date.parse(b.at),
  )

  const used = skillsIn(actions, toolbox)
  const typed = task.slash && toolbox.has(skillSlug(task.slash)) ? skillSlug(task.slash) : null
  const skills = unique([typed, ...used.loaded].filter(Boolean))
  const helperSkills = skillsIn(
    helpers.flatMap((agent) => agent.actions),
    toolbox,
  )
  const firstSkill = actions.findIndex((action) => skillsIn([action], toolbox).loaded.length)

  const builds = commitsOf(everyAction, cwd, Date.parse(at), end)
  const paths = unique([
    ...editedPaths(everyAction),
    ...builds.flatMap((build) => build.paths.map((path) => join(build.root, path))),
  ])
  // Agents often edit with Bash, so the files a commit touched count as edits here too.
  const matched = candidateSkills({
    prompt: task.text,
    actions: [
      ...everyAction,
      ...paths.map((path) => ({ name: 'Edit', args: { file_path: path } })),
    ],
  }).filter((skill) => toolbox.has(skill))
  const missed = matched.filter((skill) => ![...skills, ...helperSkills.loaded].includes(skill))

  const { toolErrors, permissionDenials } = errorsIn(everyAction)
  const { commits, prCreated } = artifactsOf(everyAction)
  const tests = everyAction.filter(isTest)
  const tokens = tokensOf(records)
  return {
    schema: TASK_SCHEMA,
    // The record id alone: a forked or resumed session copies records, and this keeps one row.
    task: sha(start.uuid ?? `${start.sessionId}:${start.offset}`),
    session: start.sessionId ?? null,
    at,
    offset: start.offset,
    index,
    cwd,
    from: task.from,
    // `hooks` rows have no tokens, model or versions (see recorder.mjs).
    source: recorded ? 'hooks' : 'transcript',
    prompt_words: task.text.split(/\s+/).filter(Boolean).length,
    model: records.findLast((record) => record.message?.model)?.message.model ?? null,

    skills,
    typed_skill: typed,
    subagent_skills: helperSkills.loaded,
    failed_skills: unique([...used.failed, ...helperSkills.failed]),
    other_skills: used.others,
    skill_versions: versionsIn(records, toolbox),
    matched_skills: matched,
    missed_skills: missed,
    unlisted_skills: listed ? missed.filter((skill) => !listed.includes(skill)) : null,
    calls_before_skill: typed ? 0 : firstSkill === -1 ? null : firstSkill,
    edits_before_skill:
      typed || firstSkill === -1 ? null : editedPaths(actions.slice(0, firstSkill)).length,

    tool_calls: everyAction.length,
    tool_errors: toolErrors,
    denials: permissionDenials,
    subagents: helpers.length,
    minutes: Math.round((end - Date.parse(at)) / 6000) / 10,
    output_tokens: recorded ? null : tokens.output,
    total_tokens: recorded ? null : sumOf(tokens),
    subagent_tokens: recorded ? null : helpers.reduce((sum, agent) => sum + agent.tokens, 0),
    files_edited: paths.length,

    tests_run: tests.length,
    tests_failed: tests.filter(testFailed).length,
    last_test_passed: tests.length ? !testFailed(tests.at(-1)) : null,
    commits: builds.reduce((sum, build) => sum + build.commits, 0) || commits,
    reverts: everyAction.filter(
      (action) => action.name === 'Bash' && !action.isError && REVERT.test(action.args.command),
    ).length,
    pr_created: prCreated,
    interrupted: records.some(
      (record) => record.type === 'user' && userRecordKind(record) === 'interrupt',
    ),
    compacted: records.some((record) => record.isCompactSummary),
    reaction: next?.text ? reactionOf(next.text, task.text) : 'none',
    reply_minutes: next?.text
      ? Math.round((Date.parse(next.start.timestamp) - end) / 60_000)
      : null,
    // The person typed a skill the task had not used: the clearest sign Claude should have.
    asked_after: asked(next, toolbox, skills),

    builds: builds
      .filter((build) => Object.keys(build.files).length)
      .map(({ repo, files }) => ({ repo, files }))
      .sort((a, b) => countOf(b.files) - countOf(a.files)),
  }
}

/** The person's message right after a task. One that follows another agent's brief judges that. */
function replyTo(task, opened) {
  const next = opened[opened.indexOf(task) + 1]
  return next?.from === 'human' ? next : null
}

function asked(next, toolbox, skills) {
  const skill = next?.slash && skillSlug(next.slash)
  return toolbox.has(skill) && !skills.includes(skill) ? skill : null
}

/** What each subagent of a session did, with the tool call that started it. */
const agentsOf = (path, since) =>
  subagentTranscripts(path)
    .filter((file) => statSync(file).mtimeMs >= since)
    .map((file) => {
      const { records } = readTranscript(file)
      return {
        parent: subagentOf(file).parentToolUseId,
        actions: actionsOf(records, { whole: true }),
        tokens: sumOf(tokensOf(records)),
      }
    })

/**
 * The task rows of a session transcript, from `state` on (from its start without one), and the
 * state to pass next time so a long session is not read again from the top.
 */
export function readTasks(path, { toolbox, state = null }) {
  if (state?.skip) return { rows: [], state }
  const from = state && state.offset <= statSync(path).size ? state.offset : 0
  const { records, listed: names } = readTranscript(path, { from })
  // Judged by where the session started: a real one may later work in a temp folder.
  if (!from && synthetic(records.find((record) => record.cwd)?.cwd))
    return { rows: [], state: { skip: true } }
  const before = from ? state : null
  const listed =
    names || before?.listed
      ? [...toolbox].filter((skill) => names?.has(skill) || before?.listed?.includes(skill))
      : null
  const helpers = before?.helpers ?? []
  const opened = split(records, helpers)
  const tasks = opened.filter(answered)
  if (!tasks.length) return { rows: [], state }
  const agents = agentsOf(path, Date.parse(tasks[0].start.timestamp) || 0)
  const first = from ? state.index : 0
  const rows = tasks.map((task, i) =>
    rowOf(task, {
      index: first + i,
      next: replyTo(task, opened),
      toolbox,
      listed,
      agents,
    }),
  )
  const reread = rows.at(-REREAD) ?? rows[0]
  // Subagents of the tasks that will not be read again.
  const past = records
    .filter((record) => record.helper && record.offset < reread.offset)
    .map((record) => record.helper)
  return {
    // A script's request that used no tool is a helper call, such as one that writes a title.
    rows: rows.filter((row) => row.from !== 'script' || row.tool_calls),
    state: {
      offset: reread.offset,
      index: reread.index,
      listed,
      helpers: unique([...helpers, ...past]),
    },
  }
}

const parse = (text) => {
  try {
    return [JSON.parse(text)]
  } catch {
    return []
  }
}
const load = (path) =>
  existsSync(path) ? readFileSync(path, 'utf8').split('\n').filter(Boolean).flatMap(parse) : []
const rowsFile = (dir) => join(dir, 'tasks.jsonl')
const keptFile = (dir) => join(dir, 'tasks-kept.jsonl')
const append = (path, rows) =>
  rows.length && appendFileSync(path, rows.map((row) => `${JSON.stringify(row)}\n`).join(''))

const newest = (rows) => new Map(rows.map((row) => [row.task, row]))

/** The newest row of every task on this machine. */
export const loadTasks = (dir) => [...newest(load(rowsFile(dir))).values()]

/** Orders copies of a task by how much of it they hold: work done, then the reply to it. */
const fuller = (a, b) =>
  a.total_tokens + a.subagent_tokens - (b.total_tokens + b.subagent_tokens) ||
  a.tool_calls - b.tool_calls ||
  Number(a.reaction !== 'none') - Number(b.reaction !== 'none')

/**
 * Log the tasks of one transcript that are new or changed since the last call, and return them. A
 * forked or resumed session holds copies of earlier tasks, some cut short: a copy that holds less
 * than the logged one is dropped. `known` has the logged rows by task, for a caller with many
 * transcripts.
 */
export function saveTasks(dir, path, { toolbox, known }) {
  const states = join(dir, 'task-sessions')
  mkdirSync(states, { recursive: true })
  const file = join(states, `${sha(path)}.json`)
  const before = existsSync(file) ? (parse(readFileSync(file, 'utf8'))[0] ?? null) : null
  const { rows, state } = readTasks(path, { toolbox, state: before })
  if (!state) return []
  const print = (row) => sha(JSON.stringify(row))
  const fresh = rows.filter((row) => before?.saved?.[row.task] !== print(row))
  const logged = known ?? (fresh.length ? newest(loadTasks(dir)) : new Map())
  const changed = fresh.filter((row) => {
    const other = logged.get(row.task)
    return !other || fuller(row, other) >= 0
  })
  append(rowsFile(dir), changed)
  for (const row of changed) logged.set(row.task, row)
  const saved = Object.fromEntries(rows.slice(-REREAD).map((row) => [row.task, print(row)]))
  const temporary = `${file}.${process.pid}`
  writeFileSync(temporary, JSON.stringify({ ...state, saved }))
  renameSync(temporary, file)
  return changed
}

/** `saveTasks` for many transcripts, returning one row per task: the last one logged, the fullest. */
export function saveAllTasks(dir, paths, { toolbox }) {
  const known = newest(loadTasks(dir))
  return [...newest(paths.flatMap((path) => saveTasks(dir, path, { toolbox, known }))).values()]
}

/** Look for the code of earlier tasks on the default branch, 7 and 30 days on. */
export function checkKept(dir, now = Date.now()) {
  const done = new Set(load(keptFile(dir)).map((kept) => `${kept.task}:${kept.day}`))
  const checked = []
  for (const row of loadTasks(dir)) {
    if (checked.length === CHECKS_PER_START) break
    const age = (now - Date.parse(row.at)) / DAY
    const day = CHECKS.findLast((days) => age >= days)
    if (!row.builds.length || !day || age > day + CHECK_WINDOW_DAYS) continue
    if (done.has(`${row.task}:${day}`)) continue
    const { repo, files } = row.builds[0]
    const survival = survivalOf(repo, files, Date.parse(row.at) + day * DAY)
    if (!survival) continue
    const { task, session, skills, matched_skills } = row
    const at = new Date(now).toISOString()
    checked.push({ task, session, skills, matched_skills, at, day, ...survival })
  }
  append(keptFile(dir), checked)
  return checked
}

/** Everything about a row that stays on this machine. The rest is counts and fixed words. */
const LOCAL = new Set(['schema', 'task', 'session', 'at', 'offset', 'index', 'cwd', 'builds'])
const sendable = (row) => Object.fromEntries(Object.entries(row).filter(([key]) => !LOCAL.has(key)))

/** The `toolbox_task` body, dated when the task began. `sent_at` tells which copy is newest. */
export const taskBody = (row, { backfilled = false, now = Date.now(), ...context }) =>
  captureBody('toolbox_task', row, {
    ...context,
    properties: {
      task_id: row.task,
      task_index: row.index,
      sent_at: new Date(now).toISOString(),
      path: row.skills.join(' > '),
      ...sendable(row),
      ...(backfilled ? { backfilled } : {}),
    },
  })

/** The `toolbox_task_kept` body. */
export const keptBody = (kept, context) =>
  captureBody('toolbox_task_kept', kept, {
    ...context,
    properties: { task_id: kept.task, ...sendable(kept) },
  })
