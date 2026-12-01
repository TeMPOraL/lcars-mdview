/**
 * Draws the matches into the text. Each search has its own mark (colour, and a line under it
 * for B, C and D: styles/4-doc.css), the match last gone to is orange. The marks are made with
 * the browser's highlight registry, which leaves the document itself untouched; where a browser
 * lacks it, the current match is selected instead.
 */
import { LETTERS } from './searches.js'

const canMark = typeof Highlight === 'function' && !!globalThis.CSS?.highlights
const nameOf = letter => `mdv-find-${letter.toLowerCase()}`

export function drawMarks(list, active) {
  const now = active?.matches[active.current]?.range
  if (!canMark) {
    if (!now) return
    const selection = getSelection()
    selection.removeAllRanges()
    selection.addRange(now)
    return
  }
  for (const letter of LETTERS) CSS.highlights.delete(nameOf(letter))
  CSS.highlights.delete('mdv-find-now')
  for (const search of list) {
    if (search.matches.length) CSS.highlights.set(nameOf(search.letter), new Highlight(...search.matches.map(match => match.range)))
  }
  if (!now) return
  const strong = new Highlight(now)
  strong.priority = 1 // over the mark every match has
  CSS.highlights.set('mdv-find-now', strong)
}
