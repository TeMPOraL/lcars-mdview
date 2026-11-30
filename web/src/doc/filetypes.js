/**
 * Which files the viewer shows, and how. Markdown is rendered; other text files (code, data,
 * logs) are shown as one code block, highlighted by their extension.
 */
const MARKDOWN = new Set(['md', 'markdown', 'mdown', 'mkd', 'mdx', 'txt', 'text', ''])

/** Extension to highlight.js language, where the two differ or the extension needs help. */
const CODE = {
  json: 'json', jsonl: 'json', yaml: 'yaml', yml: 'yaml', toml: 'ini', ini: 'ini', cfg: 'ini', conf: 'ini', properties: 'properties',
  xml: 'xml', html: 'xml', htm: 'xml', svg: 'xml', css: 'css', scss: 'scss', less: 'less',
  js: 'javascript', mjs: 'javascript', cjs: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript',
  kt: 'kotlin', kts: 'kotlin', java: 'java', gradle: 'gradle', groovy: 'groovy', swift: 'swift', dart: 'dart',
  py: 'python', rb: 'ruby', php: 'php', pl: 'perl', lua: 'lua', r: 'r', jl: 'julia',
  c: 'c', h: 'c', cpp: 'cpp', cc: 'cpp', hpp: 'cpp', cs: 'csharp', go: 'go', rs: 'rust', zig: 'zig',
  sh: 'bash', bash: 'bash', zsh: 'bash', ps1: 'powershell', psm1: 'powershell', bat: 'dos', cmd: 'dos',
  sql: 'sql', lisp: 'lisp', el: 'lisp', clj: 'clojure', scm: 'scheme', hs: 'haskell', ml: 'ocaml', ex: 'elixir', erl: 'erlang',
  tex: 'latex', diff: 'diff', patch: 'diff', csv: 'plaintext', tsv: 'plaintext', log: 'plaintext',
  dockerfile: 'dockerfile', makefile: 'makefile', cmake: 'cmake', nginx: 'nginx', proto: 'protobuf', graphql: 'graphql',
}

export function extensionOf(name) {
  const base = name.split(/[\\/]/).pop().toLowerCase()
  if (base === 'dockerfile' || base === 'makefile') return base
  const dot = base.lastIndexOf('.')
  return dot > 0 ? base.slice(dot + 1) : ''
}

export const isMarkdown = name => MARKDOWN.has(extensionOf(name))

/** True for a file the FILES panel should list. */
export const isViewable = name => isMarkdown(name) ? extensionOf(name) !== '' : extensionOf(name) in CODE

export const isImage = name => /\.(png|jpe?g|gif|webp|svg|avif|bmp)$/i.test(name)

/** The Markdown to render for a file: the text itself, or the text as one fenced code block. */
export function asMarkdown(name, text) {
  if (isMarkdown(name)) return text
  const longestRun = Math.max(2, ...(text.match(/`+/g) ?? []).map(run => run.length))
  const fence = '`'.repeat(longestRun + 1)
  return `${fence}${CODE[extensionOf(name)] ?? ''}\n${text}${text.endsWith('\n') ? '' : '\n'}${fence}\n`
}
