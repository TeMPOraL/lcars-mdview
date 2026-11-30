/**
 * The arithmetic behind the rail: the document cut into sections at its top-level headings,
 * one block per section, each block as tall as its section is long. Pure functions, no screen.
 */

/**
 * Indices into [outline] of the headings that start a section: the shallowest level that has
 * at least two headings. A single H1 above everything is the document's title, not a section.
 */
export function sectionHeadings(outline) {
  const perLevel = new Map()
  for (const heading of outline) perLevel.set(heading.level, (perLevel.get(heading.level) ?? 0) + 1)
  const levels = [...perLevel.keys()].sort((a, b) => a - b)
  if (!levels.length) return []
  const level = levels.find(l => perLevel.get(l) >= 2) ?? levels[0]
  return outline.flatMap((heading, index) => heading.level === level ? [index] : [])
}

/**
 * Where each section begins and ends in the document, px. [starts] are the tops of the section
 * headings. Whatever lies above the first heading is a section of its own (index 0) when it is
 * at least [minLead] long; otherwise it is counted into the first section.
 * Returns { extents: [{ start, end }], lead: boolean }.
 */
export function sectionExtents(starts, docHeight, minLead = 24) {
  if (!starts.length) return { extents: [{ start: 0, end: Math.max(docHeight, 1) }], lead: true }
  const lead = starts[0] >= minLead
  const cuts = lead ? [0, ...starts] : [0, ...starts.slice(1)]
  const extents = cuts.map((start, i) => ({ start, end: Math.max(start + 1, cuts[i + 1] ?? docHeight) }))
  return { extents, lead }
}

/**
 * Block heights on a rail [height] px long with [gap] px between blocks: in proportion to
 * [lengths], except that no block is lower than [min]. Returns [{ top, height }].
 */
export function railBlocks(lengths, height, gap, min) {
  const n = lengths.length
  if (!n) return []
  const room = Math.max(n, height - gap * (n - 1))
  const sizes = new Array(n).fill(room / n)
  if (room > n * min) {
    // blocks that would come out lower than [min] take [min]; the others share the rest in proportion
    const pinned = new Array(n).fill(false)
    for (;;) {
      const pinnedCount = pinned.filter(Boolean).length
      const free = room - min * pinnedCount
      const total = lengths.reduce((sum, length, i) => pinned[i] ? sum : sum + length, 0)
      let changed = false
      for (let i = 0; i < n; i++) {
        if (pinned[i]) { sizes[i] = min; continue }
        sizes[i] = total > 0 ? free * lengths[i] / total : free / (n - pinnedCount)
        if (sizes[i] < min) { pinned[i] = true; changed = true }
      }
      if (!changed) break
    }
  }
  let top = 0
  return sizes.map(size => {
    const block = { top, height: size }
    top += size + gap
    return block
  })
}

/** Index of the section that contains document position [y]. */
export function sectionAt(extents, y) {
  let lo = 0
  let hi = extents.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (extents[mid].start <= y) lo = mid; else hi = mid - 1
  }
  return lo
}

/** Document position [y] as a position on the rail: the same fraction of the way through its section's block. */
export function railY(blocks, extents, y) {
  if (!blocks.length) return 0
  const i = sectionAt(extents, y)
  const { start, end } = extents[i]
  const part = Math.min(1, Math.max(0, (y - start) / (end - start)))
  return blocks[i].top + part * blocks[i].height
}
