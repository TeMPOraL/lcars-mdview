/** Path arithmetic shared by the hosts. Paths use forward slashes. */

/** The file that [relative] names when written in the document at [fromFile]: "../img/a.png" and the like. */
export function resolvePath(fromFile, relative) {
  let clean = relative.split(/[?#]/)[0]
  try { clean = decodeURIComponent(clean) } catch { /* not percent-encoded: use it as written */ }
  const parts = clean.startsWith('/') ? [] : fromFile.split('/').slice(0, -1)
  for (const part of clean.split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..') parts.pop(); else parts.push(part)
  }
  return `/${parts.filter(Boolean).join('/')}`
}

/** The name of the folder a file is in. */
export function parentName(path) {
  const parts = path.split('/').filter(Boolean)
  return parts.length > 1 ? parts[parts.length - 2] : ''
}

/**
 * The reference for a kept copy of a document. Copies are filed under the document's name, so
 * opening a newer version of the same file replaces the older copy instead of piling up.
 */
export function copyRef(name) {
  return { kind: 'copy', id: `copy:${name}`, name, where: 'STORED COPY' }
}
