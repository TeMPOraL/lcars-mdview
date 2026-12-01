/**
 * The viewer, wired together. Each part has one job and lives in its own file:
 *
 *   host/     where documents come from (the Android app, or the browser)
 *   doc/      text of a file -> a page: parse, make safe, dress, then colour code / set formulas / draw diagrams
 *   view/     the screen: reader (the text and the place in it), rail, frame, the four panels, enlarge
 *   app/      what is remembered, which arrangement the screen gets, loading of the big libraries
 *
 * This file holds the few things that span them: which document is open, opening another one,
 * going back, and noticing that the open file has changed.
 */
import { loadChunk } from './app/chunks.js'
import { debounce, el } from './app/dom.js'
import { isNarrow, watchPosture } from './app/posture.js'
import { shortcutFor, shortcutsDocument } from './app/shortcuts.js'
import { DEFAULTS, createStore } from './app/store.js'
import { assemble } from './doc/assemble.js'
import { createEnhancer } from './doc/enhance.js'
import { isMarkdown, isViewable } from './doc/filetypes.js'
import { createParser } from './doc/markdown.js'
import { createHost } from './host/index.js'
import { copyRef } from './host/paths.js'
import { createContents } from './view/contents.js'
import { createEnlarge } from './view/enlarge.js'
import { createFiles } from './view/files.js'
import { createFind } from './view/find.js'
import { createFrame } from './view/frame.js'
import { findTarget, watchPresses } from './view/links.js'
import { createPanels } from './view/panels.js'
import { createRail } from './view/rail.js'
import { createReader } from './view/reader.js'
import { createSetup } from './view/setup.js'

/* global MDV_VERSION */
const TRAIL_LENGTH = 30
const WATCH_EVERY_MS = 1500

const root = document.documentElement
const article = document.getElementById('doc')
const scroller = document.getElementById('scroll')

const store = createStore()
const host = createHost()
const parser = createParser()

/** The open document: { ref, outline, modified }, or null. */
let current = null
/** Documents left behind, newest last: [{ ref, place }]. BACK returns to them. */
const trail = []

// ---- the parts -----------------------------------------------------------------------------

const frame = createFrame({ onControl: name => panels.toggle(name) })

const reader = createReader({
  scroller,
  article,
  onLayout: () => rail.layout(),
  onMove(move) {
    if (!current) return
    rail.move(move)
    frame.setProgress(move)
    frame.setSection(current.outline[move.heading]?.text ?? '')
    contents.setCurrent(move.heading)
    rememberPlaceSoon()
  },
})

const rail = createRail({
  rail: document.getElementById('rail'),
  mark: document.getElementById('mark'),
  reader,
  onPick: heading => heading < 0 ? reader.goTo(null) : reader.jumpTo(current.outline[heading].el),
})

const enlarge = createEnlarge()
const enhancer = createEnhancer({ onDone: () => find.documentChanged() })

// The keyboard belongs to the text, unless a panel has just put it into a field. A control that
// was pressed must not keep it: Space and Enter would then press that control again.
const panels = createPanels({ frame, store, onChange: () => { if (!document.activeElement?.matches('input')) reader.focus() } })

const contents = createContents({
  onPick(index) {
    reader.jumpTo(current.outline[index].el)
    if (isNarrow()) panels.close()
  },
})

const files = createFiles({
  host,
  store,
  onOpenRef: ref => openRef(ref),
  onOpenLoaded: loaded => show(loaded),
  onOpenBuiltIn: name => openRef(builtIn(name)),
  onProblem: caution,
})

const find = createFind({
  article,
  scroller,
  onChange() {
    panels.refreshInfo()
    frame.setFindCount(find.matchCount())
  },
})

const setup = createSetup({ store, host, version: MDV_VERSION, onOpenBuiltIn: name => openRef(builtIn(name)) })

panels.add('contents', contents)
panels.add('files', files)
panels.add('find', find)
panels.add('setup', setup)

watchPresses({ article, reader, host, enlarge, onOpenFile: openLinked })

// ---- settings ------------------------------------------------------------------------------

function applySettings(settings) {
  root.dataset.frame = settings.frame
  root.dataset.code = settings.code
  root.style.setProperty('--text', `${settings.text}px`)
}

store.onSettings((settings, changed) => {
  // text size and code wrapping move everything: keep the reader where they were
  if ('text' in changed || 'code' in changed) reader.keepPlace(() => applySettings(settings))
  else applySettings(settings)
})

// ---- the caution band ----------------------------------------------------------------------

