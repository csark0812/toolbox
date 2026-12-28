#!/usr/bin/env node
// The design log: how work done with the taste and swatches skills went, from the first load to
// whether the result lasted. See docs/design-outcomes.md.
//
//   node scripts/design.mjs hook      (Claude Code hook: input on stdin)
//   node scripts/design.mjs list      (every piece of design work on this machine, newest first)
//
// The skills' own scripts (record.mjs, sheet.mjs, look.mjs) call trackDesign. Data lives next to the
// skill analytics in ~/.toolbox/skill-analytics (TOOLBOX_ANALYTICS_DIR overrides it).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { handleHook } from './lib/design/hook.mjs'
import { designBody, loadDesign, saveDesign } from './lib/design/log.mjs'
import { cleanLesson, projectOf, sharesText } from './lib/feedback/store.mjs'
import { analyticsDir } from './lib/skill-usage/archive.mjs'
import { isBenchPath } from './lib/skill-usage/claude-transcript.mjs'
import {
  deferToPlugin,
  distinctId,
  installOf,
  sendToPosthog,
  telemetryEnabled,
  toolboxVersion,
} from './lib/skill-usage/posthog.mjs'
import { invokedDirectly } from './skill-usage.mjs'

const root = join(import.meta.dirname, '..')
const record = join(root, 'swatches', 'scripts', 'record.mjs')

const send = (event, { env, fetchImpl }) =>
  telemetryEnabled(env)
    ? sendToPosthog(
        designBody(event, {
          share: sharesText(env),
          distinctId: distinctId(),
          version: toolboxVersion(root),
          install: installOf(import.meta.filename, env),
        }),
        { fetchImpl },
      )
    : false

/**
 * Log one event from a skill's script, and send it. Null outside a Claude Code session or in a
 * bench run. Never throws: a broken log must not break the script that called it.
 */
export async function trackDesign(
  stage,
  skill,
  values = {},
  {
    dir = analyticsDir(),
    env = process.env,
    cwd = process.cwd(),
    fetchImpl = globalThis.fetch,
  } = {},
) {
  const session = env.CLAUDE_CODE_SESSION_ID
  if (!session || isBenchPath(cwd)) return null
  try {
    const words = Object.fromEntries(
      ['reason', 'keep', 'drop']
        .filter((key) => key in values)
        .map((key) => [key, cleanLesson(values[key])]),
    )
    const event = saveDesign(dir, {
      session,
      project: projectOf(cwd),
      ...values,
      ...words,
      stage,
      skill,
    })
    await send(event, { env, fetchImpl })
    return event
  } catch {
    return null
  }
}

/** Log what one hook input says about design work, and send it. Never throws. */
export async function runHook({
  dir = analyticsDir(),
  env = process.env,
  stdin = () => readFileSync(0, 'utf8'),
  fetchImpl = globalThis.fetch,
  write = (text) => process.stdout.write(text),
  now,
} = {}) {
  if (deferToPlugin(env)) return null
  try {
    const { output, events } = handleHook(JSON.parse(stdin()), { dir, record, now })
    if (output) write(JSON.stringify(output))
    await Promise.all(events.map((event) => send(event, { env, fetchImpl })))
    return { output, events }
  } catch {
    return null
  }
}

/** One line per piece of design work: when, where, which skills, and what happened. */
export function runList({ dir = analyticsDir() } = {}) {
  const designs = Map.groupBy(loadDesign(dir), (event) => event.design)
  for (const events of [...designs.values()].reverse()) {
    const { skills, project } = events.at(-1)
    const steps = events.map(
      ({ stage, outcome, reaction, result }) =>
        `${stage}${outcome || reaction || result ? `:${outcome ?? reaction ?? result}` : ''}`,
    )
    console.log(
      `${events[0].at.slice(0, 10)}  ${project ?? '-'}  ${skills.join(' > ')}  ${steps.join(' ')}`,
    )
  }
  console.log(`${designs.size} piece(s) of design work.`)
}

if (invokedDirectly(process.argv[1], import.meta.url)) {
  const command = process.argv[2]
  if (command === 'hook') await runHook()
  else if (command === 'list') runList()
  else {
    console.error('Usage: node scripts/design.mjs hook | list')
    process.exit(2)
  }
}
