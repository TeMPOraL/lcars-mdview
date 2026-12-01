/**
 * FIND: the panel. From the top, and always in sight:
 *
 *   the field             what to look for
 *   two choices           how to read it: TEXT or REGEX, ANY CASE or SAME CASE
 *   the searches, A to D  one line each: letter, query, number of matches. A press on a line
 *                         makes that search the active one (lit, and counting "3 / 59")
 *   the active search's   PREVIOUS and NEXT, PIN (keep it and start another), CLEAR
 *   controls
 *
 * and under them, scrolling, the active search's matches: each with the words around it, under
 * the heading it stands under. A press on a match goes there.
 *
 * Nothing is lost by closing the panel or opening another: searches and their marks in the
 * text stay until CLEAR. What the searches are and how they are run is in find/searches.js.
 */
import { debounce, el, fill } from '../app/dom.js'
import { choice } from './controls.js'
import { drawMarks } from './find/marks.js'
import { createSearches } from './find/searches.js'
import { snippet } from './find/snippet.js'

/** A longer list than this is not written out; NEXT still steps through every match. */
const MAX_ROWS = 300
const TYPING_PAUSE_MS = 160

function countWords(search, isActive) {
  if (search.busy) return 'SEARCHING'
  if (search.problem) return search.problem.kind === 'stopped' ? 'STOPPED' : 'NOT VALID'
  if (!search.matches.length) return 'NO MATCH'
  const total = `${search.matches.length}${search.capped ? '+' : ''}`
  return isActive ? `${search.current + 1} / ${total}` : total
}