const band = document.getElementById('alert')
document.getElementById('alert-ok').addEventListener('click', () => { band.hidden = true })

/** Says that something the reader asked for did not happen, until they acknowledge it. */
function caution(what, detail) {
  document.getElementById('alert-text').textContent = detail ? `${what} · ${detail}` : what
  band.hidden = false
}

// ---- documents -----------------------------------------------------------------------------

const builtIn = name => ({ kind: 'builtin', id: name, name, where: 'BUILT IN' })

async function load(ref) {
  if (ref.kind !== 'builtin') return host.read(ref)
  if (ref.id === 'keyboard.md') return { ref, text: shortcutsDocument() } // written from the table of shortcuts itself
  const docs = await loadChunk('docs')
  if (!(ref.id in docs)) throw new Error('There is no such built-in document.')
  return { ref, text: docs[ref.id] }
}

function rememberPlace() {
  if (current) store.setPosition(current.ref.id, reader.place())
}
const rememberPlaceSoon = debounce(rememberPlace, 500)

/**
 * Puts a loaded document on screen. [place] is where to start reading (default: where this
 * document was left last time); [leaveTrail] false is for returning and reloading.
 */
function show(loaded, { place = null, leaveTrail = true } = {}) {
  if (current) {
    rememberPlace()
    if (leaveTrail && current.ref.id !== loaded.ref.id) {
      trail.push({ ref: current.ref, place: reader.place() })
      if (trail.length > TRAIL_LENGTH) trail.shift()
    }
  }
  host.releaseResources?.()
  enhancer.stop()

  const { ref } = loaded
  const { fragment, outline } = assemble(parser, ref.name, loaded.text)
  current = { ref, outline, modified: loaded.modified ?? null }

  reader.show(fragment, outline)
  frame.setDocument(ref.name)
  frame.setTag(ref.kind === 'copy' && !host.isLive(ref) ? 'STORED COPY' : null)
  contents.setOutline(outline)
  rail.setDocument(outline)
  reader.goTo(place ?? store.position(ref.id))

  showPictures(ref)
  enhancer.start(article)

  if (ref.kind !== 'builtin') store.touch(ref)
  band.hidden = true
  files.render()
  panels.refreshInfo()
  find.documentChanged()
  if (isNarrow() && (panels.open === 'files' || panels.open === 'contents')) panels.close()
}

async function openRef(ref, options) {
  try {
    show(await load(ref), options)
    return true
  } catch (error) {
    caution(`CANNOT OPEN ${ref.name}`, String(error?.message ?? error))
    return false
  }
}

/** Pictures given as a path beside the document: ask the host where each one is. */
async function showPictures(ref) {
  for (const img of article.querySelectorAll('img[data-rel]')) {
    const url = await host.resourceUrl(ref, img.dataset.rel).catch(() => null)
    if (current?.ref !== ref) return
    if (url) img.src = url
    else img.replaceWith(el('span.tag', { text: `PICTURE NOT AVAILABLE · ${img.dataset.rel}` }))
  }
}

// a picture that fails to load says so instead of leaving a hole
article.addEventListener('error', event => {
  const img = event.target
  if (img.tagName === 'IMG') img.replaceWith(el('span.tag', { text: `PICTURE NOT FOUND · ${img.dataset.rel ?? img.alt ?? ''}` }))
}, true)

