// Turns Claude Code hook inputs into design events: a design skill loading, the user's reply to a
// round or to finished work, a commit, and later whether the build lasted. The only text it adds to
// a session is one reminder to record an answer, when options were shown and the user has replied.
import { AXES } from '../../../swatches/scripts/record.mjs'
import { promptSignal, typedText } from '../feedback/detect.mjs'
import { projectOf } from '../feedback/store.mjs'
import { isBenchPath, skillSlug } from '../skill-usage/claude-transcript.mjs'
import { classifyNextPrompt } from '../skill-usage/signals.mjs'
import { buildOf, CHECKS, commitFolder, survivalOf } from './build.mjs'
import { appendDesign, currentDesign, DESIGN_SKILLS, loadDesign, saveDesign } from './log.mjs'

const DAY = 86_400_000
/** Builds checked in one session start, so a long history never slows one. */
const CHECKS_PER_START = 5

const answerNote = (record) =>
  `[toolbox design log] You showed the user options and no answer to them is recorded. If this message answers them, "none" included, record it before you build: node "${record}" add --round <name> --mode <directions|variables|in-app> --asked "..." --picked "<letter, mix or none>" --outcome <picked|changed|none|other> [--axis <${AXES.join('|')}>] --reason "<the user's words>". Otherwise ignore this note.`

/** What the user's first message after finished work says about it. */
export function reactionOf(text) {
  if (['correction', 'missed'].includes(promptSignal(text))) return 'correction'
  return classifyNextPrompt({ text }, '')
}

function onSkill(name, trigger, { save }) {
  const skill = skillSlug(name)
  return DESIGN_SKILLS.has(skill) ? { events: [save({ stage: 'started', skill, trigger })] } : null
}

function onPrompt(input, { save, work, record }) {
  const text = typedText(input.prompt)
  const latest = work.at(-1)
  if (!text || !latest) return null
  const round = work.findLast(({ stage }) => ['shown', 'replied', 'answered'].includes(stage))
  if (round?.stage === 'shown')
    return {
      events: [save({ stage: 'replied', skill: 'swatches' })],
      note: answerNote(record),
    }
  if (!['looked', 'built'].includes(latest.stage)) return null
  return {
    events: [
      save({
        stage: 'reacted',
        skill: latest.skill,
        reaction: reactionOf(text),
        after: latest.stage,
      }),
    ],
  }
}

function onCommit(input, { save, work }) {
  const command = input.tool_input?.command ?? ''
  if (!work.length || !/\bgit\b[^;&|]*\bcommit\b/.test(command)) return null
  const earlier = work.findLast((event) => event.stage === 'built')
  const folder = commitFolder(command, input.cwd)
  const build = buildOf(folder, earlier?.files)
  // Taste builds; swatches only shows. A design made with swatches alone keeps that skill.
  const skill = work.at(-1).skills.includes('taste') ? 'taste' : 'swatches'
  return build && build.commit !== earlier?.commit
    ? { events: [save({ stage: 'built', skill, project: projectOf(folder), ...build })] }
    : null
}

/** One `kept` event for each build of this project that is due a check and can be checked. */
function onStart({ dir, project, now }) {
  const events = loadDesign(dir)
  const builds = new Map()
  for (const event of events)
    if (event.stage === 'built' && event.project === project) builds.set(event.design, event)
  const kept = []
  for (const build of builds.values()) {
    if (kept.length === CHECKS_PER_START) break
    const built = Date.parse(build.at)
    const day = CHECKS.findLast((days) => now - built >= days * DAY)
    const done = events.some(
      (event) => event.stage === 'kept' && event.design === build.design && event.day >= day,
    )
    if (!day || done) continue
    const survival = survivalOf(build.repo, build.files, built + day * DAY)
    if (!survival) continue
    const { schema, design, skill, session, skills, follows, pick } = build
    const at = new Date(now).toISOString()
    const same = { schema, design, skill, session, project, skills, follows, pick }
    kept.push({ ...same, at, stage: 'kept', day, ...survival })
  }
  for (const event of kept) appendDesign(dir, event)
  return { events: kept }
}

/**
 * Handle one hook input. Returns `{ output, events }`: the JSON to print for Claude Code (or null),
 * and the events that were logged.
 * @param {object} input a Claude Code hook input
 * @param {{ dir: string, record: string, now?: number }} context
 */
export function handleHook(input, { dir, record, now = Date.now() }) {
  const nothing = { output: null, events: [] }
  if (!input?.session_id || isBenchPath(input.cwd ?? '')) return nothing
  const { session_id: session, hook_event_name: event, tool_name: tool } = input
  const at = new Date(now).toISOString()
  const context = {
    dir,
    record,
    now,
    work: currentDesign(loadDesign(dir), session, at),
    save: (values) =>
      saveDesign(dir, { session, project: projectOf(input.cwd), ...values }, { now: () => at }),
  }
  let result = null
  if (event === 'SessionStart') result = onStart({ ...context, project: projectOf(input.cwd) })
  else if (event === 'UserPromptSubmit') result = onPrompt(input, context)
  else if (event === 'UserPromptExpansion' && input.expansion_type === 'slash_command')
    result = onSkill(input.command_name, 'slash', context)
  else if (event === 'PostToolUse' && tool === 'Skill' && input.tool_response?.success !== false)
    result = onSkill(input.tool_input?.skill, 'agent', context)
  else if (event === 'PostToolUse' && tool === 'Bash') result = onCommit(input, context)
  return {
    output: result?.note
      ? { hookSpecificOutput: { hookEventName: event, additionalContext: result.note } }
      : null,
    events: result?.events ?? [],
  }
}
