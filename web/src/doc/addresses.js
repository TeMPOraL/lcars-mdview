/** What kind of address a document wrote: these two questions decide what the viewer does with it. */

/** True for something on another machine: "https://...", "http://...", "//host/...". */
export const isOnTheWeb = address => /^\s*(https?:)?\/\//i.test(address)

/** True for a file named relative to the document: "pictures/plot.png", "../notes.md". */
export const isRelative = address => !/^\s*([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(address)
