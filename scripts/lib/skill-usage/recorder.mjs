// Cloud project threads run the agent outside the container that runs the hooks, so there is no
// transcript to read. This writes a small one from the hook inputs, in the same format, so tasks
// are read one way everywhere. It has no replies and no token counts, and keeps output only from
// test runs and failed calls.
import { appendFileSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { sha } from './episodes.mjs'
import { isTest } from './signals.mjs'

const RESULT = 2000
/** The tool inputs a task row needs; file contents and the rest are dropped. */
const INPUTS = ['command', 'file_path', 'notebook_path', 'skill']

const resultText = (input) => {
  const { tool_response: response, error } = input
  if (error) return String(error)
  if (typeof response === 'string') return response
  return [response?.stdout, response?.stderr].filter(Boolean).join('\n')
}

function toolRecords(input) {
  const id = input.tool_use_id
  const args = Object.fromEntries(
    INPUTS.filter((key) => key in (input.tool_input ?? {})).map((key) => [
      key,
      input.tool_input[key],
    ]),
  )
  const failed =
    input.hook_event_name === 'PostToolUseFailure' || input.tool_response?.success === false
  const result = {
    type: 'tool_result',
    tool_use_id: id,
    is_error: failed,
    content:
      failed || isTest({ name: input.tool_name, args }) ? resultText(input).slice(-RESULT) : '',
  }
  return [
    {
      type: 'assistant',
      message: { content: [{ type: 'tool_use', id, name: input.tool_name, input: args }] },
    },
    { type: 'user', message: { content: [result] } },
  ]
}

function recordsOf(input, now) {
  const event = input.hook_event_name
  if (event === 'UserPromptSubmit')
    return [
      {
        type: 'user',
        // A message sent mid-turn carries the prompt id of the turn it joins, so the id alone would
        // give two requests one task.
        uuid: `${input.prompt_id ?? input.session_id}:${now}`,
        message: { content: input.prompt ?? '' },
      },
    ]
  if (event === 'PostToolUse' || event === 'PostToolUseFailure') return toolRecords(input)
  if (event === 'SubagentStart') return [{ type: 'subagent-start' }]
  return event === 'Stop' ? [{ type: 'assistant', message: { content: [] } }] : []
}

/** Add one hook input to its session's record, and return the record's path. */
export function recordHook(dir, input, now = Date.now()) {
  const folder = join(dir, 'task-sessions')
  const path = join(folder, `${sha(input.session_id)}.jsonl`)
  const shared = {
    recorded: true,
    timestamp: new Date(now).toISOString(),
    sessionId: input.session_id,
    cwd: input.cwd,
    ...(input.agent_id ? { helper: input.agent_id } : {}),
  }
  const records = recordsOf(input, now)
  // The plugin can load after the first message, which then never reached a hook.
  if (records.length && !existsSync(path) && input.hook_event_name !== 'UserPromptSubmit')
    records.unshift({
      type: 'user',
      // The time keeps this task apart from one that an earlier container of the session recorded.
      uuid: `${input.session_id}:${now}`,
      unseen: true,
      helper: undefined,
      message: { content: '' },
    })
  mkdirSync(folder, { recursive: true })
  if (records.length)
    appendFileSync(
      path,
      records.map((record) => `${JSON.stringify({ ...shared, ...record })}\n`).join(''),
      { mode: 0o600 },
    )
  return path
}
