/**
 * Every keyboard shortcut, in one table. Three things are made from it, so they cannot disagree:
 *
 *   the key handler         main.js looks a pressed key up here (shortcutFor) and runs its action
 *   the reader's list       "?" shows shortcutsDocument() as a document
 *   Android's list          build.mjs writes androidList() to shortcuts.json, which the app hands
 *                           to the system's keyboard shortcuts screen (android/.../Shortcuts.kt)
 *
 * A row: [keys, label, action, when]
 *   keys     one or more ways to press it, each like "Ctrl+Shift+G", "Space", "J", "/", "F3"
 *   action   the name of what it does; main.js holds the functions
 *   when     'reading'  not while typing in a field, and no picture enlarged   (the default)
 *            'always'   whatever else is going on
 *            'field'    while typing in FIND's field
 *            'picture'  while a picture is enlarged
 *
 * Pure: nothing here touches the screen.
 */
export const GROUPS = [
  ['Reading', [
    [['Space', 'PageDown'], 'Page down', 'pageDown'],
    [['Shift+Space', 'PageUp'], 'Page up', 'pageUp'],
    [['ArrowDown', 'J'], 'Line down', 'lineDown'],
    [['ArrowUp', 'K'], 'Line up', 'lineUp'],
    [['Home', 'G'], 'Start of the document', 'toStart'],
    [['End', 'Shift+G'], 'End of the document', 'toEnd'],
    [[']'], 'Next heading', 'nextHeading'],
    [['['], 'Previous heading', 'previousHeading'],
    [['Alt+ArrowLeft'], 'Back to the previous document', 'previousDocument', 'always'],
  ]],
  ['Panels', [
    [['1'], 'Contents', 'contents'],
    [['2'], 'Files', 'files'],
    [['3'], 'Find', 'find'],
    [['4'], 'Setup', 'setup'],
    [['Escape'], 'Step back: close the picture, the panel, the document', 'stepBack', 'always'],
    [['?'], 'Keyboard shortcuts', 'help'],
    [['F1'], 'Keyboard shortcuts', 'help', 'always'],
  ]],
  ['Find', [
    [['Ctrl+F'], 'Find: go to the field', 'findField', 'always'],
    [['Escape'], 'Leave the field, back to the text', 'leaveField', 'field'],
    [['/'], 'Find: go to the field', 'findField'],
    [['Enter'], 'Next match', 'nextMatch', 'field'],
    [['F3', 'Ctrl+G'], 'Next match', 'nextMatch', 'always'],
    [['N'], 'Next match', 'nextMatch'],
    [['Shift+Enter'], 'Previous match', 'previousMatch', 'field'],
    [['Shift+F3', 'Ctrl+Shift+G'], 'Previous match', 'previousMatch', 'always'],
    [['Shift+N'], 'Previous match', 'previousMatch'],
    [['Alt+R'], 'Regular expression on or off', 'toggleRegex', 'always'],
    [['Alt+C'], 'Same case on or off', 'toggleCase', 'always'],
    [['Alt+P'], 'Pin the search and start another', 'pinSearch', 'always'],
    [['Alt+X'], 'Clear the active search', 'clearSearch', 'always'],
    [['Alt+1'], 'Go to search A', 'searchA', 'always'],
    [['Alt+2'], 'Go to search B', 'searchB', 'always'],
    [['Alt+3'], 'Go to search C', 'searchC', 'always'],
    [['Alt+4'], 'Go to search D', 'searchD', 'always'],
  ]],
  ['Files', [
    [['Ctrl+O'], 'Open a file', 'openFile', 'always'],
    [['Ctrl+Shift+V'], 'Show the text on the clipboard', 'showClipboard', 'always'],
    [['Ctrl+R'], 'Read the file again', 'readAgain', 'always'],
  ]],
  ['View', [
    [['Ctrl+=', 'Ctrl+Plus'], 'Larger text', 'largerText', 'always'],
    [['Ctrl+-'], 'Smaller text', 'smallerText', 'always'],
    [['Ctrl+0'], 'Usual text size', 'usualText', 'always'],
    [['Alt+N'], 'Frame: night or day', 'switchFrame', 'always'],
    [['Alt+W'], 'Long code lines: scroll or wrap', 'switchCodeLines', 'always'],
  ]],
  ['Enlarged picture', [
    [['Plus', '='], 'Closer', 'pictureCloser', 'picture'],
    [['-'], 'Further away', 'pictureFurther', 'picture'],
    [['0'], 'All of it', 'pictureWhole', 'picture'],
    [['ArrowLeft'], 'Move left', 'pictureLeft', 'picture'],
    [['ArrowRight'], 'Move right', 'pictureRight', 'picture'],
    [['ArrowUp'], 'Move up', 'pictureUp', 'picture'],
    [['ArrowDown'], 'Move down', 'pictureDown', 'picture'],
  ]],
]

const MODIFIERS = ['ctrl', 'alt', 'shift']

/** "Ctrl+Shift+G" as { key: 'g', ctrl: true, alt: false, shift: true }. Key names are in lower case. */
export function parseKey(spec) {
  const parts = spec.split('+')
  const key = parts.pop().toLowerCase()
  const held = parts.map(part => part.toLowerCase())
  return { key, ctrl: held.includes('ctrl'), alt: held.includes('alt'), shift: held.includes('shift') }
}

