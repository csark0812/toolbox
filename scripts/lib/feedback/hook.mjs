// Turns one Claude Code hook input into a detected signal to log and a short note for Claude.
// Nothing is added to a session until something happens: a correction, a repeated failure, a skill
// load with past lessons. That keeps the loop out of the always-on context.
import { createHash } from 'node:crypto'
import { isBenchPath, skillSlug } from '../skill-usage/claude-transcript.mjs'
import { failureKey, promptSignal, typedText } from './detect.mjs'
import {
  KINDS,
  lessonsFor,
  loadFeedback,
  loadState,
  projectOf,
  pruneStates,
  saveState,
} from './store.mjs'

/** The same command failing the same way this many times is a loop. */
export const STUCK_AFTER = 3
/** Skills that start from a defect, so an earlier review, test or claim of done may have missed it. */
const LATENT_SKILLS = new Set(['evidence-based-debugging', 'babysit-pr'])

const recordCommand = (script, source, extra = '') =>
  `node "${script}" record --source ${source} --kind <${KINDS.join('|')}>${extra} --lesson "<one general sentence: what to do next time>"`

const HOW =
  'Add --skill <slug> when one toolbox skill should have prevented it, and --everywhere when the lesson is not about this project only. Keep code, names, links, quotes and backticks out of the lesson.'

const OFFER =
  ' This is not the first correction this session, so also end your reply with one line: "Want me to record more feedback on this?" If they say yes, record what they tell you with --source manual.'

function promptNote(signal, { script, skills, offer }) {
  if (signal === 'request')
    return `[toolbox feedback] If the user is asking to record feedback about your work, ask what they disliked only if they have not said, then run: ${recordCommand(script, 'manual')}. ${HOW} Confirm in one line. Otherwise ignore this note.`
  const used = skills.length ? ` Toolbox skills used so far: ${skills.join(', ')}.` : ''
  const source = signal === 'missed' ? 'latent' : 'auto'
  const extra = signal === 'missed' ? ' --skill <the skill that should have caught it>' : ''
  return `[toolbox feedback] This message may be correcting your earlier work. If it is not, ignore this note. If it is, do what they ask first. Then run once: ${recordCommand(script, source, extra)}. ${HOW}${used} Tell the user in one short line what you recorded.${offer ? OFFER : ''}`
}

const stuckNote = (script) =>
  `[toolbox feedback] This command has now failed ${STUCK_AFTER} times with the same result. Do not run it again unchanged: get new evidence, or say what each try showed and ask the user one question. When you know what was wrong with the earlier attempts, run once: ${recordCommand(script, 'auto').replace(/<wrong-result[^>]*>/, 'stuck')}. ${HOW}`

const latentNote = (script) =>
  `[toolbox feedback] Once a defect is proven, check who let it through: use git log or blame to find the change that introduced it, and look at that change's review and tests. If an agent wrote, reviewed or tested it and should have caught it, run once: ${recordCommand(script, 'latent', ' --skill <the skill that should have caught it, such as tdd>')}. ${HOW} Skip this when there is no such evidence.`

const lessonsNote = (lessons, about) =>
  lessons.length
    ? `[toolbox feedback] Lessons from this user's past feedback about ${about}. Apply those that fit; what the user says now wins.\n${lessons
        .map(({ lesson, times }) => `- ${lesson}${times > 1 ? ` (came up ${times} times)` : ''}`)
        .join('\n')}`
    : null

/** A person's prompt: counts it and spots a correction. The first prompt has no work to correct. */
function onPrompt(input, state, { script }) {
  const text = typedText(input.prompt)
  if (!text) return null
  state.prompts++
  const signal = promptSignal(text)
  if (!signal || (signal === 'correction' && state.prompts === 1)) return null
  if (signal === 'request') return { note: promptNote(signal, { script, skills: state.skills }) }
  state.corrections++
  const offer = state.corrections === 2
  return {
    detected: { source: 'auto', kind: signal === 'missed' ? 'missed' : 'correction' },
    note: promptNote(signal, { script, skills: state.skills, offer }),
  }
}

function onFailure(input, state, { script }) {
  if (input.tool_name !== 'Bash' || input.is_interrupt) return null
  const key = createHash('sha256')
    .update(failureKey({ command: input.tool_input?.command, error: input.error }))
    .digest('hex')
    .slice(0, 16)
  state.failures[key] = (state.failures[key] ?? 0) + 1
  if (state.failures[key] !== STUCK_AFTER) return null
  return { detected: { source: 'auto', kind: 'stuck' }, note: stuckNote(script) }
}

function onSkill(name, state, { script, dir, skills, project }) {
  const skill = skillSlug(name)
  if (!skills.has(skill)) return null
  if (!state.skills.includes(skill)) state.skills.push(skill)
  const lessons = lessonsFor(loadFeedback(dir), { skill, project: project() })
  const notes = [
    lessonsNote(lessons, `the ${skill} skill`),
    LATENT_SKILLS.has(skill) ? latentNote(script) : null,
  ].filter(Boolean)
  return notes.length ? { note: notes.join('\n\n') } : null
}

/**
 * Handle one hook input. Returns `{ output, detected }`: the JSON to print for Claude Code (or
 * null), and the signal to log (or null).
 * @param {object} input a Claude Code hook input
 * @param {{ dir: string, script: string, skills: Set<string> }} context
 */
export function handleHook(input, { dir, script, skills }) {
  const nothing = { output: null, detected: null }
  if (!input?.session_id || isBenchPath(input.cwd ?? '')) return nothing
  const { session_id: session, agent_id: agent = null, hook_event_name: event } = input
  const context = { dir, script, skills, project: () => projectOf(input.cwd) }

  if (event === 'SessionStart') {
    pruneStates(dir)
    const lessons = lessonsFor(loadFeedback(dir), { project: context.project() })
    return { ...nothing, output: hookOutput(event, lessonsNote(lessons, 'your work in general')) }
  }

  const state = loadState(dir, session, agent)
  let result = null
  if (event === 'UserPromptSubmit') result = onPrompt(input, state, context)
  else if (event === 'PostToolUseFailure') result = onFailure(input, state, context)
  else if (event === 'PostToolUse' && input.tool_name === 'Skill')
    result = onSkill(input.tool_input?.skill, state, context)
  else if (event === 'UserPromptExpansion' && input.expansion_type === 'slash_command')
    result = onSkill(input.command_name, state, context)
  else return nothing
  saveState(dir, session, agent, state)
  return {
    output: hookOutput(event, result?.note),
    detected: result?.detected
      ? { stage: 'detected', session, skillsUsed: state.skills, ...result.detected }
      : null,
  }
}

const hookOutput = (hookEventName, additionalContext) =>
  additionalContext ? { hookSpecificOutput: { hookEventName, additionalContext } } : null
