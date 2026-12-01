/**
 * The reading area: puts a document on screen, knows where in it the reader is, and keeps that
 * place when the text is laid out again (the phone is unfolded or turned, a panel opens, the
 * text size changes).
 *
 * A place is remembered as { block, part }: which top-level block of the document is at the top
 * of the screen, and how far into it (0..1). That survives any change of width, which a pixel
 * offset does not.
 *
 * Document positions (y) are px from the top of the article; the scroller has no padding above
 * the article, so y is also the scroller's scrollTop.
 */
import { clamp, perFrame } from '../app/dom.js'

/** How much of the screen stays in sight after a page down, and how far one "line" step goes, px. */
const PAGE_OVERLAP = 56
const LINE_STEP = 84

/** A heading counts as reached when it is this close to the top edge, px. */
export const HEADING_REACHED = 10

export function createReader({ scroller, article, onMove, onLayout }) {
  let headings = []
  let tops = []
  let stale = true
  let place = null
  let width = scroller.clientWidth

  function measureHeadings() {
    if (!stale) return
    const origin = article.getBoundingClientRect().top
    let last = 0
    tops = headings.map(heading => {
      if (heading.el.offsetParent === null) return last // not laid out: inside a closed <details>
      last = heading.el.getBoundingClientRect().top - origin
      return last
    })
    stale = false
  }

  /** Index of the last heading at or above the top of the screen, or -1. */
  function headingInView() {
    measureHeadings()
    const y = scroller.scrollTop + HEADING_REACHED
    let lo = -1
    let hi = tops.length - 1
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (tops[mid] <= y) lo = mid; else hi = mid - 1
    }
    return lo
  }

  function currentPlace() {
    const blocks = article.children
    if (!blocks.length) return null
    const y = scroller.scrollTop
    let lo = 0
    let hi = blocks.length - 1
    while (lo < hi) { // the first block whose bottom edge is below the top of the screen
      const mid = (lo + hi) >> 1
      if (blocks[mid].offsetTop + blocks[mid].offsetHeight > y) hi = mid; else lo = mid + 1
    }
    const block = blocks[lo]
    return { block: lo, part: block.offsetHeight ? clamp((y - block.offsetTop) / block.offsetHeight, 0, 1) : 0 }
  }

  function goTo(at) {
    const block = at && article.children[Math.min(at.block, article.children.length - 1)]
    scroller.scrollTop = block ? block.offsetTop + at.part * block.offsetHeight : 0
  }

  function report() {
    onMove({
      y: scroller.scrollTop,
      view: scroller.clientHeight,
      height: scroller.scrollHeight,
      heading: headingInView(),
    })
  }

  scroller.addEventListener('scroll', perFrame(() => { place = currentPlace(); report() }), { passive: true })

  const resized = new ResizeObserver(() => {
    if (scroller.clientWidth !== width) { // the text was wrapped again: put the same block back at the top
      width = scroller.clientWidth
      goTo(place)
    }
    stale = true
    onLayout()
    report()
  })
  resized.observe(scroller)
  resized.observe(article)

  return {
    /** Replaces what is shown. [outline] is assemble()'s list of headings. */
    show(fragment, outline) {
      article.replaceChildren(fragment)
      headings = outline
      stale = true
      place = null
      scroller.scrollTop = 0
    },

    place: () => place ?? currentPlace(),

    goTo(at) { goTo(at); place = currentPlace() },

    /** Runs [change] (something that re-lays the text out) and puts the reader back where they were. */
    keepPlace(change) {
      const at = currentPlace()
      change()
      goTo(at)
    },

    /** Scrolls so that [target] is at the top; opens any closed <details> it sits in. */
    jumpTo(target) {
      for (let box = target.closest('details:not([open])'); box; box = box.parentElement?.closest('details:not([open])')) box.open = true
      scroller.scrollTop += target.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 4
    },

    /** Tops of all headings, px from the top of the article. */
    headingTops() { measureHeadings(); return tops },

    // ---- moving by the keyboard ----

    /** A screenful down ([by] 1) or up (-1), keeping a little of what was read in sight. */
    page(by) { scroller.scrollTop += by * Math.max(80, scroller.clientHeight - PAGE_OVERLAP) },

    /** A few lines down or up. */
    line(by) { scroller.scrollTop += by * LINE_STEP },

    toStart() { scroller.scrollTop = 0 },
    toEnd() { scroller.scrollTop = scroller.scrollHeight },

    /** To the next heading below the top of the screen ([by] 1) or the nearest one above it (-1). */
    stepHeading(by) {
      measureHeadings()
      const y = scroller.scrollTop
      const target = by > 0
        ? tops.find(top => top > y + HEADING_REACHED)
        : tops.findLast(top => top < y - 1)
      if (target != null) scroller.scrollTop = target - 4
      else if (by < 0) scroller.scrollTop = 0
    },

    height: () => scroller.scrollHeight,
    focus: () => scroller.focus({ preventScroll: true }),
  }
}
