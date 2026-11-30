/**
 * YAML front matter: a block between two `---` lines at the very top of a document.
 * It is taken off before the Markdown is parsed and shown as a small table of facts.
 */
const BLOCK = /^﻿?---[ \t]*\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/

/** { meta, body }: meta is the text between the markers, or null where there is no front matter. */
export function splitFrontMatter(text) {
  const match = BLOCK.exec(text)
  // without a "key:" in it, the block is two horizontal rules with text between, not front matter
  if (!match || !/^[^\s#][^:\n]*:/m.test(match[1])) return { meta: null, body: text }
  return { meta: match[1], body: text.slice(match[0].length) }
}

/**
 * [[key, value], ...] where the block is nothing but `key: value` lines. Anything more
 * elaborate (nesting, lists, block text) returns null and is shown as it was written.
 */
export function simpleFacts(meta) {
  const facts = []
  for (const line of meta.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue
    const match = /^([^\s:#][^:]*):[ \t]*(.*)$/.exec(line)
    if (!match) return null
    const value = match[2].trim()
    if (value === '' || value === '|' || value === '>' || value.startsWith('|') || value.startsWith('>')) return null
    facts.push([match[1].trim(), value.replace(/^(['"])(.*)\1$/, '$2')])
  }
  return facts.length ? facts : null
}
