/**
 * What the viewer remembers between runs: settings, recently opened documents and where each
 * was being read. One JSON value in localStorage; if that is not available (some browsers on
 * file://), it lives in memory for the session.
 */
const KEY = 'mdview.v1'
const MAX_RECENT = 30
const MAX_POSITIONS = 200

export const DEFAULTS = Object.freeze({
  /** Document text size, px. */
  text: 17,
  /** Frame brightness: 'night' (dark blocks, as the tricorder's default) or 'day' (as on the show). */
  frame: 'night',
  /** Long code lines: 'scroll' sideways or 'wrap'. */
  code: 'scroll',
  /** Order of files in a folder listing: 'name' or 'newest'. */
  sort: 'name',
  /** Which panel was left open on a wide screen. */
  panel: 'none',
  /** Folder the FILES panel was last looking at. */
  dir: null,
})

export const TEXT_SIZES = [13, 14, 15, 16, 17, 18, 20, 22, 24, 27, 30]

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} }
}

export function createStore() {
  const state = { settings: {}, recent: [], positions: {}, ...load() }
  const listeners = new Set()

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* memory only */ }
  }

  return {
    get settings() { return { ...DEFAULTS, ...state.settings } },

    set(patch) {
      state.settings = { ...state.settings, ...patch }
      save()
      for (const fn of listeners) fn(this.settings, patch)
    },

    /** The next larger ([by] 1) or smaller (-1) text size. */
    stepText(by) {
      const at = TEXT_SIZES.indexOf(this.settings.text)
      const from = at < 0 ? TEXT_SIZES.indexOf(DEFAULTS.text) : at
      this.set({ text: TEXT_SIZES[Math.min(TEXT_SIZES.length - 1, Math.max(0, from + by))] })
    },

    /** Calls [fn] with the settings whenever one changes. */
    onSettings(fn) { listeners.add(fn) },

    /** Newest first. Each entry: { ref, opened }. */
    get recent() { return state.recent },

    touch(ref) {
      state.recent = [{ ref, opened: Date.now() }, ...state.recent.filter(r => r.ref.id !== ref.id)].slice(0, MAX_RECENT)
      save()
    },

    forget(id) {
      state.recent = state.recent.filter(r => r.ref.id !== id)
      delete state.positions[id]
      save()
    },

    /** Where the document with this id was being read: see Reader.anchor(). */
    position(id) { return state.positions[id]?.at ?? null },

    setPosition(id, at) {
      state.positions[id] = { at, t: Date.now() }
      const ids = Object.keys(state.positions)
      if (ids.length > MAX_POSITIONS) {
        ids.sort((a, b) => state.positions[a].t - state.positions[b].t)
        for (const old of ids.slice(0, ids.length - MAX_POSITIONS)) delete state.positions[old]
      }
      save()
    },
  }
}
