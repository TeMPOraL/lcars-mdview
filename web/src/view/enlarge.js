/**
 * A picture or diagram on the whole screen, to look at closely: drag to move, pinch or turn the
 * wheel to zoom, tap twice to switch between "all of it" and close up. CLOSE (or back) returns.
 *
 * The element itself is moved here and put back afterwards, so nothing is drawn twice.
 */
import { clamp } from '../app/dom.js'

const MAX_ZOOM = 12
const DOUBLE_TAP_MS = 320

/** The size a picture or drawing has by itself, px. */
function naturalSize(subject) {
  if (subject instanceof HTMLImageElement) return { w: subject.naturalWidth || subject.width || 300, h: subject.naturalHeight || subject.height || 200 }
  const box = subject.viewBox?.baseVal
  if (box?.width) return { w: box.width, h: box.height }
  const rect = subject.getBoundingClientRect()
  return { w: rect.width || 300, h: rect.height || 200 }
}

export function createEnlarge() {
  const layer = document.getElementById('enlarge')
  const stage = document.getElementById('enlarge-stage')
  document.getElementById('enlarge-close').addEventListener('click', close)

  let subject = null
  let restore = null
  let size = { w: 1, h: 1 }
  let view = { scale: 1, x: 0, y: 0 }
  const fingers = new Map()
  let lastTap = 0

  const fitScale = () => Math.min(stage.clientWidth / size.w, stage.clientHeight / size.h)

  function draw() {
    subject.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale})`
  }

  function centre(scale) {
    view = { scale, x: (stage.clientWidth - size.w * scale) / 2, y: (stage.clientHeight - size.h * scale) / 2 }
    draw()
  }

  /** Changes the zoom so that the point under ([px], [py]) stays where it is. */
  function zoomAt(px, py, factor) {
    const scale = clamp(view.scale * factor, fitScale() * 0.5, Math.max(MAX_ZOOM, fitScale() * 4))
    const k = scale / view.scale
    view = { scale, x: px - (px - view.x) * k, y: py - (py - view.y) * k }
    draw()
  }

  function open(element) {
    if (subject) close()
    subject = element
    size = naturalSize(element)
    const placeholder = document.createElement('span')
    placeholder.style.cssText = `display:inline-block;width:${element.getBoundingClientRect().width}px;height:${element.getBoundingClientRect().height}px`
    const kept = element.getAttribute('style')
    element.replaceWith(placeholder)
    restore = () => {
      if (kept == null) element.removeAttribute('style'); else element.setAttribute('style', kept)
      placeholder.replaceWith(element)
    }
    element.style.cssText = `position:absolute;left:0;top:0;width:${size.w}px;height:${size.h}px;max-width:none;transform-origin:0 0;margin:0`
    stage.replaceChildren(element)
    layer.hidden = false
    centre(fitScale())
  }

  function close() {
    if (!subject) return
    restore()
    subject = restore = null
    fingers.clear()
    layer.hidden = true
  }

  /** Where a pointer is, px from the corner of the stage. */
  const at = event => {
    const box = stage.getBoundingClientRect()
    return { x: event.clientX - box.left, y: event.clientY - box.top }
  }

  const spread = () => {
    const [a, b] = [...fingers.values()]
    return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  }

  stage.addEventListener('pointerdown', event => {
    stage.setPointerCapture(event.pointerId)
    const here = at(event)
    fingers.set(event.pointerId, here)
    if (fingers.size === 1) {
      if (event.timeStamp - lastTap < DOUBLE_TAP_MS) {
        if (view.scale > fitScale() * 1.05) centre(fitScale()); else zoomAt(here.x, here.y, 3)
        lastTap = 0
      } else lastTap = event.timeStamp
    }
  })

  stage.addEventListener('pointermove', event => {
    const was = fingers.get(event.pointerId)
    if (!was || !subject) return
    const now = at(event)
    if (fingers.size === 1) {
      view.x += now.x - was.x
      view.y += now.y - was.y
      fingers.set(event.pointerId, now)
      if (Math.hypot(now.x - was.x, now.y - was.y) > 2) lastTap = 0
      draw()
    } else if (fingers.size === 2) {
      const before = spread()
      fingers.set(event.pointerId, now)
      const after = spread()
      view.x += after.x - before.x
      view.y += after.y - before.y
      zoomAt(after.x, after.y, after.d / Math.max(1, before.d))
    }
  })

  for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, event => fingers.delete(event.pointerId))

  stage.addEventListener('wheel', event => {
    event.preventDefault()
    const here = at(event)
    zoomAt(here.x, here.y, Math.exp(-event.deltaY * 0.0015))
  }, { passive: false })

  window.addEventListener('resize', () => { if (subject) centre(fitScale()) })

  return {
    open,
    close,
    get isOpen() { return !!subject },
    // by the keyboard: closer or further about the middle, all of it, and moving
    zoom(factor) { if (subject) zoomAt(stage.clientWidth / 2, stage.clientHeight / 2, factor) },
    whole() { if (subject) centre(fitScale()) },
    move(dx, dy) {
      if (!subject) return
      view.x += dx * stage.clientWidth / 6
      view.y += dy * stage.clientHeight / 6
      draw()
    },
  }
}
