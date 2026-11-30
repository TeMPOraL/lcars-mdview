/**
 * CONTENTS: every heading of the document, indented by level; the one being read is lit.
 * A press jumps there.
 */
import { el } from '../app/dom.js'

export function createContents({ onPick }) {
  const node = el('div.rows')
  let rows = []
  let lit = -1
  let showing = false

  return {
    node,
    info: () => rows.length === 1 ? '1 HEADING' : `${rows.length} HEADINGS`,

    setOutline(outline) {
      const shallowest = Math.min(6, ...outline.map(heading => heading.level))
      rows = outline.map((heading, i) =>
        el('button.row', { type: 'button', style: `--depth: ${heading.level - shallowest}`, onclick: () => onPick(i) },
          el('span.label', { text: heading.text })))
      node.replaceChildren(...(rows.length ? rows : [el('p.quiet', { text: 'NO HEADINGS' })]))
      lit = -1
    },

    setCurrent(index) {
      if (index === lit) return
      rows[lit]?.classList.remove('on')
      rows[index]?.classList.add('on')
      lit = index
      if (showing) rows[index]?.scrollIntoView({ block: 'nearest' })
    },

    opened() { showing = true; rows[lit]?.scrollIntoView({ block: 'center' }) },
    closed() { showing = false },
  }
}
