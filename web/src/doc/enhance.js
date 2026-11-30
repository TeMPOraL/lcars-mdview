/**
 * The slow parts of a page, done after it is on screen: colouring code, typesetting formulas,
 * drawing diagrams. The text is readable at once; these finish in the background, the ones
 * nearest to what is being read first, in short steps so that scrolling stays smooth.
 * Each library loads the first time a document needs it (app/chunks.js).
 */
import { loadChunk, loadStyle } from '../app/chunks.js'
import { el } from '../app/dom.js'
import { DIAGRAM_THEME } from './diagram-theme.js'
import { sanitizeDrawing } from './sanitize.js'

/** Longest code block that still gets coloured, in characters. */
const MAX_HIGHLIGHT = 200_000
/** How long to work before letting the browser draw, ms. */
const SLICE = 10

async function colourCode(figure) {
  const hljs = await loadChunk('hljs')
  const code = figure.querySelector('code')
  const text = code.textContent
  if (!hljs.getLanguage(figure.dataset.lang) || text.length > MAX_HIGHLIGHT) return
  code.innerHTML = hljs.highlight(text, { language: figure.dataset.lang, ignoreIllegals: true }).value
}

async function typesetFormula(holder) {
  loadStyle('chunks/katex.css')
  const katex = await loadChunk('katex')
  holder.innerHTML = katex.renderToString(holder.textContent, {
    displayMode: holder.dataset.display === '1',
    throwOnError: false,
    strict: 'ignore',
    trust: false,
  })
}

let diagramCount = 0
let diagramsReady = null

async function drawDiagram(holder) {
  const mermaid = await loadChunk('mermaid')
  diagramsReady ??= Promise.resolve(mermaid.initialize(DIAGRAM_THEME))
  await diagramsReady
  const source = holder.querySelector('pre').textContent
  try {
    const { svg } = await mermaid.render(`diagram-${++diagramCount}`, source)
    holder.replaceChildren(sanitizeDrawing(svg))
    holder.dataset.drawn = '1'
  } catch (error) {
    document.getElementById(`ddiagram-${diagramCount}`)?.remove() // what the renderer leaves behind on failure
    holder.prepend(el('p.tag', { text: `DIAGRAM NOT DRAWN · ${String(error?.message ?? error).split('\n')[0]}` }))
  }
}

const JOBS = [
  { select: 'figure.code[data-lang]:not([data-lang=""])', run: colourCode },
  { select: '.math', run: typesetFormula },
  { select: '.diagram', run: drawDiagram },
]

/** Everything in [article] that needs work, nearest to the middle of the screen first. */
function workList(article) {
  const middle = window.innerHeight / 2
  return JOBS
    .flatMap(job => [...article.querySelectorAll(job.select)].map(node => ({ node, run: job.run })))
    .map(item => {
      const box = item.node.getBoundingClientRect()
      const hidden = box.width === 0 && box.height === 0 // inside a closed <details>
      return { ...item, distance: hidden ? Infinity : Math.abs((box.top + box.bottom) / 2 - middle) }
    })
    .sort((a, b) => a.distance - b.distance)
}

export function createEnhancer({ onDone }) {
  let generation = 0

  /** Works through [article]; a later call (another document) abandons the earlier one. */
  async function start(article) {
    const mine = ++generation
    const list = workList(article)
    let sliceStart = performance.now()
    for (const { node, run } of list) {
      if (mine !== generation) return
      try { await run(node) } catch (error) { console.warn('mdview: could not enhance', node, error) }
      if (performance.now() - sliceStart > SLICE) {
        await new Promise(resolve => setTimeout(resolve))
        sliceStart = performance.now()
      }
    }
    if (mine === generation && list.length) onDone()
  }

  return { start, stop: () => { generation++ } }
}
