/**
 * What a press on something in the document does:
 *
 *   a link to "#heading"        scrolls there
 *   a link to another file      opens it in the viewer (BACK returns)
 *   a link to the web           is handed to the browser
 *   COPY on a code block        copies the code
 *   a picture or a diagram      opens it enlarged
 */
import { isRelative } from '../doc/addresses.js'

const WEB = /^(https?:|mailto:|tel:)/i
const COPIED_MS = 1400

/** The element a fragment names: by id as written, or with the prefix the sanitizer adds. */
export function findTarget(article, fragment) {
  let name = fragment
  try { name = decodeURIComponent(fragment) } catch { /* use it as written */ }
  const quoted = CSS.escape(name)
  const prefixed = CSS.escape(`user-content-${name}`)
  return article.querySelector(`[id="${quoted}"], [id="${prefixed}"], a[name="${quoted}"], a[name="${prefixed}"]`)
    ?? article.querySelector(`[id="${CSS.escape(name.toLowerCase())}"]`)
}

export function watchPresses({ article, reader, host, enlarge, onOpenFile }) {
  async function follow(address) {
    if (address.startsWith('#')) {
      const target = findTarget(article, address.slice(1))
      if (target) reader.jumpTo(target)
    } else if (isRelative(address)) {
      const [path, fragment] = address.split('#')
      onOpenFile(path, fragment)
    } else if (WEB.test(address)) {
      host.openExternal(address)
    }
  }

  async function copyCode(button) {
    const ok = await host.copyText(button.closest('figure').querySelector('pre').textContent)
    button.textContent = ok ? 'COPIED' : 'NOT COPIED'
    setTimeout(() => { button.textContent = 'COPY' }, COPIED_MS)
  }

  article.addEventListener('click', event => {
    const target = event.target
    const link = target.closest('a[href]')
    if (link) {
      event.preventDefault()
      follow(link.getAttribute('href'))
      return
    }
    if (target.closest('button.copy')) return void copyCode(target.closest('button.copy'))
    if (getSelection()?.toString()) return // the press ended a text selection
    if (target.tagName === 'IMG' && target.currentSrc) return enlarge.open(target)
    const drawing = target.closest('.diagram[data-drawn]')?.querySelector('svg')
    if (drawing) enlarge.open(drawing)
  })
}