export function createFind({ article, scroller, onChange }) {
  const searches = createSearches({ article, scroller, onChange: changed })

  const field = el('input.field', { type: 'search', enterkeyhint: 'search', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' })
  const options = el('div.find-options')
  const lines = el('div.searches')
  const controls = el('div.search-acts')
  const trouble = el('p.quiet')
  const hits = el('div.hits')
  const node = el('div.find', null, field, options, lines, controls, trouble, hits)

  let showing = false
  /** What changes when only the match gone to changes: the active line's count, and which row is lit. */
  let open = { count: null, rows: [], lit: -1 }

  function changed(what) {
    drawMarks(searches.list, searches.active)
    if (what === 'results') render(); else renderCurrent()
    onChange()
  }

  // ---- what the reader does ----

  field.addEventListener('input', debounce(() => searches.type({ query: field.value }), TYPING_PAUSE_MS))

  function pin() {
    if (searches.pin()) field.value = ''
  }

  function clear(letter) {
    if (!searches.list.find(search => search.letter === letter)?.pinned) field.value = ''
    searches.clear(letter)
  }

  function focusField() {
    if (field.disabled) return
    field.focus()
    field.select()
  }

  // ---- drawing ----

  /** One search as a line: its letter (the cap that takes the press), its query, its count. */
  function line(search) {
    const isActive = search === searches.active
    const count = el('span.count', { text: countWords(search, isActive) })
    count.classList.toggle('none', !search.matches.length)
    if (isActive) open.count = count
    return el(`button.search-head${isActive ? '.on' : ''}`, { type: 'button', onclick: () => searches.activate(search.letter) },
      el(`span.chip.set-${search.letter.toLowerCase()}`, { text: search.letter }),
      el('span.what', null,
        el('span.query', { text: search.query }),
        search.regex && el('span.kind', { text: 'REGEX' }),
        search.matchCase && el('span.kind', { text: 'SAME CASE' }),
        search.pinned && el('span.kind', { text: 'PINNED' })),
      count)
  }

  function controlsFor(search) {
    const few = search.matches.length < 2
    return [
      el('div.seg', null,
        el('button', { type: 'button', text: 'PREVIOUS', disabled: few, onclick: () => searches.step(-1) }),
        el('button', { type: 'button', text: 'NEXT', disabled: few, onclick: () => searches.step(1) })),
      el('div.right', null,
        !search.pinned && el('button.pill', { type: 'button', text: 'PIN', disabled: !!search.problem || search.busy, onclick: pin }),
        el('button.pill', { type: 'button', text: 'CLEAR', onclick: () => clear(search.letter) })),
    ]
  }

  /** The active search's matches, each under the heading it stands under. */
  function rowsFor(search) {
    const text = searches.text
    const mark = `mark.set-${search.letter.toLowerCase()}`
    const out = []
    let heading = null
    open.rows = search.matches.slice(0, MAX_ROWS).map((match, i) => {
      const under = searches.headingOf(match)
      if (under !== heading) {
        heading = under
        if (under) out.push(el('p.hit-head', { text: under }))
      }
      const { before, match: words, after } = snippet(text, match.start, match.end)
      const row = el('button.hit', { type: 'button', onclick: () => searches.goTo(search.letter, i) }, before, el(mark, { text: words }), after)
      out.push(row)
      return row
    })
    if (search.matches.length > MAX_ROWS) out.push(el('p.quiet', { text: `+ ${search.matches.length - MAX_ROWS} MORE, NOT LISTED` }))
    return out
  }

  function render() {
    const typed = searches.typed
    const active = searches.active
    const inUse = active.pinned || !!active.query
    open = { count: null, rows: [], lit: -1 }

    field.disabled = !typed
    field.placeholder = !typed ? 'CLEAR A SEARCH TO START ANOTHER' : typed.regex ? 'EXPRESSION TO FIND' : 'TEXT TO FIND'
    fill(options,
      choice(['text', 'regex'], typed?.regex ? 'regex' : 'text', mode => searches.type({ query: field.value, regex: mode === 'regex' })),
      choice(['any case', 'same case'], typed?.matchCase ? 'same case' : 'any case', mode => searches.type({ query: field.value, matchCase: mode === 'same case' })))

    // the search being typed gets a line of its own only once there is something in it
    fill(lines, searches.list.filter(search => search.pinned || search.query).map(line))
    fill(controls, inUse ? controlsFor(active) : [])
    controls.hidden = !inUse
    const { problem } = active
    trouble.textContent = problem ? `${problem.kind === 'stopped' ? 'STOPPED' : 'NOT A VALID EXPRESSION'} · ${problem.reason}` : ''
    trouble.hidden = !problem
    fill(hits, inUse ? rowsFor(active) : [])
    hits.scrollTop = 0
    renderCurrent()
  }

  /** Only the match gone to changed: move the light, rewrite the count. */
  function renderCurrent() {
    const search = searches.active
    if (open.count) open.count.textContent = countWords(search, true)
    open.rows[open.lit]?.classList.remove('on')
    open.lit = search.current
    const row = open.rows[open.lit]
    row?.classList.add('on')
    if (showing) row?.scrollIntoView({ block: 'nearest' })
  }

  render()

  return {
    node,

    info() {
      const used = searches.list.filter(search => search.query)
      const matches = used.reduce((sum, search) => sum + search.matches.length, 0)
      if (!used.length) return 'FIND IN TEXT'
      return used.length === 1 ? `${matches} MATCHES` : `${used.length} SEARCHES · ${matches} MATCHES`
    },

    /** Coming back to results leaves the keyboard down, so the list can be seen; an empty panel asks for a query. */
    opened() {
      showing = true
      if (!searches.list.some(search => search.query)) focusField()
      renderCurrent()
    },
    closed() { showing = false; field.blur() },

    /** Another document, or the same one rebuilt (code was coloured): every search looks again. */
    documentChanged: () => searches.documentChanged(),

    /** How many matches the active search has, for the control in the footer; 0 for none. */
    matchCount: () => searches.active.matches.length,

    // for the keyboard (app/shortcuts.js)
    focusField,
    step: by => searches.step(by),
    pin,
    clearActive: () => clear(searches.active.letter),
    /** Makes the search with this letter the active one. */
    activate: letter => searches.activate(letter),
    toggleRegex: () => searches.typed && searches.type({ query: field.value, regex: !searches.typed.regex }),
    toggleCase: () => searches.typed && searches.type({ query: field.value, matchCase: !searches.typed.matchCase }),
  }
}
