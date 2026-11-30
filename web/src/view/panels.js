/**
 * The panel: one place that CONTENTS, FILES, FIND or SETUP takes over while its control in the
 * footer is lit. On a wide screen it stands beside the text and stays until closed; on the
 * narrow cover display it opens under the text.
 *
 * A panel is an object { node, info(), opened?(), closed?() }: `node` is its content, `info()`
 * the line for the panel's head (shown on wide screens, where it tells something the lit control
 * does not).
 */
import { isNarrow } from '../app/posture.js'

export function createPanels({ frame, store, onChange }) {
  const root = document.documentElement
  const body = document.getElementById('panel-body')
  const info = document.getElementById('panel-info')
  const panels = {}
  let open = 'none'

  function show(name) {
    if (name === open) return
    panels[open]?.closed?.()
    open = name
    root.dataset.panel = name
    frame.setPanel(name)
    const panel = panels[name]
    body.replaceChildren(...(panel ? [panel.node] : []))
    body.scrollTop = 0
    refreshInfo()
    panel?.opened?.()
    if (!isNarrow()) store.set({ panel: name }) // a wide screen keeps its panel; the cover display starts without one
    onChange(name)
  }

  function refreshInfo() {
    info.textContent = panels[open]?.info() ?? ''
  }

  return {
    add(name, panel) { panels[name] = panel },
    show,
    close: () => show('none'),
    toggle: name => show(open === name ? 'none' : name),
    get open() { return open },
    refreshInfo,
    /** Called when the posture changes: narrow closes the panel, wide brings back the one left open there. */
    fitPosture() { show(isNarrow() ? 'none' : store.settings.panel) },
  }
}
