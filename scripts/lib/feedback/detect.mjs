// Finds the moments worth learning from in Claude Code hook inputs: a message that corrects earlier
// work, a request to record feedback, and a command that keeps failing the same way. Keyword
// heuristics: the hook only asks Claude to look, and Claude decides whether it was a correction.
import { withoutReminders } from '../skill-usage/claude-transcript.mjs'
import { classifyNextPrompt, CORRECTION } from '../skill-usage/signals.mjs'

/** Weak signs count only near the start: a long brief that says "still broken" later is not a complaint. */
const HEAD = 400
/** Plain dislikes count anywhere in a message a person would type or dictate. */
const BODY = 2000
const DISLIKE =
  /\b(?:i (?:\w+ )?(?:do not|don'?t|didn'?t) (?:\w+ )?like|i (?:\w+ )?(?:hate|dislike)|sucks?|too literal(?:ly)?|you (?:didn'?t|forgot|missed|broke|ignored|were supposed to|should(?:n'?t)? have)|i (?:already )?(?:told|asked) you)\b/i
const WRONG =
  /\b(?:(?:do not|don'?t|didn'?t) (?:\w+ )?(?:like|want(?:ed)? (?:this|that))|not what i|none really|(?:this|that|it)(?:'?s| is| are)? (?:still )?(?:wrong|ugly|broken|worse|not (?:right|working|good))|(?:doesn'?t|does not|didn'?t|isn'?t|still not) work(?:ing)?|why (?:did|are|do|would) you)\b/i
const MISSED =
  /\b(?:(?:should(?:'?ve| have|a)|could have) (?:been )?(?:caught|noticed|flagged|found)|how did (?:you|(?:the )?(?:code )?review|this) (?:miss|get (?:past|through))|slipped (?:past|through))\b/i
const REQUEST = /\b(?:record|log|save|leave|give|capture)\b.{0,24}\bfeedback\b/i
const HOST_TEXT =
  /^\s*<(?:task-notification|local-command-|bash-|command-|ci-monitor-event\b|relay\b|cross-session-message\b)/

const ENTITIES = {
  '&#39;': "'",
  '&#34;': '"',
  '&quot;': '"',
  '&lt;': '<',
  '&gt;': '>',
  '&amp;': '&',
}
const unescape = (text) => text.replace(/&(?:#39|#34|quot|lt|gt|amp);/g, (found) => ENTITIES[found])

/**
 * What the person typed in a submitted prompt, or '' when another agent or the host wrote it. In a
 * claude.ai project thread the prompt is a <wake> envelope, and only a <message> marked as the
 * human's own is theirs.
 */
export function typedText(prompt) {
  if (typeof prompt !== 'string') return ''
  const text = withoutReminders(prompt)
  if (/<(?:wake|coordinator-relay)\b/.test(text)) {
    const messages = text.matchAll(/<message\b([^>]*)>([\s\S]*?)<\/message>/g)
    return [...messages]
      .filter(([, tag]) => /\btrigger="true"/.test(tag) && /\bfrom="human"/.test(tag))
      .map(([, , body]) => unescape(body).trim())
      .join('\n')
  }
  if (HOST_TEXT.test(text)) return ''
  return text.replace(/<pasted_content\b[\s\S]*?<\/pasted_content[^>]*>/g, '').trim()
}

/** `request` (record feedback), `missed` (an earlier check let it through), `correction`, or null. */
export function promptSignal(text) {
  const body = text.slice(0, BODY).replace(/’/g, "'").trim()
  const head = body.slice(0, HEAD)
  if (REQUEST.test(head)) return 'request'
  if (MISSED.test(head)) return 'missed'
  return CORRECTION.test(head) || WRONG.test(head) || DISLIKE.test(body) ? 'correction' : null
}

/** What a person's next message says about finished work. `prompt` is the request it followed. */
export function reactionOf(text, prompt = '') {
  if (['correction', 'missed'].includes(promptSignal(text))) return 'correction'
  return classifyNextPrompt({ text }, prompt)
}

/**
 * One failure's identity: the command and the end of its output, without digits, so a new timing or
 * line number is the same failure. A test that fails differently each time is progress, not a loop.
 */
export function failureKey({ command, error }) {
  const plain = (value) =>
    String(value ?? '')
      .replace(/\d+/g, '#')
      .replace(/\s+/g, ' ')
      .trim()
  return `${plain(command)}\n${plain(error).slice(-600)}`
}
