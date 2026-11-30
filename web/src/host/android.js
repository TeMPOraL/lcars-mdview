/**
 * The host inside the Android app. Files are read by the app (android/.../Bridge.kt), which is
 * reached through `MdvNative`; every call returns JSON text. Pictures beside a document are
 * served by the app under /file/<path> (WebFiles.kt).
 *
 * A document is either a file the app can read by its path (kind 'path': it is read again when
 * it changes, and its pictures and links to neighbours work), or text that was handed over once
 * (shared, or opened without file access), of which the app keeps a copy (kind 'copy').
 */
import { copyRef, parentName, resolvePath } from './paths.js'

export function createAndroidHost(native) {
  const call = (method, ...args) => JSON.parse(native[method](...args))
  let deliver = () => {}
  let complain = () => {}

  const pathRef = path => ({ kind: 'path', id: path, name: path.split('/').pop(), where: parentName(path) })

  async function keepCopy(name, text) {
    const ref = copyRef(name)
    native.saveCopy(ref.id, text)
    return ref
  }

  /** A document the app hands over: with a path if it could find the file, else as text to keep. */
  async function loadedOf(doc) {
    if (doc.path) return { ref: pathRef(doc.path), text: doc.text, modified: doc.modified }
    return { ref: await keepCopy(doc.name, doc.text), text: doc.text }
  }

  /** Takes the document the app has waiting; one that could not be read is reported and gives null. */
  async function takeIncoming() {
    const doc = call('takeIncoming')
    if (!doc) return null
    if (doc.error) { complain(`CANNOT READ ${doc.name}`, doc.error); return null }
    return loadedOf(doc)
  }

  // called by the app when it has a document waiting (opened from another app, shared, or picked)
  globalThis.mdvHost = {
    async incoming() {
      const loaded = await takeIncoming()
      if (loaded) deliver(loaded)
    },
  }

  return {
    name: 'android',
    canPickFolder: false,

    access: () => native.access(),
    requestAccess: () => native.requestAccess(),

    /** Opens the system's file picker; the chosen document arrives through onIncoming. */
    async pickFile() { native.pickFile(); return null },
    async pickFolder() { return null },

    roots: () => call('roots'),

    async list(dir) {
      const result = call('list', dir)
      if (!result.ok) throw new Error(result.error)
      return {
        name: result.name,
        parent: result.parent,
        entries: result.entries.map(entry => entry.dir
          ? { kind: 'dir', name: entry.name, dir: entry.path }
          : { kind: 'file', name: entry.name, modified: entry.modified, ref: pathRef(entry.path) }),
      }
    },

    async read(ref) {
      const result = ref.kind === 'path' ? call('readFile', ref.id) : call('readCopy', ref.id)
      if (!result.ok) throw new Error(result.error)
      return { ref, text: result.text, modified: result.modified }
    },

    /** When the file was last changed, or null if that cannot be known. */
    async modified(ref) {
      if (ref.kind !== 'path') return null
      const stat = call('stat', ref.id)
      return stat.exists ? stat.modified : null
    },

    isLive: ref => ref.kind === 'path',
    watches: false,

    /** The file a relative link in [ref] points to, or null. */
    async sibling(ref, relative) {
      if (ref.kind !== 'path') return null
      const path = resolvePath(ref.id, relative)
      const stat = call('stat', path)
      return stat.exists && !stat.dir ? pathRef(path) : null
    },

    /** An address the page can load a picture beside [ref] from, or null. */
    async resourceUrl(ref, relative) {
      if (ref.kind !== 'path' || native.access() !== 'granted') return null
      const path = resolvePath(ref.id, relative)
      return `${location.origin}/file${path.split('/').map(encodeURIComponent).join('/')}`
    },

    keepCopy,
    async clipboardText() { return native.clipboard() || null },
    async copyText(text) { return native.copy(text) },
    openExternal: url => native.openExternal(url),

    onIncoming(fn) { deliver = fn },
    /** [fn](what, detail) is told when something handed over could not be read. */
    onProblem(fn) { complain = fn },
    /** A document that was waiting when the page started, or null. */
    takeIncoming,
  }
}
