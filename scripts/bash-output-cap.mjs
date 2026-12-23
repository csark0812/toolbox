#!/usr/bin/env node
// PostToolUse hook for Bash: cut long output before Claude sees it.
// Every tool result is re-read on each later model call until compaction, so a
// long search or diff keeps costing context long after it was useful. The full
// output is saved to a file; Claude gets the head (and, outside searches, the
// tail) plus the file path, and can read a range or narrow the command.
// Off with TOOLBOX_OUTPUT_CAP=0. Limits: TOOLBOX_OUTPUT_CAP_SEARCH, TOOLBOX_OUTPUT_CAP_OTHER (characters).
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

// High enough that reading several files in one command fits: a cut read costs a second call.
export const DEFAULT_SEARCH_CAP = 16000
export const DEFAULT_OTHER_CAP = 16000
const STDERR_CAP = 2000
const SEARCH =
  /(^|[;&|(]\s*|\bxargs\s+|\btime\s+)(rg|grep|egrep|fgrep|ag|find|fd|ls|tree|git\s+(diff|log|show|grep|blame))\b/

export function isSearchCommand(command) {
  return SEARCH.test(command)
}

function limits(env) {
  const parse = (value, fallback) => {
    const number = Number.parseInt(value ?? '', 10)
    return Number.isFinite(number) && number > 0 ? number : fallback
  }
  return {
    search: parse(env.TOOLBOX_OUTPUT_CAP_SEARCH, DEFAULT_SEARCH_CAP),
    other: parse(env.TOOLBOX_OUTPUT_CAP_OTHER, DEFAULT_OTHER_CAP),
  }
}

function cut(text, cap, keepTail) {
  if (!keepTail) return text.slice(0, cap)
  const head = Math.floor(cap * 0.6)
  return `${text.slice(0, head)}\n[…]\n${text.slice(text.length - (cap - head))}`
}

function savePath(event, dir) {
  const id = String(event.tool_use_id || Date.now()).replace(/[^\w-]/g, '')
  return join(dir, `${id}.txt`)
}

export function capOutput(
  event,
  { env = process.env, dir = join(tmpdir(), 'toolbox-output') } = {},
) {
  if (env.TOOLBOX_OUTPUT_CAP === '0') return null
  if (event?.tool_name !== 'Bash') return null
  const response = event.tool_response
  if (!response || typeof response !== 'object' || response.isImage) return null
  const stdout = typeof response.stdout === 'string' ? response.stdout : ''
  const stderr = typeof response.stderr === 'string' ? response.stderr : ''
  const command = String(event.tool_input?.command ?? '')
  const search = isSearchCommand(command)
  const cap = search ? limits(env).search : limits(env).other
  if (stdout.length <= cap && stderr.length <= STDERR_CAP) return null

  const file = savePath(event, dir)
  mkdirSync(dir, { recursive: true })
  writeFileSync(file, stderr ? `${stdout}\n--- stderr ---\n${stderr}` : stdout)
  const total = stdout.length + stderr.length
  const note = `\n[toolbox: output cut to ${cap} of ${total} characters to save context. Full output: ${file}. Read a range of it or narrow the command.]`
  return {
    hookSpecificOutput: {
      hookEventName: 'PostToolUse',
      updatedToolOutput: {
        ...response,
        stdout: (stdout.length > cap ? cut(stdout, cap, !search) : stdout) + note,
        stderr: stderr.length > STDERR_CAP ? cut(stderr, STDERR_CAP, true) : stderr,
      },
    },
  }
}

async function readStdin() {
  let data = ''
  for await (const chunk of process.stdin) data += chunk
  return data
}

// Compare real paths: /tmp and plugin folders can be symlinks.
const isMain = () => {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
  } catch {
    return false
  }
}

if (isMain()) {
  try {
    const output = capOutput(JSON.parse(await readStdin()))
    if (output) process.stdout.write(JSON.stringify(output))
  } catch {
    // A failed cap must never hide or block a tool result.
  }
}
