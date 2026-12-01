/**
 * The searches that exist at one time, and what each has found. No screen here: find.js shows
 * this, marks.js draws the marks in the text.
 *
 * There are up to four, lettered A to D. One of them is the one being typed (not pinned); the
 * others were pinned: they keep their query and stay until cleared. Pinning the typed search
 * starts a new one under the next free letter. One search is the active one: PREVIOUS and NEXT
 * step through its matches, and its list is the one shown.
 *
 * A search: { letter, query, regex, matchCase, pinned, matches, current, capped, problem, busy }
 *   matches   [{ start, end, range }] in reading order; positions in the document's text
 *   current   index of the match last gone to, -1 for none
 *   problem   null, or why there are no results: { kind: 'invalid' | 'stopped', reason }
 */
import { headingAt, rangeOf, readText } from './haystack.js'
import { compile, matchOffsets } from './matcher.js'
import { createRunner } from './runner.js'

export const LETTERS = ['A', 'B', 'C', 'D']

const blank = letter => ({
  letter, query: '', regex: false, matchCase: false, pinned: false,
  matches: [], current: -1, capped: false, problem: null, busy: false, run: 0,
})

/**
 * @param onChange  called with 'results' when what was found, or which search is active, changed;
 *                  with 'current' when only the match gone to changed
 */
export function createSearches({ article, scroller, onChange }) {
  const runner = createRunner()
  let haystack = null
  let list = [blank('A')]
  let active = 'A'

  const typed = () => list.find(search => !search.pinned) ?? null
  const byLetter = letter => list.find(search => search.letter === letter)
  const activeSearch = () => byLetter(active) ?? list[0]

  /** Index of the first match that is not above the top of the screen; one in a folded section has no place and is passed over. */
  function firstOnScreen(matches) {
    const top = scroller.getBoundingClientRect().top
    const index = matches.findIndex(match => {
      const box = match.range.getBoundingClientRect()
      return (box.width > 0 || box.height > 0) && box.bottom >= top
    })
    return Math.max(0, index)
  }

  /** Looks for [search]'s query in the document. [keep]: stay on the match it was on, if that still exists. */
  async function look(search, { keep = false } = {}) {
    const run = ++search.run
    const compiled = compile(search.query, search)
    let found = { offsets: [], capped: false }
    search.problem = compiled.error ? { kind: 'invalid', reason: compiled.error } : null

    if (compiled.source) {
      haystack ??= readText(article)
      if (search.regex) {
        search.busy = true
        found = await runner.run(haystack.text, compiled)
        if (run !== search.run) return // a newer query has taken over
        search.busy = false
      } else {
        found = matchOffsets(haystack.text, compiled)
      }
      if (found.stopped) search.problem = { kind: 'stopped', reason: 'It took too long on this document.' }
      else if (found.error) search.problem = { kind: 'invalid', reason: found.error }
    }

    const offsets = found.offsets ?? []
    const { pieces } = haystack ?? { pieces: [] }
    search.matches = []
    for (let i = 0; i < offsets.length; i += 2) {
      search.matches.push({ start: offsets[i], end: offsets[i + 1], range: rangeOf(pieces, offsets[i], offsets[i + 1]) })
    }
    search.capped = !!found.capped
    const was = search.current
    search.current = !search.matches.length ? -1
      : keep && was >= 0 && was < search.matches.length ? was
      : firstOnScreen(search.matches)
    onChange('results')
  }

  /** Brings a match to the middle of the screen, opening a folded section around it. */
  function reveal(range) {
    const holder = range.startContainer.parentElement
    for (let box = holder.closest('details:not([open])'); box; box = box.parentElement?.closest('details:not([open])')) box.open = true
    const at = range.getBoundingClientRect()
    const frame = scroller.getBoundingClientRect()
    if (at.top < frame.top + 24 || at.bottom > frame.bottom - 24) scroller.scrollTop += at.top - frame.top - frame.height / 2
    const sideways = holder.closest('pre, .table-wrap, .math')
    if (sideways) {
      const box = sideways.getBoundingClientRect()
      if (at.right > box.right || at.left < box.left) sideways.scrollLeft += at.left - box.left - box.width / 2
    }
  }

  function goTo(letter, index) {
    const search = byLetter(letter)
    if (!search?.matches.length) return
    const switched = active !== letter
    active = letter
    search.current = (index + search.matches.length) % search.matches.length
    onChange(switched ? 'results' : 'current')
    reveal(search.matches[search.current].range)
  }

  return {
    get list() { return list },
    get active() { return activeSearch() },
    get typed() { return typed() },

    /** The query and options of the search being typed; looks at once, and shows the first match. */
    async type(change) {
      const search = typed()
      if (!search) return
      Object.assign(search, change)
      // typing makes this the active search; emptying the field hands that back to one that has results
      active = search.query ? search.letter : (list.find(other => other.matches.length && other !== search) ?? search).letter
      await look(search)
      if (search === typed() && search.matches.length) reveal(search.matches[search.current].range)
    },

    /** Keeps the typed search and starts a new one, if a letter is free. False when there is nothing to pin. */
    pin() {
      const search = typed()
      if (!search?.query || search.problem) return false
      search.pinned = true
      const free = LETTERS.find(letter => !byLetter(letter))
      if (free) list = [...list, blank(free)].sort((a, b) => a.letter.localeCompare(b.letter))
      onChange('results')
      return true
    },

    /** Removes a pinned search; the typed one is emptied instead. */
    clear(letter) {
      const search = byLetter(letter)
      if (!search) return
      if (search.pinned) {
        list = list.filter(other => other !== search)
        if (!typed()) list = [...list, blank(letter)].sort((a, b) => a.letter.localeCompare(b.letter))
      } else {
        Object.assign(search, blank(letter), { run: search.run + 1 })
      }
      if (active === letter) active = (list.find(other => other.matches.length) ?? typed() ?? list[0]).letter
      onChange('results')
    },

    activate(letter) {
      const search = byLetter(letter)
      if (!search || active === letter) return
      active = letter
      onChange('results')
      if (search.matches.length) reveal(search.matches[search.current].range)
    },

    goTo,
    step(by) { const search = activeSearch(); goTo(search.letter, search.current + by) },

    /** The document under the matches is another one, or was rebuilt: every search looks again. */
    documentChanged() {
      haystack = null
      for (const search of list) if (search.query) look(search, { keep: true })
    },

    /** The heading a match stands under, for the list of results. */
    headingOf: match => headingAt(haystack?.heads ?? [], match.start),
    /** The whole text, for cutting the snippets shown in the list. */
    get text() { return haystack?.text ?? '' },
  }
}
