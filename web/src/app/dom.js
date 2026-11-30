/**
 * Makes an element: el('button.pill', { text: 'OPEN', onclick: fn }, child, child).
 * Text is always set as text, never as HTML.
 */
export function el(spec, attrs, ...children) {
  const [tag, ...classes] = spec.split('.')
  const node = document.createElement(tag || 'div')
  if (classes.length) node.className = classes.join(' ')
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (value == null || value === false) continue
    if (key === 'text') node.textContent = value
    else if (key === 'data') Object.assign(node.dataset, value)
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value)
    else node.setAttribute(key, value === true ? '' : value)
  }
  for (const child of children.flat()) if (child != null && child !== false) node.append(child)
  return node
}

/** Replaces what is in [node] with [children]; like el(), it skips null and false. */
export function fill(node, ...children) {
  node.replaceChildren(...children.flat().filter(child => child != null && child !== false))
}

/** Runs [fn] at most once per animation frame, with the latest arguments. */
export function perFrame(fn) {
  let queued = false
  let last
  return (...args) => {
    last = args
    if (queued) return
    queued = true
    requestAnimationFrame(() => { queued = false; fn(...last) })
  }
}

/** Runs [fn] once things have been quiet for [ms]. */
export function debounce(fn, ms) {
  let timer
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms) }
}

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
