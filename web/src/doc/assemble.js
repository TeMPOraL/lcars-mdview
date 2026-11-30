/**
 * Text of a file in, the parts of a page out: Markdown is parsed, made safe, and then dressed:
 * headings get ids and are listed, tables and code get their frames, pictures that sit beside
 * the document are marked for the host to find. Nothing here touches the screen.
 *
 * @typedef {{ level: number, text: string, id: string, el: HTMLElement }} Heading
 */
import { el } from '../app/dom.js'
import { asMarkdown } from './filetypes.js'
import { splitFrontMatter, simpleFacts } from './frontmatter.js'
import { sanitize } from './sanitize.js'
import { uniqueSlugger } from './slug.js'

/** True for an address that names a file next to the document rather than something on the web. */
export const isRelative = address => !/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(address)

/**
 * @param parser  from createParser()
 * @param {string} name  the file's name; decides whether the text is Markdown or shown as code
 * @param {string} text
 * @returns {{ fragment: DocumentFragment, outline: Heading[] }}
 */
export function assemble(parser, name, text) {
  const { meta, body } = splitFrontMatter(asMarkdown(name, text))
  const fragment = sanitize(parser.render(body))
  if (meta != null) fragment.prepend(frontMatter(parser, meta))

  const outline = nameHeadings(fragment)
  frameTables(fragment)
  frameCode(fragment)
  markLocalPictures(fragment)
  return { fragment, outline }
}

/** The facts from the front matter as a small table; if they are not plain `key: value`, as written. */
function frontMatter(parser, meta) {
  const facts = simpleFacts(meta)
  if (!facts) return sanitize(parser.render('```yaml\n' + meta + '\n```\n'))
  return el('dl.meta', null, facts.flatMap(([key, value]) => [el('dt', { text: key }), el('dd', { text: value })]))
}

function nameHeadings(fragment) {
  const slugFor = uniqueSlugger()
  return [...fragment.querySelectorAll('h1, h2, h3, h4, h5, h6')].map(heading => {
    const text = heading.textContent.trim()
    heading.id = slugFor(text)
    return { level: Number(heading.tagName[1]), text, id: heading.id, el: heading }
  })
}

/**
 * A table wider than the page scrolls sideways inside its own frame, not the page. How wide it
 * may get depends on how many columns it has (styles/4-doc.css), so each table is told its count.
 */
function frameTables(fragment) {
  for (const table of fragment.querySelectorAll('table')) {
    if (table.parentElement?.closest('table')) continue // a table inside a table stays where it is
    table.style.setProperty('--columns', table.rows[0]?.cells.length ?? 1)
    const frame = el('div.table-wrap.wide')
    table.replaceWith(frame)
    frame.append(table)
  }
}

/** A code block gets a head line: its language, a rule, and COPY. */
function frameCode(fragment) {
  for (const pre of fragment.querySelectorAll('pre.code')) {
    const lang = pre.dataset.lang ?? ''
    const figure = el('figure.code.wide', { data: { lang } },
      el('figcaption', null,
        lang && el('span.lang', { text: lang }),
        el('i.rule'),
        el('button.copy', { type: 'button', text: 'COPY' })))
    pre.replaceWith(figure)
    figure.append(pre)
  }
}

/**
 * A picture given as a path beside the document cannot be loaded by the page itself; its path
 * is kept in data-rel until the host says where the file is (main.js, showPictures).
 */
function markLocalPictures(fragment) {
  for (const img of fragment.querySelectorAll('img')) {
    img.loading = 'lazy'
    img.decoding = 'async'
    const src = img.getAttribute('src') ?? ''
    if (!src || !isRelative(src)) continue
    img.dataset.rel = src
    img.removeAttribute('src')
  }
}
