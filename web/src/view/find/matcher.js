/**
 * What FIND looks for, and where it is in a text. Pure functions: they also run in the worker
 * (worker.js), away from the screen.
 *
 * A search is always carried out as a regular expression: plain text is turned into one that
 * matches it letter for letter, an expression is used as written. The flags that go with it:
 *   g  every match          m  ^ and $ also stand at the start and end of every line and block
 *   i  unless SAME CASE     u  full Unicode, where the expression allows it
 */

/** More matches than this are not collected; the search says that it stopped. */
export const MAX_MATCHES = 2000

const SPECIAL = /[.*+?^${}()|[\]\\]/g

/**
 * Prepares a query. Gives { empty: true } for nothing to look for, { error } for an expression
 * that cannot be read (with the engine's reason), else { source, flags }.
 */
export function compile(query, { regex = false, matchCase = false } = {}) {
  if (!query) return { empty: true }
  const source = regex ? query : query.replace(SPECIAL, '\\$&')
  const flags = `gm${matchCase ? '' : 'i'}`
  let reason = ''
  // full Unicode first; a few old-style expressions ("\-") are only accepted without it
  for (const tryFlags of [`${flags}u`, flags]) {
    try {
      new RegExp(source, tryFlags)
      return { source, flags: tryFlags }
    } catch (error) {
      reason ||= String(error.message).replace(/^Invalid regular expression: \/.*\/[a-z]*: /s, '')
    }
  }
  return { error: reason }
}

/**
 * Where [compiled] matches in [text]: { offsets: [start, end, start, end, ...], capped }.
 * Matches of no length ("x*" where there is no x) are passed over.
 */
export function matchOffsets(text, compiled, limit = MAX_MATCHES) {
  const pattern = new RegExp(compiled.source, compiled.flags)
  const offsets = []
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    if (match[0].length === 0) { pattern.lastIndex += 1; continue }
    if (offsets.length >= limit * 2) return { offsets, capped: true }
    offsets.push(match.index, match.index + match[0].length)
  }
  return { offsets, capped: false }
}
