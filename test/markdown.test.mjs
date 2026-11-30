import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createParser } from '../web/src/doc/markdown.js'
import { splitFrontMatter, simpleFacts } from '../web/src/doc/frontmatter.js'
import { slug, uniqueSlugger } from '../web/src/doc/slug.js'
import { asMarkdown, isMarkdown, isViewable, extensionOf } from '../web/src/doc/filetypes.js'

const md = createParser()
const html = text => md.render(text)

test('tables, strikethrough and bare URLs', () => {
  const out = html('| a | b |\n|---|--:|\n| 1 | 2 |\n\n~~gone~~ https://example.com readme.md')
  assert.match(out, /<table>/)
  assert.match(out, /<th style="text-align:right">b<\/th>/)
  assert.match(out, /<s>gone<\/s>/)
  assert.match(out, /<a href="https:\/\/example.com">/)
  assert.doesNotMatch(out, /href="http:\/\/readme.md"/, 'a file name in a sentence is not a link')
})

test('task lists get a box and a class', () => {
  const out = html('- [ ] open\n- [x] done\n- plain')
  assert.match(out, /<li class="task"><span class="box" role="checkbox" aria-checked="false"[^>]*><\/span>open<\/li>/)
  assert.match(out, /<li class="task done"><span class="box" role="checkbox" aria-checked="true"/)
  assert.match(out, /<li>plain<\/li>/)
})

test('alerts: marker on its own line, and with the text in the same paragraph', () => {
  const own = html('> [!WARNING]\n>\n> Mind the gap.')
  assert.match(own, /<blockquote class="alert alert-warning">\s*<p class="alert-title">WARNING<\/p>\s*<p>Mind the gap\.<\/p>/)
  const same = html('> [!note]\n> Read this.')
  assert.match(same, /<blockquote class="alert alert-note">\s*<p class="alert-title">NOTE<\/p>\s*<p>Read this\.<\/p>/)
  assert.doesNotMatch(html('> [!SOMETHING]\n> text'), /alert/)
  assert.doesNotMatch(html('> plain quote'), /alert/)
})

test('formulas are marked, money is not', () => {
  assert.match(html('Euler: $e^{i\\pi} + 1 = 0$.'), /<span class="math" data-display="0">e\^\{i\\pi\} \+ 1 = 0<\/span>/)
  assert.doesNotMatch(html('It costs $5 and $10.'), /class="math"/)
  assert.doesNotMatch(html('Only one $ sign here.'), /class="math"/)
  assert.match(html('$$\n\\int_0^1 x\\,dx\n$$'), /<div class="math wide" data-display="1">\\int_0\^1 x\\,dx<\/div>/)
  assert.match(html('$$a = b$$'), /<div class="math wide" data-display="1">a = b<\/div>/)
  assert.match(html('Inline \\(a < b\\) here.'), /<span class="math" data-display="0">a &lt; b<\/span>/)
  assert.match(html('Set apart: \\[x^2\\]'), /<span class="math" data-display="1">x\^2<\/span>/)
  assert.match(html('```math\nx = 1\n```'), /<div class="math wide" data-display="1">x = 1\n<\/div>/)
  assert.match(html('Escaped \\$5 stays, and `$a$` in code stays.'), /\$5 stays/)
  assert.doesNotMatch(html('`$a$`'), /class="math"/)
})

test('code blocks carry their language; mermaid is a diagram', () => {
  assert.match(html('```kotlin\nval x = 1 < 2\n```'), /<pre class="code" data-lang="kotlin"><code>val x = 1 &lt; 2\n<\/code><\/pre>/)
  assert.match(html('```\nplain\n```'), /<pre class="code" data-lang=""><code>plain/)
  assert.match(html('    indented'), /<pre class="code" data-lang=""><code>indented/)
  assert.match(html('```mermaid\ngraph TD; A-->B\n```'), /<div class="diagram wide" data-kind="mermaid"><pre>graph TD; A--&gt;B\n<\/pre><\/div>/)
})

test('footnotes, definition lists, marks, sub and superscript, emoji names', () => {
  assert.match(html('Text[^1].\n\n[^1]: The note.'), /class="footnote-ref"[\s\S]*class="footnotes"/)
  assert.match(html('Term\n: Definition'), /<dl>\s*<dt>Term<\/dt>\s*<dd>Definition<\/dd>/)
  assert.match(html('==marked== ++added++ H~2~O x^2^'), /<mark>marked<\/mark> <ins>added<\/ins> H<sub>2<\/sub>O x<sup>2<\/sup>/)
  assert.match(html(':rocket:'), /🚀/)
  assert.match(html('*[HTML]: Hyper Text Markup Language\n\nHTML'), /<abbr title="Hyper Text Markup Language">HTML<\/abbr>/)
})

test('front matter is split off only when it is front matter', () => {
  const { meta, body } = splitFrontMatter('---\ntitle: A "quoted" one\ndate: 2026-11-30\n---\n# Heading\n')
  assert.equal(body, '# Heading\n')
  assert.deepEqual(simpleFacts(meta), [['title', 'A "quoted" one'], ['date', '2026-11-30']])
  assert.equal(splitFrontMatter('---\njust a line\n---\ntext').meta, null, 'two rules with text between')
  assert.equal(splitFrontMatter('# No front matter\n---\n').meta, null)
  assert.equal(simpleFacts('tags:\n  - a\n  - b'), null, 'nested YAML is shown as written')
})

test('slugs follow GitHub', () => {
  assert.equal(slug('How it works: the 2nd part (v0.4)'), 'how-it-works-the-2nd-part-v04')
  assert.equal(slug('Zażółć gęślą jaźń'), 'zażółć-gęślą-jaźń')
  const next = uniqueSlugger()
  assert.deepEqual([next('Setup'), next('Setup'), next('Setup')], ['setup', 'setup-1', 'setup-2'])
})

test('file types', () => {
  assert.equal(extensionOf('C:\\docs\\Notes.MD'), 'md')
  assert.ok(isMarkdown('README') && isMarkdown('a.markdown') && !isMarkdown('a.json'))
  assert.ok(isViewable('a.md') && isViewable('build.gradle.kts') && !isViewable('photo.jpg') && !isViewable('README'))
  assert.equal(asMarkdown('a.md', '# x'), '# x')
  assert.equal(asMarkdown('a.json', '{"a": 1}'), '```json\n{"a": 1}\n```\n')
  assert.match(asMarkdown('a.py', 'x = """\n```\n"""'), /^````python\n/)
})
