#!/usr/bin/env node
// The pick log: one record of every round and its pick, shared by all worktrees of a project.
//   node <skill>/scripts/record.mjs path                     print where the log lives
//   node <skill>/scripts/record.mjs status                   none-streak, Drop traits, STOP line
//   node <skill>/scripts/record.mjs add --round <name> --mode <directions|variables|in-app|question>
//        --asked "..." [--options "..."] --picked "<letter, mix or none>" [--reason "..."]
//        [--outcome <picked|changed|none|other>] [--axis <what was wrong>] [--by user|agent]
//        [--strength slight|clear] [--keep "..."] [--drop "..."] [--open "..."] [--reference "..."] [--carry "..."]
//        [--components "..."] [--data "..."] [--exceptions "..."] [--tokens "..."]
//   node <skill>/scripts/record.mjs retro --asked "..." --outcome "..." --worked "..." --missed "..."
//        --process "..." --next "<rule> · <rule>" [--quotes "..."] [--rounds "<first>..<last>"]
// A retro closes every swatches session. It goes to <log dir>/retros.md and to the cross-project
// store ($SWATCHES_RETROS, default ~/.toolbox/swatches-retros.md); `status` prints the newest
// Next-time rules from both, and RETRO DUE while rounds have no retro after them.
// The log lives in the repository's common git directory (<git-common-dir>/swatches/picks.md), so a
// worktree that is removed takes none of it along. Outside git it is <project>/.swatches/picks.md.
// --project <dir> picks the project (default: the current folder); --log <file> overrides the path.
// After `add`, a Keep or Drop trait that also appears in another project's log is offered for the
// private taste profile ($TASTE_PROFILE, default ~/.agents/taste-profile.md); nothing is written there.
// A slight pick (--strength slight) stays in the log, but its Drop traits ban nothing: they only lost a
// close call. They are left out of `status`, of the sheet's dropped-trait check and of profile offers.
// Inside the toolbox plugin or clone, `add` and `retro` also log how the round ended to the design log
// (docs/design-outcomes.md); a copy of this skill alone skips that. --outcome is read from --picked when
// left out. --axis takes one or more of AXES, comma-separated. --by agent marks a pick no user made.
// Node 22+, no dependencies.
import { execFileSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

/** How a round ended. `other`: the user asked for something that was not among the options. */
export const OUTCOMES = ['picked', 'changed', 'none', 'other']
/** What the user objected to, in fixed words, so PostHog can count it without reading any text. */
export const AXES = [
  'layout',
  'type',
  'colour',
  'spacing',
  'density',
  'motion',
  'copy',
  'content',
  'generic', // seen before, or not this product's
  'alike', // the options did not differ enough
  'broken', // an option looked crashed or unfinished
  'other',
]

/**
 * How a round ended, from the words recorded as picked. "B" is `picked`; "B with A's type", "A + C"
 * and "mix" are `changed`; "none" and "neither" are `none`; anything else is `other`.
 */
export function outcomeOf(picked = '') {
  const text = picked.split(' · ')[0].trim()
  if (/^(?:none|neither)\b/i.test(text)) return 'none'
  if (/^mix\b/i.test(text)) return 'changed'
  const option = text.match(/^(?:option\s+)?[A-Z]\d{0,2}(?![\w'’])(.*)$/i)
  // "a different layout" and "I want tabs" start with a word, not with option A or I.
  if (!option || /^(?:a|[iI])\s+(?!with|but|and|plus|minus|without)\w/.test(text)) return 'other'
  return /^[\s.!]*(?:\([^)]*\))?[\s.!]*$/.test(option[1]) ? 'picked' : 'changed'
}

/** Log one step of this design to the toolbox design log, when this copy of the skill has one. */
export async function track(stage, values) {
  try {
    const { trackDesign } = await import(new URL('../../scripts/design.mjs', import.meta.url))
    await trackDesign(stage, 'swatches', values)
  } catch {
    // The skill is installed without the toolbox scripts.
  }
}

/** Where the project's pick log lives: the common git directory, else the project's `.swatches/`. */
export function logPath(project = process.cwd()) {
  try {
    const common = execFileSync(
      'git',
      ['rev-parse', '--path-format=absolute', '--git-common-dir'],
      { cwd: project, stdio: ['ignore', 'pipe', 'ignore'], encoding: 'utf8' },
    ).trim()
    return join(common, 'swatches', 'picks.md')
  } catch {
    return join(resolve(project), '.swatches', 'picks.md')
  }
}

/** The project's name for cross-project trait matching: the main checkout's folder name. */
function projectName(log) {
  const parent = dirname(dirname(log))
  return basename(basename(parent) === '.git' ? dirname(parent) : parent)
}

/** Each `## ` entry with its fields, oldest first. */
export function readEntries(text) {
  return text
    .split(/^## /m)
    .slice(1)
    .map((block) => {
      const [title, ...lines] = block.split('\n')
      const fields = {}
      for (const line of lines) {
        const match = line.match(/^([A-Z][A-Za-z ]+):\s*(.*)$/)
        if (match) fields[match[1].toLowerCase()] = match[2].trim()
      }
      return { title: title.trim(), fields }
    })
}

/** One trait as compared: lowercase words joined by hyphens. */
const normal = (trait) =>
  trait
    .toLowerCase()
    .replace(/["“”']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** The traits listed in a field such as `Drop: glow, accent flash · heavier ink`. */
export const traits = (field = '') => field.split(/[,;·]/).map(normal).filter(Boolean)

const sameTrait = (a, b) => a === b || `-${a}-`.includes(`-${b}-`) || `-${b}-`.includes(`-${a}-`)

/** How many rounds in a row, ending with the newest, were answered "none". */
export function noneStreak(entries) {
  let streak = 0
  for (const entry of [...entries].reverse()) {
    if (!/^none\b/i.test(entry.fields.picked ?? '')) break
    streak++
  }
  return streak
}

/** Every Drop trait in the log, except those that only lost a slight pick. */
export const droppedTraits = (entries) => [
  ...new Set(
    entries
      .filter((entry) => entry.fields.strength !== 'slight')
      .flatMap((entry) => traits(entry.fields.drop)),
  ),
]

/** The option traits that repeat something the user dropped. */
export const matchesDrop = (optionTraits, dropped) =>
  optionTraits.map(normal).filter((trait) => dropped.some((drop) => sameTrait(trait, drop)))

/** Older per-checkout logs: this project's `.swatches/picks.md`, then the main checkout's. */
export const olderLogs = (log, project = process.cwd()) =>
  [
    join(resolve(project), '.swatches', 'picks.md'),
    join(dirname(dirname(dirname(log))), '.swatches', 'picks.md'),
  ].filter((path) => path !== log && existsSync(path))

/** The log's text: the shared log, or an older per-checkout log until the first shared write. */
export function readLog(log, project) {
  if (existsSync(log)) return readFileSync(log, 'utf8')
  const [older] = olderLogs(log, project)
  return older ? readFileSync(older, 'utf8') : ''
}

/** The project's retro file, beside its pick log. */
export const retroPath = (log) => join(dirname(log), 'retros.md')

/** The cross-project retro store: every project's retros, newest last. */
export const retroStore = () =>
  process.env.SWATCHES_RETROS ?? join(homedir(), '.toolbox', 'swatches-retros.md')

const readIf = (path) => (existsSync(path) ? readFileSync(path, 'utf8') : '')

/** Next-time rules from the newest retros, newest first, without repeats. */
export function nextRules(text, limit) {
  const rules = readEntries(text)
    .reverse()
    .flatMap((entry) =>
      (entry.fields['next time'] ?? '')
        .split('·')
        .map((rule) => rule.trim())
        .filter(Boolean)
        .map((rule) => ({ rule, from: entry.title })),
    )
  const seen = new Set()
  return rules
    .filter(({ rule }) => !seen.has(normal(rule)) && seen.add(normal(rule)))
    .slice(0, limit)
}

/** Rounds recorded after the newest retro (the pick log counts every round, the retro names none). */
export function roundsSinceRetro(entries, retroText) {
  const last = readEntries(retroText).at(-1)?.fields.recorded
  const since = last ? Number(last) : 0
  return Math.max(0, entries.length - since)
}

/** The log's state as the next round sees it, with the STOP line when two "none" answers ran. */
export function status(log, project) {
  const entries = readEntries(readLog(log, project))
  const streak = noneStreak(entries)
  const retros = readIf(retroPath(log))
  const due = roundsSinceRetro(entries, retros)
  const local = nextRules(retros, 8)
  const known = new Set(local.map(({ rule }) => normal(rule)))
  return {
    log,
    entries: entries.length,
    streak,
    dropped: droppedTraits(entries),
    nextHere: local,
    nextElsewhere: nextRules(readIf(retroStore()), 12)
      .filter(({ rule }) => !known.has(normal(rule)))
      .slice(0, 6),
    retroDue: due
      ? `RETRO DUE: ${due} round(s) recorded since the last retro. Write one with record.mjs retro before ending this session.`
      : null,
    stop:
      streak >= 2
        ? `STOP: ${streak} rounds of none in a row. Ask the user one question (a reference, or which axis is wrong) and record it with --mode question before building another round.`
        : null,
  }
}

const FIELDS = [
  ['asked', 'Asked'],
  ['options', 'Options'],
  ['outcome', 'Outcome'],
  ['axis', 'Axis'],
  ['by', 'Picked by'],
  ['strength', 'Strength'],
  ['keep', 'Keep'],
  ['drop', 'Drop'],
  ['open', 'Open'],
  ['reference', 'Reference'],
  ['carry', 'Carry into build'],
  ['components', 'Components'],
  ['data', 'Data'],
  ['exceptions', 'Exceptions'],
  ['tokens', 'Settled tokens'],
]

/** One entry as Markdown, in the log's field order. */
export function formatEntry(values, date = new Date()) {
  const day = date.toLocaleDateString('en-CA')
  const lines = [`## ${day} · ${values.round} · ${values.mode}`, '']
  for (const [key, label] of FIELDS.slice(0, 2))
    if (values[key]) lines.push(`${label}: ${values[key]}`)
  const picked = values.picked ?? (values.mode === 'question' ? 'answered' : '')
  lines.push(`Picked: ${picked}${values.reason ? ` · "${values.reason}"` : ''}`)
  for (const [key, label] of FIELDS.slice(2))
    if (values[key]) lines.push(`${label}: ${values[key]}`)
  return `${lines.join('\n')}\n`
}

/**
 * A first write to the shared log carries over an older `.swatches/picks.md`, from this worktree or
 * from the main checkout beside the common git directory.
 */
function startLog(log, project) {
  if (existsSync(log)) return null
  mkdirSync(dirname(log), { recursive: true })
  const [older] = olderLogs(log, project)
  if (older) {
    writeFileSync(log, readFileSync(older, 'utf8').replace(/\n*$/, '\n\n'))
    return older
  }
  writeFileSync(log, '')
  return null
}

/** Traits from this entry that another project's log also kept or dropped. */
function profileCandidates(values, log) {
  const store = process.env.SWATCHES_TRAITS ?? join(homedir(), '.toolbox', 'swatches-traits.jsonl')
  const profile = process.env.TASTE_PROFILE ?? join(homedir(), '.agents', 'taste-profile.md')
  const project = projectName(log)
  const seen = existsSync(store)
    ? readFileSync(store, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line))
    : []
  const inProfile = existsSync(profile) ? normal(readFileSync(profile, 'utf8')) : ''
  const fresh = [
    ...traits(values.keep).map((trait) => ({ kind: 'keep', trait })),
    ...traits(values.drop).map((trait) => ({ kind: 'drop', trait })),
  ]
  mkdirSync(dirname(store), { recursive: true })
  for (const row of fresh) appendFileSync(store, `${JSON.stringify({ ...row, project })}\n`)
  return fresh.flatMap((row) => {
    const others = [
      ...new Set(
        seen
          .filter((old) => old.kind === row.kind && old.project !== project)
          .filter((old) => sameTrait(old.trait, row.trait))
          .map((old) => old.project),
      ),
    ]
    if (!others.length || `-${inProfile}-`.includes(`-${row.trait}-`)) return []
    return [
      `PROFILE? ${row.kind} "${row.trait}" also came up in ${others.join(', ')}. Ask the user before adding it to ${profile}.`,
    ]
  })
}

const RETRO_FIELDS = [
  ['asked', 'Asked'],
  ['rounds', 'Rounds'],
  ['outcome', 'Outcome'],
  ['worked', 'Worked'],
  ['missed', 'Missed'],
  ['process', 'Process'],
  ['quotes', 'User words'],
  ['next', 'Next time'],
]

/**
 * One retro as Markdown. `Recorded` is the pick log's entry count at the time, so the next
 * `status` knows which rounds the retro covered; `Picks` sums those rounds.
 */
export function formatRetro(values, { project, entries, covered }, date = new Date()) {
  const day = date.toLocaleDateString('en-CA')
  const picks = covered.map((entry) => entry.fields.picked?.split(' · ')[0]).filter(Boolean)
  const nones = picks.filter((pick) => /^none\b/i.test(pick)).length
  const lines = [`## ${day} · ${project} · retro`, '']
  for (const [key, label] of RETRO_FIELDS.slice(0, 2))
    if (values[key]) lines.push(`${label}: ${values[key]}`)
  lines.push(
    `Picks: ${covered.length} round(s), ${nones} answered none${picks.length ? ` (${picks.join(' → ')})` : ''}`,
  )
  for (const [key, label] of RETRO_FIELDS.slice(2))
    if (values[key]) lines.push(`${label}: ${values[key]}`)
  lines.push(`Recorded: ${entries}`)
  return `${lines.join('\n')}\n`
}

async function writeRetro(values, log, project) {
  const missing = ['asked', 'outcome', 'worked', 'missed', 'process', 'next'].filter(
    (key) => !values[key],
  )
  if (missing.length) {
    console.error(`record.mjs retro: missing --${missing.join(', --')}`)
    process.exit(2)
  }
  const entries = readEntries(readLog(log, project))
  const path = retroPath(log)
  const since = roundsSinceRetro(entries, readIf(path))
  const text = formatRetro(values, {
    project: projectName(log),
    entries: entries.length,
    covered: entries.slice(entries.length - since),
  })
  for (const file of [path, retroStore()]) {
    mkdirSync(dirname(file), { recursive: true })
    appendFileSync(file, `${readIf(file).trim() ? '\n' : ''}${text}`)
  }
  console.log(`retro recorded in ${path} and ${retroStore()} (covers ${since} round(s))`)
  await track('closed', {})
}

function parse(argv) {
  const values = {}
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) continue
    values[argv[i].slice(2)] = argv[i + 1]
    i++
  }
  return values
}

/** What `add` cannot record: missing parts, or a word outside a fixed list. Null when it is fine. */
function problemWith(values) {
  const listed = (key, words) =>
    key in values && !words.includes(values[key]) ? `--${key} takes ${words.join(' or ')}` : null
  const axes = (values.axis ?? '').split(',').map((axis) => axis.trim())
  const missing = ['round', 'mode', 'asked'].filter((key) => !values[key])
  if (values.mode !== 'question' && !values.picked) missing.push('picked')
  return (
    listed('strength', ['slight', 'clear']) ??
    listed('outcome', OUTCOMES) ??
    listed('by', ['user', 'agent']) ??
    ('axis' in values && !axes.every((axis) => AXES.includes(axis))
      ? `--axis takes one or more of ${AXES.join(', ')}, separated by commas`
      : null) ??
    (missing.length ? `missing --${missing.join(', --')}` : null)
  )
}

async function main() {
  const [command, ...rest] = process.argv.slice(2)
  const values = parse(rest)
  const project = values.project ?? process.cwd()
  const log = values.log ? resolve(values.log) : logPath(project)
  if (command === 'path') return console.log(log)
  if (command === 'status') {
    const state = status(log, project)
    console.log(`log: ${state.log} (${state.entries} entries)`)
    console.log(`none in a row: ${state.streak}`)
    console.log(`dropped traits: ${state.dropped.join(', ') || '(none)'}`)
    if (state.stop) console.log(state.stop)
    for (const { rule, from } of state.nextHere)
      console.log(`next time (this project, ${from}): ${rule}`)
    for (const { rule, from } of state.nextElsewhere) console.log(`next time (${from}): ${rule}`)
    if (state.retroDue) console.log(state.retroDue)
    return
  }
  if (command === 'retro') return writeRetro(values, log, project)
  if (command === 'add') {
    const problem = problemWith(values)
    if (problem) {
      console.error(`record.mjs add: ${problem}`)
      process.exit(2)
    }
    if (values.mode !== 'question') values.outcome ??= outcomeOf(values.picked)
    const carried = startLog(log, project)
    if (carried) console.log(`carried over the older log at ${carried}`)
    appendFileSync(log, `${readFileSync(log, 'utf8').trim() ? '\n' : ''}${formatEntry(values)}`)
    const state = status(log, project)
    console.log(`recorded in ${log} (${state.entries} entries, none in a row: ${state.streak})`)
    if (state.stop) console.log(state.stop)
    if (values.strength !== 'slight')
      for (const line of profileCandidates(values, log)) console.log(line)
    await track('answered', {
      mode: values.mode,
      picked: values.picked,
      outcome: values.outcome ?? null,
      axis: values.axis ? values.axis.split(',').map((axis) => axis.trim()) : [],
      by: values.by ?? 'user',
      strength: values.strength ?? null,
      streak: state.streak,
      reason: values.reason,
      keep: values.keep,
      drop: values.drop,
    })
    return
  }
  console.error(
    'Usage: node record.mjs path | status | retro --asked "..." --outcome "..." --worked "..." --missed "..." --process "..." --next "..." | add --round <name> --mode <mode> --asked "..." --picked "..." [--outcome picked|changed|none|other, --axis, --by user|agent, --strength slight|clear, --keep, --drop, --open, --reference, --carry, --components, --data, --exceptions, --tokens]',
  )
  process.exit(2)
}

// Not awaited: the design log imports this file, and a top-level await would make the two wait on each other.
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main()
