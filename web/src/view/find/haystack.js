/**
 * The document as one long string to search in, and the way back from a position in that
 * string to the place on the page.
 *
 * The string is the text of the page in reading order. Between two blocks (paragraphs, list
 * items, table rows, ...) stands a line break, so that a match does not run from one into the
 * next and ^ and $ find the beginning and end of each. Code keeps its own line breaks. A table
 * row is one line, its cells set apart by a tab: what is found in a cell is then listed with
 * the rest of its row around it.
 */
const BLOCKS = 'p, li, tr, dt, dd, h1, h2, h3, h4, h5, h6, pre, summary, blockquote, div'
const CELLS = 'td, th'
const HEADING = /^H[1-6]$/
/** Text that is in the page but is not read: code block heads, the hidden copy of a formula, the insides of a drawing. */
const NOT_TEXT = 'figcaption, .katex-mathml, style, script, title, desc'
/** Between the parts of a table there is only the white space of its source. */
const TABLE_PART = /^(TABLE|THEAD|TBODY|TFOOT|TR)$/

/**
 * @returns {{ text: string, pieces: { node: Text, start: number }[], heads: { at: number, text: string }[] }}
 *   `pieces` says which part of the string came from which text node; `heads` where each heading begins.
 */
export function readText(article) {
  const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT)
  const pieces = []
  const heads = []
  let text = ''
  let lastBlock = null
  let lastCell = null
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.data || TABLE_PART.test(node.parentElement.tagName) || node.parentElement.closest(NOT_TEXT)) continue
    const block = node.parentElement.closest(BLOCKS)
    const cell = node.parentElement.closest(CELLS)
    if (block !== lastBlock) {
      if (text) text += '\n'
      if (block && HEADING.test(block.tagName)) heads.push({ at: text.length, text: block.textContent.trim() })
      lastBlock = block
    } else if (cell !== lastCell) {
      text += '\t'
    }
    lastCell = cell
    pieces.push({ node, start: text.length })
    text += node.data
  }
  return { text, pieces, heads }
}

/** The last entry of [list] that begins at or before [at] (the list is in rising order of [key]). */
function lastAtOrBefore(list, key, at) {
  let lo = -1
  let hi = list.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (list[mid][key] <= at) lo = mid; else hi = mid - 1
  }
  return list[lo]
}

/** The stretch of the page that positions [start]..[end] of the string stand for. */
export function rangeOf(pieces, start, end) {
  const first = lastAtOrBefore(pieces, 'start', start)
  const last = lastAtOrBefore(pieces, 'start', end - 1)
  const range = document.createRange()
  range.setStart(first.node, Math.min(first.node.length, start - first.start))
  range.setEnd(last.node, Math.min(last.node.length, end - last.start))
  return range
}

/** The heading that position [at] stands under, or '' above the first one. */
export function headingAt(heads, at) {
  return lastAtOrBefore(heads, 'at', at)?.text ?? ''
}
