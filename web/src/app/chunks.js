/**
 * The big libraries are separate script files that load the first time a document needs them:
 * the code highlighter, the maths typesetter, the diagram renderer and the built-in documents.
 * They are plain scripts (not modules) so that the page also works when opened from a file.
 */
const scripts = new Map()
const styles = new Set()

/** Loads chunks/<name>.js once and resolves with what it provides. */
export function loadChunk(name) {
  if (!scripts.has(name)) {
    scripts.set(name, new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = `chunks/${name}.js`
      script.onload = () => resolve(globalThis.MDV_CHUNKS?.[name] ?? globalThis[name])
      script.onerror = () => { scripts.delete(name); reject(new Error(`could not load ${name}`)) }
      document.head.append(script)
    }))
  }
  return scripts.get(name)
}

export function loadStyle(href) {
  if (styles.has(href)) return
  styles.add(href)
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = href
  document.head.append(link)
}
