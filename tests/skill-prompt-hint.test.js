import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { hintFor, personText } from '../scripts/skill-prompt-hint.mjs'

const wake = (text) =>
  `<wake reason="mention"><project><thread><message trigger="true" from="human" id="m">${text}</message></thread></project><system-note>status</system-note></wake>`
const context = (prompt, env = {}) => hintFor(prompt, env)?.hookSpecificOutput.additionalContext

describe('per-message skill hint', () => {
  it('reads only the human message inside a thread wake', () => {
    expect(personText(wake('why is that read failing'))).toBe('why is that read failing')
  })

  it('names the skills a real request looks like', () => {
    expect(context(wake('why is that read failing'))).toContain('toolbox:probe')
    expect(context(wake('the shadow really looks odd on light mode'))).toContain(
      'toolbox:css-craft',
    )
    expect(context('ember bar - level is wrong')).toContain('toolbox:evidence-based-debugging')
  })

  it('stays silent on follow-ups and on messages that match nothing', () => {
    for (const text of ['yes', 'merge 110', 'keep going', 'status', 'can we show images'])
      expect(context(wake(text))).toBeUndefined()
  })

  it('has a generic mode and an off switch', () => {
    expect(context(wake('can we show images'), { TOOLBOX_PROMPT_HINT: 'generic' })).toMatch(
      /^Toolbox check/,
    )
    expect(context(wake('yes'), { TOOLBOX_PROMPT_HINT: 'generic' })).toBeUndefined()
    expect(context(wake('why is it failing'), { TOOLBOX_PROMPT_HINT: '0' })).toBeUndefined()
  })

  it('is registered as a plugin UserPromptSubmit hook', () => {
    const hooks = JSON.parse(
      readFileSync(join(import.meta.dirname, '..', 'hooks', 'hooks.json')),
    ).hooks
    expect(hooks.UserPromptSubmit[0].hooks[0].command).toContain('scripts/skill-prompt-hint.mjs')
  })
})
