#!/usr/bin/env node
// Remove git worktrees that agents left behind. Dry run unless --apply.
//
//   node scripts/worktree-sweep.mjs [--apply] [--idle-days 3] [--root ~/Repositories]... [--no-sizes]
//
// Removes linked worktrees that are idle, clean, unlocked and not in use by a process; their
// branches stay. Clears ignored build output in idle worktrees that hold unsaved work, and lists
// those worktrees instead of removing them. Writes the report to ~/.toolbox/worktree-sweep/
// (TOOLBOX_SWEEP_DIR overrides it). See docs/worktree-sweep.md.
import { mkdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { renderSweep, sweep } from './lib/worktree-sweep.mjs'

const { values } = parseArgs({
  options: {
    apply: { type: 'boolean', default: false },
    'idle-days': { type: 'string', default: '3' },
    root: { type: 'string', multiple: true },
    'no-sizes': { type: 'boolean', default: false },
  },
})

const idleDays = Number(values['idle-days'])
if (!Number.isFinite(idleDays) || idleDays < 1) {
  console.error('--idle-days must be a number of days, 1 or more')
  process.exit(2)
}
const roots = (values.root?.length ? values.root : [join(homedir(), 'Repositories')]).map((r) =>
  r.replace(/^~(?=\/|$)/, homedir()),
)

const result = sweep({ roots, idleDays, apply: values.apply, sizes: !values['no-sizes'] })
const text = renderSweep(result)
const dir = process.env.TOOLBOX_SWEEP_DIR || join(homedir(), '.toolbox', 'worktree-sweep')
mkdirSync(dir, { recursive: true })
const stamp = result.at.replace(/[:.]/g, '-')
writeFileSync(
  join(dir, `${stamp}${result.apply ? '' : '-dry'}.json`),
  JSON.stringify(result, null, 2),
)
writeFileSync(join(dir, 'last.json'), JSON.stringify(result, null, 2))
writeFileSync(join(dir, 'last.md'), text)
process.stdout.write(text)
process.exitCode = result.errors.length ? 1 : 0
