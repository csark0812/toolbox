#!/usr/bin/env node
// SessionStart hook: restate when each toolbox skill applies, outside the skill listing's budget.
// The listing cuts plugin skill descriptions first when it is full; this index survives that.
// Off with TOOLBOX_SKILL_ROUTING=0.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const INDEX_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'hooks',
  'skill-routing.md',
)

export function routingOutput(env = process.env) {
  if (env.TOOLBOX_SKILL_ROUTING === '0') return null
  return {
    hookSpecificOutput: {
      hookEventName: 'SessionStart',
      additionalContext: readFileSync(INDEX_PATH, 'utf8').trim(),
    },
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const output = routingOutput()
    if (output) process.stdout.write(JSON.stringify(output))
  } catch {
    // A routing hint must never block a session.
  }
}
