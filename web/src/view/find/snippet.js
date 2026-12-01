/**
 * A match with a little of what stands around it, for the list of results: the text before,
 * the match, the text after, all from the match's own line and cut to a readable length.
 */
const BEFORE = 28
const AFTER = 48
const MOST = 72

const oneLine = text => text.replace(/\s+/g, ' ')

export function snippet(text, start, end) {
  const lineStart = text.lastIndexOf('\n', start - 1) + 1
  const nextBreak = text.indexOf('\n', start)
  const lineEnd = nextBreak === -1 ? text.length : nextBreak
  const matchEnd = Math.min(end, Math.max(lineEnd, start + 1)) // a match that runs over several lines shows its first

  const from = Math.max(lineStart, start - BEFORE)
  const to = Math.min(lineEnd, matchEnd + AFTER)
  let match = oneLine(text.slice(start, matchEnd))
  if (match.length > MOST) match = `${match.slice(0, MOST / 2)}…${match.slice(-MOST / 2 + 1)}`

  return {
    before: (from > lineStart ? '…' : '') + oneLine(text.slice(from, start)).trimStart(),
    match,
    after: oneLine(text.slice(matchEnd, to)).trimEnd() + (to < lineEnd || matchEnd < end ? '…' : ''),
  }
}
