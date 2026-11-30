/**
 * Heading text to the id a link fragment refers to, the way GitHub does it, so that
 * `[see](#how-it-works)` written for GitHub also works here.
 */
export function slug(text) {
  return text.trim().toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
    .replace(/ /g, '-')
}

/** Returns a function that gives repeated headings -1, -2, ... like GitHub. */
export function uniqueSlugger() {
  const seen = new Map()
  return text => {
    const base = slug(text)
    const count = seen.get(base) ?? 0
    seen.set(base, count + 1)
    return count ? `${base}-${count}` : base
  }
}
