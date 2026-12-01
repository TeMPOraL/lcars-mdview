import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compile, matchOffsets } from '../web/src/view/find/matcher.js'
import { snippet } from '../web/src/view/find/snippet.js'

/** The matched pieces of [text]. */
function found(text, query, options) {
  const { offsets } = matchOffsets(text, compile(query, options))
  const out = []
  for (let i = 0; i < offsets.length; i += 2) out.push(text.slice(offsets[i], offsets[i + 1]))
  return out
}

test('plain text is matched letter for letter, whatever its case', () => {
  assert.deepEqual(found('The theme. THE end (a.b) a+b', 'the'), ['The', 'the', 'THE'])
  assert.deepEqual(found('The theme. THE end', 'the', { matchCase: true }), ['the'])
  assert.deepEqual(found('a.b axb (a.b)', 'a.b'), ['a.b', 'a.b'], 'a dot is a dot')
  assert.deepEqual(found('f(x) = [1] * $2 \\ end?', '[1] * $2 \\'), ['[1] * $2 \\'])
  assert.deepEqual(found('Zażółć GĘŚLĄ', 'gęślą'), ['GĘŚLĄ'], 'case is folded beyond ASCII')
})

test('an expression is used as written', () => {
  assert.deepEqual(found('501 dp, 1145 dp, 18', '\\d+ dp', { regex: true }), ['501 dp', '1145 dp'])
  assert.deepEqual(found('Note one\nmore\nNote two', '^note \\w+', { regex: true }), ['Note one', 'Note two'], '^ stands at every line')
  assert.deepEqual(found('colour color', 'colou?r', { regex: true, matchCase: true }), ['colour', 'color'])
  assert.deepEqual(found('zażółć gęślą', '\\p{L}+', { regex: true }), ['zażółć', 'gęślą'], 'Unicode classes')
  assert.deepEqual(found('a-b', 'a\\-b', { regex: true }), ['a-b'], 'an old-style escape still works')
})

test('what cannot be read as an expression says why; nothing to look for is not an error', () => {
  assert.deepEqual(compile('', { regex: true }), { empty: true })
  const bad = compile('(unclosed', { regex: true })
  assert.ok(bad.error && !bad.error.includes('/(unclosed/'), `a short reason, got: ${bad.error}`)
  assert.equal(compile('(unclosed').error, undefined, 'as plain text it is fine')
})

test('matches of no length are passed over, and a flood is cut off', () => {
  assert.deepEqual(found('aXbXc', 'X*', { regex: true }), ['X', 'X'])
  assert.deepEqual(found('abc', '^', { regex: true }), [])
  const many = matchOffsets('a'.repeat(50), compile('a'), 10)
  assert.equal(many.offsets.length, 20)
  assert.equal(many.capped, true)
})

test('a snippet stays on its own line and is cut to length', () => {
  const text = 'First block.\nCorrects for how much of the frame is warm, and then for the emissivity of skin.\nLast.'
  const at = text.indexOf('frame')
  assert.deepEqual(snippet(text, at, at + 5), { before: '…orrects for how much of the ', match: 'frame', after: ' is warm, and then for the emissivity of skin.' })
  assert.deepEqual(snippet(text, 0, 5), { before: '', match: 'First', after: ' block.' })
  const code = 'val x = 1\n    val   y  =  2\nval z'
  assert.deepEqual(snippet(code, code.indexOf('y'), code.indexOf('y') + 1), { before: 'val ', match: 'y', after: ' = 2' })
  assert.equal(snippet('x'.repeat(200), 0, 200).match.length, 72)
  assert.deepEqual(snippet('one two\nthree four', 4, 13), { before: 'one ', match: 'two', after: '…' }, 'a match over two lines shows its first')
})
