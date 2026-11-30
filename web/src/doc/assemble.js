/**
 * Text of a file in, the parts of a page out: Markdown is parsed, made safe, and then dressed:
 * headings get ids and are listed, tables and code get their frames, a picture on the web gives
 * way to a link. Nothing here touches the screen, and nothing here uses the network.
 *
 * @typedef {{ level: number, text: string, id: string, el: HTMLElement }} Heading
 */
import { el } from '../app/dom.js'
import { asMarkdown } from './filetypes.js'
import { splitFrontMatter, simpleFacts } from './frontmatter.js'
import { sanitize } from './sanitize.js'
import { uniqueSlugger } from './slug.js'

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
  dressPictures(fragment)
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
 * Pictures arrive from the sanitizer already sorted (see sanitize.js). What is left to do here:
 *
 *   on the web (data-web)       not loaded: the viewer never uses the network. In its place stands
 *                               a link that says so and opens the picture in the browser.
 *   beside the document         waits, with its path in data-rel, for the host to say where the
 *   (data-rel)                  file is (main.js, showPictures)
 */
function dressPictures(fragment) {
  for (const img of fragment.querySelectorAll('img')) {
    if (img.dataset.web) { img.replaceWith(webPicture(img)); continue }
    img.loading = 'lazy'
    img.decoding = 'async'
  }
}

function webPicture(img) {
  const address = img.dataset.web
  let host = ''
  try { host = new URL(address, 'https://x').host } catch { /* an address that cannot be read: say only that it is on the web */ }
  const words = ['PICTURE ON THE WEB', img.alt, host].filter(Boolean).join(' · ')
  // inside a link already (a badge that links somewhere): a link cannot hold another one
  return img.closest('a') ? el('span.tag', { text: words }) : el('a.tag.web', { href: address, text: words })
}
