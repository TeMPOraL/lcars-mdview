import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GROUPS, SHORTCUTS, androidList, parseKey, pressed, shortcutFor, shortcutsDocument } from '../web/src/app/shortcuts.js'

/** A keydown event with only the fields that matter. */
const key = (key, code, held = '') => ({
  key, code, ctrlKey: held.includes('c'), altKey: held.includes('a'), shiftKey: held.includes('s'), metaKey: held.includes('m'),
})

test('a written shortcut is read into key and modifiers', () => {
  assert.deepEqual(parseKey('Ctrl+Shift+G'), { key: 'g', ctrl: true, alt: false, shift: true })
  assert.deepEqual(parseKey('PageDown'), { key: 'pagedown', ctrl: false, alt: false, shift: false })
  assert.deepEqual(parseKey('Ctrl+Plus'), { key: 'plus', ctrl: true, alt: false, shift: false })
  assert.deepEqual(parseKey('Ctrl+-'), { key: '-', ctrl: true, alt: false, shift: false })
})

test('a key press is read the same way', () => {
  assert.deepEqual(pressed(key('g', 'KeyG', 'cs')), { key: 'g', ctrl: true, alt: false, shift: true })
  assert.deepEqual(pressed(key(' ', 'Space')), { key: 'space', ctrl: false, alt: false, shift: false })
  assert.deepEqual(pressed(key('+', 'Equal', 'cs')), { key: 'plus', ctrl: true, alt: false, shift: true })
  assert.equal(pressed(key('ç', 'KeyC', 'a')).key, 'c', 'Alt gives another character on some keyboards: the key itself counts')
  assert.equal(pressed(key('Shift', 'ShiftLeft', 's')), null)
  assert.equal(pressed(key('/', 'Slash', 'm')), null, 'Meta combinations are the system\'s')
  assert.equal(pressed(key('Unidentified', '')), null, 'the on-screen keyboard')
  assert.equal(pressed({ ...key('a', 'KeyA'), keyCode: 229, isComposing: true }), null, 'a key an input method took for itself')
  assert.equal(pressed({ ...key('Enter', 'Enter'), keyCode: 13, isComposing: true }).key, 'enter', 'a real key while Android keeps a word in composition')
})

test('what a press does depends on what is going on', () => {
  const reading = {}
  const typing = { typing: true }
  const picture = { picture: true }
  assert.equal(shortcutFor(key('j', 'KeyJ'), reading), 'lineDown')
  assert.equal(shortcutFor(key('j', 'KeyJ'), typing), null, 'a letter is a letter while typing')
  assert.equal(shortcutFor(key('f', 'KeyF', 'c'), typing), 'findField')
  assert.equal(shortcutFor(key('Enter', 'Enter'), typing), 'nextMatch')
  assert.equal(shortcutFor(key('Enter', 'Enter'), reading), null)
  assert.equal(shortcutFor(key('Enter', 'Enter', 's'), typing), 'previousMatch')
  assert.equal(shortcutFor(key('F3', 'F3', 's'), typing), 'previousMatch')
  assert.equal(shortcutFor(key('G', 'KeyG', 's'), reading), 'toEnd')
  assert.equal(shortcutFor(key('g', 'KeyG'), reading), 'toStart')
  assert.equal(shortcutFor(key('g', 'KeyG', 'c'), reading), 'nextMatch')
  assert.equal(shortcutFor(key('?', 'Slash', 's'), reading), 'help', 'a sign that needs Shift to be typed')
  assert.equal(shortcutFor(key('/', 'Slash'), reading), 'findField')
  assert.equal(shortcutFor(key('1', 'Digit1'), reading), 'contents')
  assert.equal(shortcutFor(key('1', 'Digit1', 'a'), reading), 'searchA')
  assert.equal(shortcutFor(key('ArrowLeft', 'ArrowLeft'), picture), 'pictureLeft')
  assert.equal(shortcutFor(key('ArrowLeft', 'ArrowLeft'), reading), null)
  assert.equal(shortcutFor(key('ArrowLeft', 'ArrowLeft', 'a'), reading), 'previousDocument')
  assert.equal(shortcutFor(key('0', 'Digit0'), picture), 'pictureWhole')
  assert.equal(shortcutFor(key('0', 'Digit0', 'c'), picture), 'usualText')
  assert.equal(shortcutFor(key('Escape', 'Escape'), picture), 'stepBack')
  assert.equal(shortcutFor(key('=', 'Equal', 'c'), reading), 'largerText')
  assert.equal(shortcutFor(key('+', 'Equal', 'cs'), reading), 'largerText')
})

test('no two shortcuts answer the same press in the same situation', () => {
  const seen = new Map()
  for (const { keys, when, action } of SHORTCUTS) {
    for (const k of keys) {
      const id = `${when}:${k.ctrl ? 'c' : ''}${k.alt ? 'a' : ''}${k.shift ? 's' : ''}:${k.key}`
      assert.ok(!seen.has(id) || seen.get(id) === action, `${id} is both ${seen.get(id)} and ${action}`)
      seen.set(id, action)
    }
  }
})

test('the reader\'s list and Android\'s list hold every shortcut', () => {
  const doc = shortcutsDocument()
  for (const [group] of GROUPS) assert.ok(doc.includes(`## ${group}`))
  for (const { label } of SHORTCUTS) assert.ok(doc.includes(`| ${label} |`), label)
  assert.match(doc, /<kbd>Ctrl<\/kbd> \+ <kbd>Shift<\/kbd> \+ <kbd>G<\/kbd>/)
  assert.match(doc, /<kbd>Space<\/kbd> &nbsp;·&nbsp; <kbd>Page Down<\/kbd> \| Page down \|/)

  const list = androidList()
  assert.equal(list.length, SHORTCUTS.reduce((sum, s) => sum + s.keys.length, 0))
  assert.deepEqual(list.find(entry => entry.label === 'Find: go to the field'), { group: 'Find', label: 'Find: go to the field', key: 'f', ctrl: true, alt: false, shift: false })
})
