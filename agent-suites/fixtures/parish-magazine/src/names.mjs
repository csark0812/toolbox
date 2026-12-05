// The names index at the back of the parish magazine archive. See README.md for the rules.
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Where a name is mentioned: whole words, any case. */
export function mentions(text, name) {
  return new RegExp(`\\b${escape(name)}\\b`, 'i').test(text)
}

/**
 * For every name, in the order given, the pages it is mentioned on ("2026-03 p4"), in issue
 * order then page order. A name with no mentions is listed with no pages.
 */
export function nameIndex(issues, names) {
  return names.map((name) => {
    const pages = []
    for (const issue of issues) {
      issue.pages.forEach((text, i) => {
        if (mentions(text, name)) pages.push(`${issue.issue} p${i + 1}`)
      })
    }
    return { name, pages }
  })
}
