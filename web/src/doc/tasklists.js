/**
 * Task lists: a list item that begins with `[ ]` or `[x]`. The item gets the class `task`
 * (and `done`), and a box in place of the marker. Read-only: the box is not a control.
 */
const BOX = /^\[([ xX])\](?:[ \t]+|$)/

export function taskLists(md) {
  md.core.ruler.after('inline', 'task_lists', state => {
    const tokens = state.tokens
    for (let i = 2; i < tokens.length; i++) {
      const [item, paragraph, text] = [tokens[i - 2], tokens[i - 1], tokens[i]]
      if (text.type !== 'inline' || paragraph.type !== 'paragraph_open' || item.type !== 'list_item_open') continue
      const first = text.children?.[0]
      const match = first?.type === 'text' ? BOX.exec(first.content) : null
      if (!match) continue
      const done = match[1] !== ' '
      first.content = first.content.slice(match[0].length)
      item.attrJoin('class', done ? 'task done' : 'task')
      const box = new state.Token('html_inline', '', 0)
      box.content = `<span class="box" role="checkbox" aria-checked="${done}" aria-disabled="true"></span>`
      text.children.unshift(box)
    }
  })
}
