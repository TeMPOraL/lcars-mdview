/**
 * The rail: the frame's upright part, cut into one block per section of the document, each as
 * tall as its section is long. The block being read is lit, and a mark beside the rail shows
 * exactly which part of the document is on screen. Where the rail is wide enough the blocks
 * carry the section's number and name and take a press (jump to that section).
 */
import { el } from '../app/dom.js'
import { HEADING_REACHED } from './reader.js'
import { sectionHeadings, sectionExtents, railBlocks, railY, sectionAt } from './sections.js'

/** Lowest block, and the lowest mark, px. */
const MIN_BLOCK = 5
const MIN_MARK = 8

const cssNumber = name => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0

export function createRail({ rail, mark, reader, onPick }) {
  let outline = []
  let starts = []      // indices into outline of the headings that begin a section
  let buttons = []     // one per section; buttons[0] is the part before the first heading
  let extents = []
  let blocks = []
  let live = []        // which buttons are in use (the lead block is dropped when there is no lead)
  let lit = -1

  function setDocument(nextOutline) {
    outline = nextOutline
    starts = sectionHeadings(outline)
    buttons = [-1, ...starts].map((heading, i) => {
      const label = heading < 0 ? [] : [el('span.n', { text: String(i).padStart(2, '0') }), el('span.t', { text: outline[heading].text })]
      // not a stop for the keyboard's focus: the first one of those on the page must be the text itself
      return el('button.blk', { type: 'button', tabindex: '-1', onclick: () => onPick(heading) }, label)
    })
    rail.replaceChildren(...buttons)
    lit = -1
    layout()
  }

  /** Places the blocks; called whenever the document's or the rail's height changes. */
  function layout() {
    if (!buttons.length) return
    const tops = reader.headingTops()
    const result = sectionExtents(starts.map(i => tops[i]), reader.height())
    extents = result.extents
    live = result.lead || !starts.length ? buttons : buttons.slice(1)
    buttons[0].hidden = live[0] !== buttons[0]

    blocks = railBlocks(extents.map(e => e.end - e.start), rail.clientHeight, cssNumber('--gap'), MIN_BLOCK)
    const text = cssNumber('--chrome-text')
    live.forEach((button, i) => {
      const { top, height } = blocks[i]
      button.style.top = `${top}px`
      button.style.height = `${height}px`
      // what fits: number and name (two lines), the name alone, or nothing
      button.dataset.fit = height >= text * 3.4 ? 'full' : height >= text * 1.5 ? 'name' : 'bare'
    })
  }

  /** Lights the block being read and moves the mark; called on every scroll. */
  function move({ y, view }) {
    if (!blocks.length) return
    const now = sectionAt(extents, y + HEADING_REACHED) // the same moment the header names the section
    if (now !== lit) {
      live[lit]?.classList.remove('on')
      live[now]?.classList.add('on')
      lit = now
    }
    const top = railY(blocks, extents, y)
    const bottom = Math.max(top + MIN_MARK, railY(blocks, extents, y + view))
    mark.style.top = `${rail.offsetTop + Math.min(top, rail.clientHeight - MIN_MARK)}px`
    mark.style.height = `${Math.min(bottom, rail.clientHeight) - Math.min(top, rail.clientHeight - MIN_MARK)}px`
  }

  return { setDocument, layout, move }
}
