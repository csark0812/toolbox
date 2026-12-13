#!/usr/bin/env node
// UserPromptSubmit hook: a short, per-message nudge toward the toolbox skill index.
// In a long thread a new message lands after a brief or plan, and the session-start index is far
// back; this puts the reminder next to the request itself. Silent on short follow-ups.
// TOOLBOX_PROMPT_HINT: `match` (default: name the skills a message looks like), `generic`
// (one reminder line on every non-trivial message), or `0` (off).
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const FOLLOW_UP =
  /^(?:y(?:es|ea|eah|ep|up)?|no(?:pe)?|ok(?:ay)?|k|sure|done|status|update|thanks?|ty|lgtm|nice|cool|go|go ahead|do it|you do it|keep going|continue|automerge|merge(?: it| \d+)?|ship it|check now|both|all|\w)[.!?]*$/i

/** The person's own words: the human message inside a thread wake, else the prompt without tags. */
export function personText(prompt = '') {
  const human = [...prompt.matchAll(/<message\b[^>]*from="human"[^>]*>([\s\S]*?)<\/message>/g)]
  const cited = [...prompt.matchAll(/<cited\b[^>]*author="user"[^>]*>([\s\S]*?)<\/cited>/g)]
  const text = human.length ? human.at(-1)[1] : cited.length ? cited.at(-1)[1] : prompt
  return text
    .replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

export const isFollowUp = (text) => text.split(' ').length <= 4 && FOLLOW_UP.test(text)

/** skill → prompt pattern. Wording paraphrases hooks/skill-routing.md. */
export const PROMPT_PATTERNS = {
  'evidence-based-debugging':
    /\b(?:bug|broken|wrong|error|crash(?:es|ed|ing)?|fail(?:s|ing|ed)?|doesn'?t work|isn'?t working|not working|regression|stuck|screwing up)\b/i,
  probe:
    /(?:^why\b|\bwhy (?:is|are|does|do|did|can'?t|isn'?t|won'?t|would|not)\b|\bis (?:this|that|it) (?:right|correct|true)\b|\bhow come\b|\bexplain\b|\bor our bug\b)/i,
  'css-craft':
    /\b(?:padding|margin|spacing|align(?:ed|ment)?|centered|overflow|dark mode|light mode|contrast|shadow|z-index|font size|looks? (?:off|odd|weird|wrong|bad))\b/i,
  'babysit-pr':
    /\b(?:ci (?:is )?(?:red|failing)|checks? (?:are )?failing|review comments|ready to merge|mergeable|merge when)\b/i,
  'code-review': /\b(?:review (?:this|the|my|that)|look over|safe to (?:ship|merge))\b/i,
  'refactor-companion':
    /\b(?:rename|migrate|consolidate|tidy|clean ?up|extract|replace \w+ with)\b/i,
  tdd: /\b(?:add|implement|support)\b[^.?!]{0,60}\b(?:function|flag|option|endpoint|field|parser|command|validation)\b/i,
  swatches: /\b(?:options for|variations?|a few versions|try \d|which looks better|mock ?ups?)\b/i,
  taste: /\b(?:redesign|restyle|landing page|new (?:page|screen)|facelift|ugly)\b/i,
  workflow: /(?:^|\s)1[).]\s.+\s2[).]\s/,
}

export const matchedSkills = (text) =>
  Object.entries(PROMPT_PATTERNS)
    .filter(([, pattern]) => pattern.test(text))
    .map(([skill]) => skill)

const GENERIC =
  'Toolbox check: before acting on this message, decide whether it is a new request that fits a toolbox skill (see the session-start skill index). If one fits, call the Skill tool with it first, even while an earlier plan or brief is in progress.'

export function hintFor(prompt, env = process.env) {
  const mode = env.TOOLBOX_PROMPT_HINT ?? 'match'
  if (mode === '0') return null
  const text = personText(prompt)
  if (!text || isFollowUp(text)) return null
  let context = GENERIC
  if (mode !== 'generic') {
    const skills = matchedSkills(text).slice(0, 2)
    if (!skills.length) return null
    const named = skills.map((skill) => `toolbox:${skill}`).join(' or ')
    context = `Toolbox check: this message may fit ${named}. If it does, call the Skill tool with it before acting, even while an earlier plan or brief is in progress; if not, carry on.`
  }
  return { hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: context } }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const input = JSON.parse(readFileSync(0, 'utf8') || '{}')
    const output = hintFor(String(input.prompt ?? ''))
    if (output) process.stdout.write(JSON.stringify(output))
  } catch {
    // A hint must never block a message.
  }
}
