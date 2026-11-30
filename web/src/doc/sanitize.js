/**
 * Markdown may contain raw HTML, and a document can come from anywhere. Everything the parser
 * produced goes through here before it reaches the page: scripts, event handlers, forms, frames
 * and style sheets are removed. What a document can still do is show text, pictures and links.
 *
 * `id` and `name` values get the prefix `user-content-` (as on GitHub) so that a document cannot
 * collide with the viewer's own elements; links.js looks for both spellings.
 */
import DOMPurify from 'dompurify'

const RULES = {
  RETURN_DOM_FRAGMENT: true,
  SANITIZE_NAMED_PROPS: true,
  FORBID_TAGS: ['style', 'link', 'meta', 'base', 'form', 'input', 'button', 'textarea', 'select', 'option',
    'iframe', 'frame', 'frameset', 'object', 'embed', 'dialog', 'template', 'slot'],
  FORBID_ATTR: ['contenteditable', 'autofocus', 'tabindex', 'draggable', 'popover'],
}

/** HTML text in, a DocumentFragment that is safe to put on the page out. */
export function sanitize(html) {
  return DOMPurify.sanitize(html, RULES)
}
