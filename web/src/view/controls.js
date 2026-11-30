/** Small controls shared by the panels. */
import { el } from '../app/dom.js'

/**
 * A choice between a few modes: one bar cut into parts, every mode in sight, the current one lit.
 * [options] are the stored values; they are shown in capitals.
 */
export function choice(options, current, onChoose) {
  return el('div.seg', { role: 'group' }, options.map(option =>
    el('button', {
      type: 'button',
      text: option.toUpperCase(),
      'aria-pressed': String(option === current),
      onclick: () => { if (option !== current) onChoose(option) },
    })))
}

/** A heading inside a panel: its words, then a rule to the right edge. */
export function heading(text, ...extra) {
  return el('div.head', null, el('span', { text }), el('i.rule'), ...extra)
}

/** How long ago, in the fewest characters: 5 MIN, 3 H, 12 D, or the date. */
export function age(time, now = Date.now()) {
  const minutes = Math.round((now - time) / 60000)
  if (minutes < 1) return 'NOW'
  if (minutes < 60) return `${minutes} MIN`
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)} H`
  if (minutes < 60 * 24 * 30) return `${Math.round(minutes / 1440)} D`
  return new Date(time).toISOString().slice(0, 10)
}
