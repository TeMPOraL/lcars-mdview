/**
 * The host in an ordinary browser (the PC, or the page opened on any phone). Documents come in
 * through the file picker, by dropping a file on the page, or from the clipboard.
 *
 * A browser does not let a page read a file again later, so every opened document is also kept
 * as a copy in the browser's storage: that is what RECENT reopens. While the page stays open, a
 * file opened with the newer file pickers (Chrome, Edge) is still "live": it is read again when
 * it changes, and with OPEN FOLDER its pictures and links to neighbouring files work too.
 */
import { copyRef } from './paths.js'

const DB = 'mdview'
const STORE = 'copies'

function database() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function stored(mode, work) {
  const db = await database()
  return new Promise((resolve, reject) => {
    const request = work(db.transaction(STORE, mode).objectStore(STORE))
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export function createBrowserHost() {
  let deliver = () => {}
  /** Copy id -> { file: handle, folder: [root handle, ...names] } for documents that can still be read from disk. */
  const live = new Map()
  /** Folders opened with OPEN FOLDER: [{ name, handle }]. A dir is "<root index>/<name>/<name>". */
  const roots = []
  const urls = []

  async function keepCopy(name, text) {
    const ref = copyRef(name)
    try { await stored('readwrite', store => store.put({ text, saved: Date.now() }, ref.id)) } catch { /* no storage: this session only */ }
    return ref
  }

  async function fromFile(file, source) {
    const text = await file.text()
    const ref = await keepCopy(file.name, text)
    if (source) live.set(ref.id, source); else live.delete(ref.id)
    return { ref, text, modified: file.lastModified }
  }

  /** The folder handle a dir string names, with the names leading to it. */
  async function folderAt(dir) {
    const [index, ...names] = dir.split('/').filter(Boolean)
    let handle = roots[Number(index)].handle
    for (const name of names) handle = await handle.getDirectoryHandle(name)
    return { handle, index, names }
  }

  /** The file handle that [relative] names from the folder of a live document, or null. */
  async function neighbour(ref, relative) {
    const source = live.get(ref.id)
    if (!source?.dir) return null
    let clean = relative.split(/[?#]/)[0]
    try { clean = decodeURIComponent(clean) } catch { /* as written */ }
    const { index, names } = await folderAt(source.dir)
    const path = [...names]
    for (const part of clean.split('/')) {
      if (part === '' || part === '.') continue
      if (part === '..') { if (!path.length) return null; path.pop() } else path.push(part)
    }
    try {
      let handle = roots[Number(index)].handle
      for (const name of path.slice(0, -1)) handle = await handle.getDirectoryHandle(name)
      return { file: await handle.getFileHandle(path.at(-1)), dir: [index, ...path.slice(0, -1)].join('/') }
    } catch { return null }
  }

  // a hidden input is the picker that works everywhere, also from file://
  const input = Object.assign(document.createElement('input'), { type: 'file', hidden: true, id: 'file-input' })
  input.accept = '.md,.markdown,.mdown,.txt,text/*,.json,.yaml,.yml,.toml,.kt,.py,.js,.ts'
  document.body.append(input)
  input.addEventListener('change', async () => {
    const file = input.files[0]
    input.value = ''
    if (file) deliver(await fromFile(file))
  })

  window.addEventListener('dragover', event => event.preventDefault())
  window.addEventListener('drop', async event => {
    event.preventDefault()
    const item = event.dataTransfer.items?.[0]
    const handle = await item?.getAsFileSystemHandle?.().catch(() => null)
    if (handle?.kind === 'file') return deliver(await fromFile(await handle.getFile(), { file: handle }))
    const file = event.dataTransfer.files[0]
    if (file) deliver(await fromFile(file))
  })

  return {
    name: 'browser',
    canPickFolder: 'showDirectoryPicker' in window,

    access: () => 'n/a',
    requestAccess() {},

    async pickFile() {
      if (!('showOpenFilePicker' in window)) { input.click(); return null }
      try {
        const [handle] = await window.showOpenFilePicker()
        return fromFile(await handle.getFile(), { file: handle })
      } catch (error) {
        if (error.name === 'AbortError') return null
        throw error
      }
    },

    async pickFolder() {
      try {
        const handle = await window.showDirectoryPicker()
        roots.push({ name: handle.name, handle })
        return { name: handle.name, dir: String(roots.length - 1) }
      } catch (error) {
        if (error.name === 'AbortError') return null
        throw error
      }
    },

    roots: () => roots.map((root, index) => ({ name: root.name, dir: String(index) })),

    async list(dir) {
      const { handle, index, names } = await folderAt(dir)
      const entries = []
      for await (const entry of handle.values()) {
        if (entry.kind === 'directory') entries.push({ kind: 'dir', name: entry.name, dir: `${dir}/${entry.name}` })
        else entries.push({ kind: 'file', name: entry.name, ref: { kind: 'handle', id: `${dir}/${entry.name}`, name: entry.name, where: handle.name } })
      }
      return { name: [roots[Number(index)].name, ...names].join(' / '), parent: names.length ? [index, ...names.slice(0, -1)].join('/') : null, entries }
    },

    async read(ref) {
      if (ref.kind === 'handle') { // a file in an opened folder: "<dir>/<name>"
        const dir = ref.id.slice(0, ref.id.lastIndexOf('/'))
        const { handle } = await folderAt(dir)
        const file = await handle.getFileHandle(ref.name)
        return fromFile(await file.getFile(), { file, dir })
      }
      const source = live.get(ref.id)
      if (source) return fromFile(await source.file.getFile(), source)
      const copy = await stored('readonly', store => store.get(ref.id)).catch(() => null)
      if (!copy) throw new Error('The copy of this document is no longer in the browser\'s storage.')
      return { ref, text: copy.text }
    },

    async modified(ref) {
      const source = live.get(ref.id)
      return source ? (await source.file.getFile()).lastModified : null
    },

    isLive: ref => live.has(ref.id),
    watches: true,

    async sibling(ref, relative) {
      const found = await neighbour(ref, relative)
      return found && { kind: 'handle', id: `${found.dir}/${found.file.name}`, name: found.file.name }
    },

    async resourceUrl(ref, relative) {
      const found = await neighbour(ref, relative)
      if (!found) return null
      const url = URL.createObjectURL(await found.file.getFile())
      urls.push(url)
      return url
    },

    /** Lets go of the pictures handed out for the previous document. */
    releaseResources() { for (const url of urls.splice(0)) URL.revokeObjectURL(url) },

    keepCopy,
    async clipboardText() { return navigator.clipboard.readText() },
    async copyText(text) {
      try { await navigator.clipboard.writeText(text); return true } catch { return false }
    },
    openExternal: url => window.open(url, '_blank', 'noopener'),

    onIncoming(fn) { deliver = fn },
    onProblem() {},
    async takeIncoming() { return null },
  }
}
