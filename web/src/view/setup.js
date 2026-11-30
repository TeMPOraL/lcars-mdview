/**
 * SETUP: text size, frame brightness, how long code lines are handled, and (on the phone)
 * whether the viewer may read files by itself.
 */
import { el, fill } from '../app/dom.js'
import { TEXT_SIZES } from '../app/store.js'
import { choice } from './controls.js'

export function createSetup({ store, host, version, onOpenBuiltIn }) {
  const node = el('div.setup')

  function stepText(by) {
    const at = TEXT_SIZES.indexOf(store.settings.text)
    const next = TEXT_SIZES[Math.min(TEXT_SIZES.length - 1, Math.max(0, (at < 0 ? TEXT_SIZES.indexOf(17) : at) + by))]
    store.set({ text: next })
  }

  function line(label, value, control) {
    return el('div.setting', null,
      el('div.what', null, el('span.name', { text: label }), value != null && el('span.value', { text: value })),
      control)
  }

  function render() {
    const s = store.settings
    const access = host.access()
    fill(node,
      line('TEXT SIZE', String(s.text), el('div.seg.steps', null,
        el('button', { type: 'button', text: '−', disabled: s.text === TEXT_SIZES[0], onclick: () => stepText(-1) }),
        el('button', { type: 'button', text: '+', disabled: s.text === TEXT_SIZES.at(-1), onclick: () => stepText(1) }))),
      line('FRAME', null, choice(['night', 'day'], s.frame, frame => store.set({ frame }))),
      line('LONG CODE LINES', null, choice(['scroll', 'wrap'], s.code, code => store.set({ code }))),
      access !== 'n/a' && line('FILE ACCESS', access === 'granted' ? 'ALL FILES' : 'OPENED FILES ONLY',
        el('button.pill', { type: 'button', text: access === 'granted' ? 'SETTINGS' : 'GRANT', onclick: () => host.requestAccess() })),
      el('div.setting', null,
        el('div.what', null, el('span.name', { text: 'VERSION' }), el('span.value', { text: version })),
        el('button.pill', { type: 'button', text: 'LICENCES', onclick: () => onOpenBuiltIn('licences.md') })),
    )
  }

  store.onSettings(render)
  render()

  return { node, info: () => 'SETUP', opened: render }
}
