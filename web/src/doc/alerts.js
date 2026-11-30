/**
 * GitHub alerts: a block quote whose first line is [!NOTE], [!TIP], [!IMPORTANT], [!WARNING]
 * or [!CAUTION]. The quote gets the class `alert alert-<kind>` and a title line.
 *
 * GitHub ranks them NOTE < TIP < IMPORTANT < WARNING < CAUTION, so its CAUTION is the severe
 * one. The styles follow that order (styles/doc.css).
 */
const MARKER = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*(?:\n|$)/i

export function alerts(md) {
  // after the blocks are found and before their text is parsed, so the marker can be cut off the source text
  md.core.ruler.after('block', 'alerts', state => {
    const tokens = state.tokens
    for (let i = 0; i + 2 < tokens.length; i++) {
      const [quote, paragraph, text] = [tokens[i], tokens[i + 1], tokens[i + 2]]
      if (quote.type !== 'blockquote_open' || paragraph.type !== 'paragraph_open' || text.type !== 'inline') continue
      const match = MARKER.exec(text.content)
      if (!match) continue
      const kind = match[1].toLowerCase()
      quote.attrJoin('class', `alert alert-${kind}`)
      quote.meta = { alert: kind }
      text.content = text.content.slice(match[0].length)
      if (!text.content.trim()) tokens.splice(i + 1, 3) // the marker had the paragraph to itself
    }
  })

  const plain = md.renderer.rules.blockquote_open ?? ((tokens, i, options, env, self) => self.renderToken(tokens, i, options))
  md.renderer.rules.blockquote_open = (tokens, i, options, env, self) => {
    const open = plain(tokens, i, options, env, self)
    const kind = tokens[i].meta?.alert
    return kind ? `${open}<p class="alert-title">${kind.toUpperCase()}</p>\n` : open
  }
}
