/**
 * FIND: search in the text of the document. Every match is marked, the current one more
 * strongly; NEXT and PREVIOUS step through them. Case is ignored.
 *
 * The marks are drawn with the browser's highlight registry, so the document itself is not
 * changed. Where a browser lacks that, the current match is selected instead.
 */
import { el, debounce } from '../app/dom.js'

const MAX_MATCHES = 2000
const BLOCKS = 'p, li, td, th, dt, dd, h1, h2, h3, h4, h5, h6, pre, summary, figcaption, blockquote, div'
const canMark = typeof Highlight === 'function' && !!globalThis.CSS?.highlights

/**
 * The document's text as one lower-case string, with the pieces it came from. A line break is
 * put between pieces from different blocks, so a match never runs from one paragraph into the next.
 */
function readText(article) {
  const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT)
  const pieces = []
  let text = ''
  let lastBlock = null
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.data || node.parentElement.closest('figcaption, .katex-mathml')) continue
    const block = node.parentElement.closest(BLOCKS)
    if (block !== lastBlock && text) text += '\n'
    lastBlock = block
    const lower = node.data.toLowerCase()
    pieces.push({ node, start: text.length })
    text += lower.length === node.data.length ? lower : node.data // a rare letter changes length in lower case
  }
  return { text, pieces }
}

/** The piece that holds position [at] of the long string. */
function pieceAt(pieces, at) {
  let lo = 0
  let hi = pieces.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (pieces[mid].start <= at) lo = mid; else hi = mid - 1
  }
  return pieces[lo]
}

function findRanges(article, query) {
  const needle = query.toLowerCase()
  const { text, pieces } = readText(article)
  const ranges = []
  for (let at = text.indexOf(needle); at !== -1 && ranges.length < MAX_MATCHES; at = text.indexOf(needle, at + needle.length)) {
    const first = pieceAt(pieces, at)
    const last = pieceAt(pieces, at + needle.length - 1)
    const range = document.createRange()
    range.setStart(first.node, at - first.start)
    range.setEnd(last.node, at + needle.length - last.start)
    ranges.push(range)
  }
  return ranges
}

export function createFind({ article, scroller, onCount }) {
  let ranges = []
  let current = -1

  const field = el('input.field', { type: 'search', placeholder: 'TEXT TO FIND', enterkeyhint: 'search', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' })
  const count = el('span.count')
  const previous = el('button', { type: 'button', text: 'PREVIOUS', onclick: () => step(-1) })
  const next = el('button', { type: 'button', text: 'NEXT', onclick: () => step(1) })
  const node = el('div.find', null, field, el('div.find-row', null, count, el('div.seg', null, previous, next)))

  function clearMarks() {
    if (canMark) { CSS.highlights.delete('mdv-find'); CSS.highlights.delete('mdv-find-now') }
  }

  function draw() {
    const none = !ranges.length
    count.textContent = !field.value ? '' : none ? 'NO MATCH' : `${current + 1} / ${ranges.length}${ranges.length === MAX_MATCHES ? '+' : ''}`
    count.classList.toggle('none', none)
    previous.disabled = next.disabled = ranges.length < 2
    onCount()
    clearMarks()
    if (none) return
    const now = ranges[current]
    if (canMark) {
      const strong = new Highlight(now)
      strong.priority = 1 // drawn over the mark every match gets
      CSS.highlights.set('mdv-find', new Highlight(...ranges))
      CSS.highlights.set('mdv-find-now', strong)
    } else {
      const selection = getSelection()
      selection.removeAllRanges()
      selection.addRange(now)
    }
  }

  /** Brings the current match to the middle of the screen, opening a closed <details> around it. */
  function reveal() {
    const now = ranges[current]
    if (!now) return
    const holder = now.startContainer.parentElement
    for (let box = holder.closest('details:not([open])'); box; box = box.parentElement?.closest('details:not([open])')) box.open = true
    const at = now.getBoundingClientRect()
    const frame = scroller.getBoundingClientRect()
    if (at.top < frame.top + 24 || at.bottom > frame.bottom - 24) scroller.scrollTop += at.top - frame.top - frame.height / 2
    const sideways = holder.closest('pre, .table-wrap, .math')
    if (sideways) {
      const box = sideways.getBoundingClientRect()
      if (at.right > box.right || at.left < box.left) sideways.scrollLeft += at.left - box.left - box.width / 2
    }
  }

  /** Searches again; keeps the match nearest to what is on screen as the current one. */
  function search({ keep = false } = {}) {
    const query = field.value
    const before = keep ? current : -1
    ranges = query ? findRanges(article, query) : []
    if (before >= 0 && before < ranges.length) current = before
    else {
      const top = scroller.getBoundingClientRect().top
      current = ranges.findIndex(range => range.getBoundingClientRect().bottom >= top)
      if (current < 0) current = ranges.length ? 0 : -1
    }
    draw()
    if (!keep) reveal()
  }

  function step(by) {
    if (!ranges.length) return
    current = (current + by + ranges.length) % ranges.length
    draw()
    reveal()
  }

  field.addEventListener('input', debounce(() => search(), 140))
  field.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); step(event.shiftKey ? -1 : 1) }
  })

  return {
    node,
    info: () => !field.value ? 'FIND IN TEXT' : ranges.length ? `${ranges.length} MATCHES` : 'NO MATCH',
    opened() { field.focus(); field.select(); if (field.value) search() },
    closed() { ranges = []; current = -1; clearMarks(); field.blur() },
    /** The document changed under the marks (another document, or code was coloured): search again. */
    refresh() { if (field.value && node.isConnected) search({ keep: true }) },
  }
}
