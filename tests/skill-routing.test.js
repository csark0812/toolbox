import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SKILLS } from '../src/expected-skills.ts'
import { INDEX_PATH, routingOutput } from '../scripts/skill-routing.mjs'

const root = join(import.meta.dirname, '..')
// Skills that run only when named; the index is for automatic routing.
const EXPLICIT_ONLY = new Set(
  SKILLS.filter((skill) => skill.invocation === 'explicit').map((skill) => skill.slug),
)
const index = readFileSync(INDEX_PATH, 'utf8')
const indexed = [...index.matchAll(/^- ([a-z-]+): /gm)].map((m) => m[1])

describe('skill routing index', () => {
  it('names every automatic plugin skill once, and only real skills', () => {
    const skills = readdirSync(root).filter((name) => existsSync(join(root, name, 'SKILL.md')))
    const automatic = skills.filter((slug) => !EXPLICIT_ONLY.has(slug)).sort()
    expect([...indexed].sort()).toEqual(automatic)
  })

  it("tells a session that briefs another agent to name the skill on the brief's first line", () => {
    expect(index).toMatch(/brief[^\n]*first line[^\n]*`Load toolbox:<skill> first`/i)
  })

  it('stays small: under 2,700 characters', () => {
    expect(index.length).toBeLessThan(2700)
  })

  it('is sent as SessionStart context, and not when turned off', () => {
    expect(routingOutput({}).hookSpecificOutput).toMatchObject({
      hookEventName: 'SessionStart',
      additionalContext: index.trim(),
    })
    expect(routingOutput({ TOOLBOX_SKILL_ROUTING: '0' })).toBeNull()
  })

  it('is registered as a plugin SessionStart hook', () => {
    const hooks = JSON.parse(readFileSync(join(root, 'hooks', 'hooks.json'), 'utf8')).hooks
    expect(hooks.SessionStart[0].hooks[0].command).toContain('scripts/skill-routing.mjs')
  })
})
