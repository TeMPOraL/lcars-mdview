/**
 * FILES: where documents come from. From the top: the ways to bring one in (file picker,
 * clipboard), the documents opened recently, the folders the viewer may look into, and the
 * two documents that come with it.
 */
import { el, fill } from '../app/dom.js'
import { isViewable } from '../doc/filetypes.js'
import { age, choice, heading } from './controls.js'

export const BUILT_IN = ['features.md', 'keyboard.md', 'licences.md']

export function createFiles({ host, store, onOpenRef, onOpenLoaded, onOpenBuiltIn, onProblem }) {
  const node = el('div.files')
  let listing = null   // what host.list() last returned
  let listingError = null

  async function act(work) {
    try { await work() } catch (error) { onProblem('CANNOT OPEN', String(error?.message ?? error)) }
  }

  const pickFile = () => act(async () => { const loaded = await host.pickFile(); if (loaded) onOpenLoaded(loaded) })

  const fromClipboard = () => act(async () => {
    const text = await host.clipboardText()
    if (!text?.trim()) return onProblem('CLIPBOARD EMPTY', 'There is no text on the clipboard.')
    onOpenLoaded({ ref: await host.keepCopy('clipboard.md', text), text })
  })

  const pickFolder = () => act(async () => { const root = await host.pickFolder(); if (root) await look(root.dir) })

  /** Reads the folder [dir] into the listing. */
  async function look(dir) {
    try {
      listing = await host.list(dir)
      listingError = null
      store.set({ dir })
    } catch (error) {
      listing = null
      listingError = String(error?.message ?? error)
    }
    render()
  }

  function row(label, sub, onclick, extra = '') {
    return el(`button.row${extra}`, { type: 'button', onclick },
      el('span.label', null, label, sub && el('span.sub', { text: sub })))
  }

  function recentRows() {
    const now = Date.now()
    return store.recent.map(({ ref, opened }) =>
      row(ref.name, [ref.where, age(opened, now)].filter(Boolean).join(' · '), () => onOpenRef(ref)))
  }

  function sorted(entries) {
    const byName = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
    const order = store.settings.sort === 'newest' ? (a, b) => (b.modified ?? 0) - (a.modified ?? 0) || byName(a, b) : byName
    return [
      ...entries.filter(e => e.kind === 'dir' && !e.name.startsWith('.')).sort(byName),
      ...entries.filter(e => e.kind === 'file' && isViewable(e.name)).sort(order),
    ]
  }

  function storageRows() {
    const access = host.access()
    if (access === 'missing') {
      return [el('div.setting', null,
        el('div.what', null, el('span.name', { text: 'NO FILE ACCESS' })),
        el('button.pill', { type: 'button', text: 'GRANT', onclick: () => host.requestAccess() }))]
    }
    if (listingError) return [el('p.quiet', { text: `CANNOT READ FOLDER · ${listingError}` })]
    if (!listing) {
      return host.roots().map(root => row(`${root.name} /`, null, () => look(root.dir)))
    }
    const shown = sorted(listing.entries)
    return [
      el('p.path', { text: listing.name }),
      listing.parent != null && row('UP', null, () => look(listing.parent), '.up'),
      listing.parent == null && host.roots().length > 1 && row('UP', null, () => { listing = null; render() }, '.up'),
      ...shown.map(entry => entry.kind === 'dir'
        ? row(`${entry.name} /`, null, () => look(entry.dir))
        : row(entry.name, entry.modified ? age(entry.modified) : null, () => onOpenRef(entry.ref))),
      !shown.length && el('p.quiet', { text: 'NOTHING TO SHOW HERE' }),
    ]
  }

  function render() {
    const canBrowse = host.access() !== 'n/a' || host.canPickFolder
    fill(node,
      el('div.actions', null,
        el('button.pill', { type: 'button', text: 'OPEN FILE', onclick: pickFile }),
        host.canPickFolder && el('button.pill', { type: 'button', text: 'OPEN FOLDER', onclick: pickFolder }),
        el('button.pill', { type: 'button', text: 'CLIPBOARD', onclick: fromClipboard })),
      store.recent.length > 0 && heading('RECENT'),
      ...recentRows(),
      canBrowse && (host.roots().length > 0 || host.access() === 'missing') && heading('STORAGE',
        listing && choice(['name', 'newest'], store.settings.sort, sort => { store.set({ sort }); render() })),
      ...(canBrowse ? storageRows() : []),
      heading('BUILT IN'),
      ...BUILT_IN.map(name => row(name, null, () => onOpenBuiltIn(name))),
    )
  }

  render()

  return {
    node,
    pickFile,
    fromClipboard,
    info: () => store.recent.length === 0 ? '' : store.recent.length === 1 ? '1 RECENT' : `${store.recent.length} RECENT`,
    render,
    /** Shows the folder that was open last time, if the viewer may still read it. */
    async opened() {
      const dir = store.settings.dir
      if (!listing && dir != null && host.access() !== 'missing' && host.roots().length) await look(dir)
      else render()
    },
  }
}
