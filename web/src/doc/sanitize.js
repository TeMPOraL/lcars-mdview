/**
 * Markdown may contain raw HTML, and a document can come from anywhere. Everything the parser
 * produced goes through here before it reaches the page. Two things are taken out:
 *
 *   what could run or submit   scripts, event handlers, forms, frames, style sheets
 *   what would fetch           the viewer never uses the network, so nothing in a document may
 *                              ask for an address on another machine: not a picture, not a
 *                              video, not a background in a style
 *
 * What a document can still do is show text, its own pictures, and links (a link is followed
 * only when pressed, and then by the browser, not by the viewer).
 *
 * Pictures are sorted here as well, while the HTML is still in the lifeless document it is
 * parsed in, because a picture starts loading the moment it exists in the real page:
 *
 *   written into the document (data:)   kept as it is
 *   a path beside the document          the path moves to data-rel; the host is asked for the file later
 *   on the web                          the address moves to data-web; assemble.js puts a link in its place
 *
 * `id` and `name` values get the prefix `user-content-` (as on GitHub) so that a document cannot
 * collide with the viewer's own elements; links.js looks for both spellings.
 */
import DOMPurify from 'dompurify'
import { isOnTheWeb, isRelative } from './addresses.js'

const RULES = {
  RETURN_DOM_FRAGMENT: true,
  SANITIZE_NAMED_PROPS: true,
  FORBID_TAGS: ['style', 'link', 'meta', 'base', 'form', 'input', 'button', 'textarea', 'select', 'option',
    'iframe', 'frame', 'frameset', 'object', 'embed', 'dialog', 'template', 'slot'],
  FORBID_ATTR: ['contenteditable', 'autofocus', 'tabindex', 'draggable', 'popover', 'srcset', 'ping'],
}

/** Attributes that make an element fetch something (links excepted). */
const FETCHING = ['src', 'poster', 'background', 'href', 'xlink:href']
const WEB_IN_STYLE = /url\s*\([^)]*\)|image-set\s*\([^)]*\)/gi

function sortPicture(img) {
  const src = img.getAttribute('src') ?? ''
  if (isOnTheWeb(src)) img.setAttribute('data-web', src)
  else if (src && isRelative(src)) img.setAttribute('data-rel', src)
  else return
  img.removeAttribute('src')
}

DOMPurify.addHook('afterSanitizeAttributes', node => {
  if (node.nodeType !== 1) return
  if (node.nodeName === 'IMG') return sortPicture(node)
  const isLink = node.nodeName.toLowerCase() === 'a'
  for (const name of FETCHING) {
    if (isLink && name !== 'src') continue
    if (node.hasAttribute(name) && isOnTheWeb(node.getAttribute(name))) node.removeAttribute(name)
  }
  const style = node.getAttribute('style')
  if (style && WEB_IN_STYLE.test(style)) node.setAttribute('style', style.replace(WEB_IN_STYLE, 'none'))
  WEB_IN_STYLE.lastIndex = 0
})

/** HTML text in, a DocumentFragment that is safe to put on the page out. */
export function sanitize(html) {
  return DOMPurify.sanitize(html, RULES)
}

/** The same for a drawing (SVG text from the diagram renderer): nothing in it may fetch either. */
export function sanitizeDrawing(svg) {
  const holder = document.createElement('template') // lifeless: nothing in it loads
  holder.innerHTML = svg
  for (const node of holder.content.querySelectorAll('image, use, feImage, img')) {
    for (const name of FETCHING) if (node.hasAttribute(name) && isOnTheWeb(node.getAttribute(name))) node.removeAttribute(name)
  }
  return holder.content
}