/** A link in the open document to another file. */
async function openLinked(path, fragment) {
  const name = path.split(/[?#]/)[0].split('/').pop()
  if (!isMarkdown(name) && !isViewable(name)) return caution('LINK NOT FOLLOWED', `${path} is not a text file.`)
  // a built-in document can only link to the other built-in documents
  const ref = current.ref.kind === 'builtin' ? builtIn(name) : await host.sibling(current.ref, path).catch(() => null)
  if (!ref) return caution('LINK NOT FOLLOWED', `${path} cannot be reached from this document.`)
  if (!await openRef(ref) || !fragment) return
  const target = findTarget(article, fragment)
  if (target) reader.jumpTo(target)
}

/** The open file has changed on disk: read it again and stay at the same place. */
async function reloadIfChanged() {
  if (!current || document.hidden || current.modified == null) return
  const { ref } = current
  const modified = await host.modified(ref).catch(() => null)
  if (modified == null || modified === current.modified || current.ref !== ref) return
  current.modified = modified // so that a failed read is not retried every time
  try { show(await load(ref), { place: reader.place(), leaveTrail: false }) } catch { /* keep what is shown */ }
}

/** To the document that was open before this one, at the place it was left. False when there is none. */
function previousDocument() {
  const last = trail.pop()
  if (!last) return false
  openRef(last.ref, { place: last.place, leaveTrail: false })
  return true
}

/** One step back: out of an enlarged picture, out of a panel on the narrow screen, to the previous document. False when there is nothing to go back to. */
function back() {
  if (enlarge.isOpen) { enlarge.close(); return true }
  if (isNarrow() && panels.open !== 'none') { panels.close(); return true }
  return previousDocument()
}

// ---- the keyboard --------------------------------------------------------------------------

/** What each shortcut does. The keys, and when each counts, are in app/shortcuts.js. */
const actions = {
  pageDown: () => reader.page(1),
  pageUp: () => reader.page(-1),
  lineDown: () => reader.line(1),
  lineUp: () => reader.line(-1),
  toStart: () => reader.toStart(),
  toEnd: () => reader.toEnd(),
  nextHeading: () => reader.stepHeading(1),
  previousHeading: () => reader.stepHeading(-1),
  previousDocument,
  stepBack: back,

  contents: () => panels.toggle('contents'),
  files: () => panels.toggle('files'),
  find: () => panels.toggle('find'),
  setup: () => panels.toggle('setup'),
  help: () => { openRef(builtIn('keyboard.md')) },

  findField: () => { panels.show('find'); find.focusField() },
  leaveField: () => reader.focus(),
  nextMatch: () => find.step(1),
  previousMatch: () => find.step(-1),
  toggleRegex: () => find.toggleRegex(),
  toggleCase: () => find.toggleCase(),
  pinSearch: () => find.pin(),
  clearSearch: () => find.clearActive(),
  searchA: () => find.activate('A'),
  searchB: () => find.activate('B'),
  searchC: () => find.activate('C'),
  searchD: () => find.activate('D'),

  openFile: () => files.pickFile(),
  showClipboard: () => files.fromClipboard(),
  readAgain: () => { if (current) openRef(current.ref, { place: reader.place(), leaveTrail: false }) },

  largerText: () => store.stepText(1),
  smallerText: () => store.stepText(-1),
  usualText: () => store.set({ text: DEFAULTS.text }),
  switchFrame: () => store.set({ frame: store.settings.frame === 'night' ? 'day' : 'night' }),
  switchCodeLines: () => store.set({ code: store.settings.code === 'scroll' ? 'wrap' : 'scroll' }),

  pictureCloser: () => enlarge.zoom(1.5),
  pictureFurther: () => enlarge.zoom(1 / 1.5),
  pictureWhole: () => enlarge.whole(),
  pictureLeft: () => enlarge.move(1, 0),
  pictureRight: () => enlarge.move(-1, 0),
  pictureUp: () => enlarge.move(0, 1),
  pictureDown: () => enlarge.move(0, -1),
}

function onKey(event) {
  const typing = !!event.target.closest?.('input, textarea, [contenteditable]')
  const action = shortcutFor(event, { typing, picture: enlarge.isOpen })
  if (!action) return
  // an action that answers false did nothing (nothing to step back from): the key is then left to the system
  if (actions[action]() === false) return
  event.preventDefault()
  handledKey = event.key
}

/** The key of the shortcut that was just carried out: letting it go must not do anything more. */
let handledKey = null

// A button that happens to hold the focus is pressed when Space is let go, not when it goes down.
function onKeyUp(event) {
  if (event.key === handledKey) event.preventDefault()
  handledKey = null
}

// ---- start ---------------------------------------------------------------------------------

async function start() {
  applySettings(store.settings)
  watchPosture(() => panels.fitPosture())
  host.onIncoming(loaded => show(loaded))
  host.onProblem(caution)

  document.addEventListener('visibilitychange', () => document.hidden ? rememberPlace() : reloadIfChanged())
  if (host.watches) setInterval(reloadIfChanged, WATCH_EVERY_MS)

  window.addEventListener('keydown', onKey)
  window.addEventListener('keyup', onKeyUp)

  // what to show first: a document handed over at launch, one asked for in the address
  // (?doc=features.md), else the one that was being read last
  const waiting = await host.takeIncoming()
  const asked = new URLSearchParams(location.search).get('doc')
  const last = store.recent[0]?.ref
  const opened = waiting ? (show(waiting), true)
    : asked ? await openRef(builtIn(asked))
    : last ? await openRef(last)
    : false
  if (!opened) {
    frame.setDocument(null)
    panels.show('files')
  }
  reader.focus()
}

// for the Android app (BACK) and for tests
globalThis.mdvBack = back
globalThis.mdv = { store, show, openText: (name, text) => show({ ref: copyRef(name), text }) }

start()