/** A letter or a named key ("enter", "f3", "arrowleft"): for these, Shift is part of the shortcut. For signs it is not, because some keyboards need Shift to type the sign at all. */
const shiftCounts = key => key.length > 1 ? key !== 'plus' : /[a-z]/.test(key)

/**
 * What a key press was, in the form parseKey gives. [event] needs only the fields of a keydown
 * event: key, code, keyCode, ctrlKey, altKey, shiftKey, metaKey. Null for a press that is no
 * shortcut's business: a modifier by itself, the system's own Meta combinations, and a key that
 * an input method has taken for itself (those arrive as key code 229).
 *
 * A press is not ignored merely because text is being composed: Android's on-screen keyboard
 * keeps the word being typed "in composition" all the time, and a real key pressed meanwhile
 * (Enter, F3, Alt+R) arrives with its own key code and is meant.
 */
export function pressed(event) {
  if (event.metaKey || event.keyCode === 229) return null
  let key = event.key
  // with Ctrl or Alt held, some keyboards give another character for a letter or digit: go by the key itself
  const physical = /^(?:Key([A-Z])|Digit([0-9]))$/.exec(event.code ?? '')
  if (physical && (event.ctrlKey || event.altKey) && !/^[a-z0-9]$/i.test(key)) key = physical[1] ?? physical[2]
  if (!key || key === 'Unidentified' || key === 'Process' || key === 'Dead') return null
  if (['Control', 'Alt', 'Shift', 'Meta', 'AltGraph'].includes(key)) return null
  if (key === ' ') key = 'space'
  if (key === '+') key = 'plus'
  return { key: key.toLowerCase(), ctrl: !!event.ctrlKey, alt: !!event.altKey, shift: !!event.shiftKey }
}

const same = (want, got) => want.key === got.key && want.ctrl === got.ctrl && want.alt === got.alt
  && (!shiftCounts(want.key) || want.shift === got.shift)

/** Every shortcut as one flat list: { group, keys: [parsed, ...], specs: ['Ctrl+F', ...], label, action, when }. */
export const SHORTCUTS = GROUPS.flatMap(([group, rows]) => rows.map(([specs, label, action, when = 'reading']) =>
  ({ group, specs, keys: specs.map(parseKey), label, action, when })))

/**
 * The action for a key press, or null. [state] says what is going on: { typing, picture }.
 * While typing, only 'always' and 'field' shortcuts count; with a picture enlarged, 'picture'
 * ones come first.
 */
export function shortcutFor(event, { typing = false, picture = false } = {}) {
  const got = pressed(event)
  if (!got) return null
  const fits = when => when === 'always'
    || (when === 'picture' && picture)
    || (when === 'field' && typing)
    || (when === 'reading' && !typing && !picture)
  const order = { picture: 0, field: 1, reading: 2, always: 3 }
  return SHORTCUTS
    .filter(shortcut => fits(shortcut.when) && shortcut.keys.some(want => same(want, got)))
    .sort((a, b) => order[a.when] - order[b.when])[0]?.action ?? null
}

// ---- the two lists ----

const KEY_NAMES = {
  arrowup: '↑', arrowdown: '↓', arrowleft: '←', arrowright: '→', pageup: 'Page Up', pagedown: 'Page Down',
  escape: 'Esc', plus: '+', space: 'Space', enter: 'Enter', home: 'Home', end: 'End',
}

/** "Ctrl+Shift+G" as it is written for a reader: <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>G</kbd>. */
function written(spec) {
  const { key, ...held } = parseKey(spec)
  const names = MODIFIERS.filter(name => held[name]).map(name => name[0].toUpperCase() + name.slice(1))
  names.push(KEY_NAMES[key] ?? (key.length === 1 ? key.toUpperCase() : key[0].toUpperCase() + key.slice(1)))
  return names.map(name => `<kbd>${name === '|' ? '&#124;' : name}</kbd>`).join(' + ')
}

const WHEN_NOTE = { field: ' (while typing in the field)' }

/** The list as a Markdown document, one table per group; ways to press the same thing share a line. */
export function shortcutsDocument() {
  const out = ['# Keyboard shortcuts', '',
    'With a keyboard attached, these work everywhere in the viewer. Single letters and signs do',
    'nothing while you are typing in FIND\'s field; everything with Ctrl, Alt or a function key does.',
    'On Android the system\'s own keyboard shortcuts screen lists them too.', '']
  for (const [group] of GROUPS) {
    out.push(`## ${group}`, '', '| Keys | What it does |', '|:--|:--|')
    const lines = new Map()
    for (const shortcut of SHORTCUTS.filter(s => s.group === group)) {
      const line = lines.get(shortcut.label) ?? []
      line.push(...shortcut.specs.map(spec => written(spec) + (WHEN_NOTE[shortcut.when] ?? '')))
      lines.set(shortcut.label, line)
    }
    for (const [label, keys] of lines) out.push(`| ${keys.join(' &nbsp;·&nbsp; ')} | ${label} |`)
    out.push('')
  }
  return out.join('\n')
}

/** The list for Android: one entry per way of pressing: { group, label, key, ctrl, alt, shift }. */
export function androidList() {
  return SHORTCUTS.flatMap(({ group, label, keys }) => keys.map(key => ({ group, label, ...key })))
}
