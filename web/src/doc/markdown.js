/**
 * The Markdown parser and what it understands:
 *
 *   CommonMark and GitHub's additions  tables, strikethrough, task lists, bare URLs, alerts, footnotes
 *   more inline marks                  ==marked==, ++inserted++, H~2~O, x^2^, :emoji: names
 *   definition lists, abbreviations    `Term` / `: definition`,  `*[HTML]: Hyper Text ...`
 *   formulas                           $...$, $$...$$, \(...\), \[...\], and ```math blocks
 *   diagrams                           ```mermaid blocks
 *   raw HTML                           allowed, and made safe afterwards (sanitize.js)
 *
 * It turns text into an HTML string and nothing more; assemble.js makes the page from that.
 */
import MarkdownIt from 'markdown-it'
import footnote from 'markdown-it-footnote'
import deflist from 'markdown-it-deflist'
import sub from 'markdown-it-sub'
import sup from 'markdown-it-sup'
import mark from 'markdown-it-mark'
import ins from 'markdown-it-ins'
import abbr from 'markdown-it-abbr'
import { full as emoji } from 'markdown-it-emoji'
import { alerts } from './alerts.js'
import { taskLists } from './tasklists.js'
import { math } from './math.js'

export function createParser() {
  const md = new MarkdownIt({ html: true, linkify: true })
  // only text that says it is a link becomes one: "https://..." yes, "readme.md" in a sentence no
  md.linkify.set({ fuzzyLink: false })

  // a picture written into the document itself (data:) may also be an SVG; inside <img> an SVG cannot run anything
  const usual = md.validateLink
  md.validateLink = url => usual(url) || /^data:image\/(svg\+xml|avif);/i.test(url.trim())

  for (const plugin of [footnote, deflist, sub, sup, mark, ins, abbr, emoji, alerts, taskLists, math]) md.use(plugin)

  const { escapeHtml } = md.utils
  const codeBlock = (code, lang) => `<pre class="code" data-lang="${escapeHtml(lang)}"><code>${escapeHtml(code)}</code></pre>\n`

  md.renderer.rules.fence = (tokens, i) => {
    const lang = tokens[i].info.trim().split(/\s+/)[0].toLowerCase()
    const code = tokens[i].content
    if (lang === 'mermaid') return `<div class="diagram wide" data-kind="mermaid"><pre>${escapeHtml(code)}</pre></div>\n`
    if (lang === 'math') return `<div class="math wide" data-display="1">${escapeHtml(code)}</div>\n`
    return codeBlock(code, lang)
  }
  md.renderer.rules.code_block = (tokens, i) => codeBlock(tokens[i].content, '')

  return md
}
