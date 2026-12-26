#!/usr/bin/env node
// The feedback loop: notice what the user disliked, write down a lesson, replay it later, and count
// it in PostHog. See docs/feedback.md.
//
//   node scripts/feedback.mjs record --source <auto|latent|manual> --kind <kind>
//        [--skill <slug>] [--lesson "..."] [--everywhere] [--share]
//   node scripts/feedback.mjs list
//   node scripts/feedback.mjs forget <id>
//   node scripts/feedback.mjs hook      (Claude Code hook: input on stdin)
//
// Data lives next to the skill analytics in ~/.toolbox/skill-analytics (TOOLBOX_ANALYTICS_DIR
// overrides it). TOOLBOX_FEEDBACK=0 turns the hooks off. TOOLBOX_FEEDBACK_SHARE=1 also sends the
// lesson's words to PostHog; without it, or --share on one record, only the categories go.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { handleHook } from './lib/feedback/hook.mjs'
import {
  cleanLesson,
  feedbackBody,
  forgetFeedback,
  KINDS,
  loadFeedback,
  loadState,
  projectOf,
  saveFeedback,
  sharesText,
  SOURCES,
} from './lib/feedback/store.mjs'
import { analyticsDir, toolboxSkills } from './lib/skill-usage/archive.mjs'
import { skillSlug } from './lib/skill-usage/claude-transcript.mjs'
import {
  deferToPlugin,
  distinctId,
  installKind,
  sendToPosthog,
  telemetryEnabled,
  toolboxVersion,
} from './lib/skill-usage/posthog.mjs'
import { invokedDirectly } from './skill-usage.mjs'

const root = join(import.meta.dirname, '..')
const script = fileURLToPath(import.meta.url)

/** Claude runs `record` from Bash, where CLAUDE_PLUGIN_ROOT is unset, so the path tells instead. */
const install = (env) => (/\/plugins?[/_]/.test(script) ? 'plugin' : installKind(env))

const send = (entry, { env, fetchImpl, share = false }) =>
  telemetryEnabled(env)
    ? sendToPosthog(
        feedbackBody(entry, {
          share,
          distinctId: distinctId(),
          version: toolboxVersion(root),
          install: install(env),
        }),
        { fetchImpl },
      )
    : false

/** Print the hook's note for Claude and log the signal. Never throws and never blocks a session. */
export async function runHook({
  dir = analyticsDir(),
  env = process.env,
  stdin = () => readFileSync(0, 'utf8'),
  fetchImpl = globalThis.fetch,
  write = (text) => process.stdout.write(text),
} = {}) {
  if (env.TOOLBOX_FEEDBACK === '0' || deferToPlugin(env)) return null
  try {
    const { output, detected } = handleHook(JSON.parse(stdin()), {
      dir,
      script,
      skills: toolboxSkills(root),
    })
    if (output) write(JSON.stringify(output))
    if (detected) await send(saveFeedback(dir, detected), { env, fetchImpl })
    return { output, detected }
  } catch {
    return null
  }
}

/** Validate and store one record, then send it. Returns the entry, or throws with a usable message. */
export async function runRecord(
  args,
  { dir = analyticsDir(), env = process.env, cwd = process.cwd(), fetchImpl } = {},
) {
  const { values } = parseArgs({
    args,
    options: {
      source: { type: 'string', default: 'manual' },
      kind: { type: 'string' },
      skill: { type: 'string' },
      lesson: { type: 'string' },
      everywhere: { type: 'boolean', default: false },
      share: { type: 'boolean', default: false },
    },
  })
  const skill = values.skill ? skillSlug(values.skill) : null
  const oneOf = (name, value, allowed) => {
    if (!allowed.includes(value))
      throw new Error(`--${name} must be one of: ${allowed.join(', ')} (got ${value ?? 'nothing'})`)
  }
  oneOf('source', values.source, SOURCES)
  oneOf('kind', values.kind, KINDS)
  if (skill) oneOf('skill', skill, [...toolboxSkills(root)].sort())
  const session = env.CLAUDE_CODE_SESSION_ID ?? null
  const share = values.share || sharesText(env)
  const entry = saveFeedback(dir, {
    stage: 'recorded',
    session,
    source: values.source,
    kind: values.kind,
    skill,
    skillsUsed: session ? loadState(dir, session).skills : [],
    scope: values.everywhere ? 'all' : 'project',
    project: projectOf(cwd),
    lesson: cleanLesson(values.lesson),
  })
  const sent = await send(entry, { env, fetchImpl, share })
  const where = !telemetryEnabled(env)
    ? 'telemetry is off, so nothing was sent'
    : !sent
      ? 'PostHog could not be reached, so it is only saved here'
      : share
        ? 'sent to PostHog with the lesson'
        : 'sent to PostHog without the lesson text'
  console.log(
    `Recorded feedback ${entry.id} (${entry.kind}${skill ? `, ${skill}` : ''}); ${where}.`,
  )
  return entry
}

/** Every recorded lesson, newest first, and how often hooks saw each signal. */
export function runList(_args, { dir = analyticsDir() } = {}) {
  const entries = loadFeedback(dir)
  const recorded = entries.filter((entry) => entry.stage === 'recorded').reverse()
  for (const entry of recorded)
    console.log(
      `${entry.id}  ${entry.at.slice(0, 10)}  ${entry.source}/${entry.kind}  ${entry.skill ?? 'general'}  ${entry.scope === 'all' ? 'everywhere' : entry.project}  ${entry.lesson ?? '(no lesson)'}`,
    )
  console.log(`${recorded.length} recorded, ${entries.length - recorded.length} detected by hooks.`)
}

export function runForget([id], { dir = analyticsDir() } = {}) {
  if (!id) throw new Error('forget needs an id; `list` shows them')
  if (!forgetFeedback(dir, id)) throw new Error(`No feedback has the id ${id}`)
  console.log(`Deleted feedback ${id} from this machine.`)
}

if (invokedDirectly(process.argv[1], import.meta.url)) {
  const [command, ...args] = process.argv.slice(2)
  const run = { record: runRecord, list: runList, forget: runForget, hook: () => runHook() }[
    command
  ]
  if (!run) {
    console.error(`Unknown command "${command ?? ''}". Use one of: record, list, forget, hook`)
    process.exit(2)
  }
  try {
    await run(args)
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
