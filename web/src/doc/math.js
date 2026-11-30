/**
 * Formulas: `$a^2$` and `\(a^2\)` in a line, `$$ ... $$` and `\[ ... \]` set apart.
 * The parser only marks them (an element of class `math` holding the TeX source); they are
 * typeset afterwards (enhance.js), so the typesetter loads only for documents that need it.
 *
 * The `$` rules are the usual ones: an opening `$` is not followed by a space, a closing `$`
 * is not preceded by one and not followed by a digit. "It costs $5 and $10" stays text.
 */
const SPACE = new Set([0x20, 0x09, 0x0A])
const isDigit = code => code >= 0x30 && code <= 0x39

function canOpen(src, pos) {
  return !SPACE.has(src.charCodeAt(pos + 1))
}

function canClose(src, pos) {
  return !SPACE.has(src.charCodeAt(pos - 1)) && !isDigit(src.charCodeAt(pos + 1))
}

/** Index of the next `$` at or after [from] that is not escaped with a backslash, or -1. */
function nextDollar(src, from, max) {
  for (let at = src.indexOf('$', from); at !== -1 && at < max; at = src.indexOf('$', at + 1)) {
    let slashes = 0
    while (src[at - 1 - slashes] === '\\') slashes++
    if (slashes % 2 === 0) return at
  }
  return -1
}

function dollarInline(state, silent) {
  const { src, pos, posMax } = state
  if (src[pos] !== '$') return false
  const literal = () => { if (!silent) state.pending += '$'; state.pos += 1; return true }
  if (pos + 1 >= posMax || !canOpen(src, pos)) return literal()
  const end = nextDollar(src, pos + 1, posMax)
  if (end === -1 || end === pos + 1 || !canClose(src, end)) return literal()
  if (!silent) {
    const token = state.push('math_inline', 'math', 0)
    token.markup = '$'
    token.content = src.slice(pos + 1, end)
  }
  state.pos = end + 1
  return true
}

/** `\( ... \)` and `\[ ... \]`; must run before the rule that treats `\(` as an escaped bracket. */
function bracketInline(state, silent) {
  const { src, pos, posMax } = state
  if (src.charCodeAt(pos) !== 0x5C) return false
  const open = src[pos + 1]
  if (open !== '(' && open !== '[') return false
  const end = src.indexOf(open === '(' ? '\\)' : '\\]', pos + 2)
  if (end === -1 || end + 2 > posMax) return false
  const content = src.slice(pos + 2, end)
  if (!content.trim() || /\n\s*\n/.test(content)) return false
  if (!silent) {
    const token = state.push(open === '(' ? 'math_inline' : 'math_display', 'math', 0)
    token.markup = `\\${open}`
    token.content = content
  }
  state.pos = end + 2
  return true
}

/** A block that opens with `$$` at the start of a line and runs to the next `$$`. */
function dollarBlock(state, startLine, endLine, silent) {
  const lineText = line => state.src.slice(state.bMarks[line] + state.tShift[line], state.eMarks[line])
  const first = lineText(startLine)
  if (!first.startsWith('$$')) return false
  if (silent) return true

  const lines = []
  let line = startLine
  let closed = false
  const opening = first.slice(2)
  if (opening.trimEnd().endsWith('$$') && opening.trim().length > 2) {
    lines.push(opening.trimEnd().slice(0, -2)) // $$ ... $$ on one line
    closed = true
  } else {
    if (opening.trim()) lines.push(opening)
    while (++line < endLine) {
      const text = lineText(line)
      if (text.trimEnd().endsWith('$$')) {
        const last = text.trimEnd().slice(0, -2)
        if (last.trim()) lines.push(last)
        closed = true
        break
      }
      lines.push(text)
    }
  }
  if (!closed) return false

  state.line = line + 1
  const token = state.push('math_block', 'math', 0)
  token.block = true
  token.markup = '$$'
  token.map = [startLine, state.line]
  token.content = lines.join('\n')
  return true
}

export function math(md) {
  const { escapeHtml } = md.utils
  md.inline.ruler.before('escape', 'math_bracket', bracketInline)
  md.inline.ruler.after('escape', 'math_dollar', dollarInline)
  md.block.ruler.after('blockquote', 'math_block', dollarBlock, { alt: ['paragraph', 'reference', 'blockquote', 'list'] })

  md.renderer.rules.math_inline = (tokens, i) => `<span class="math" data-display="0">${escapeHtml(tokens[i].content)}</span>`
  md.renderer.rules.math_display = (tokens, i) => `<span class="math" data-display="1">${escapeHtml(tokens[i].content)}</span>`
  md.renderer.rules.math_block = (tokens, i) => `<div class="math wide" data-display="1">${escapeHtml(tokens[i].content)}</div>\n`
}
