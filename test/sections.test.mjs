import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sectionHeadings, sectionExtents, railBlocks, sectionAt, railY } from '../web/src/view/sections.js'
import { postureOf } from '../web/src/app/posture.js'

const outline = levels => levels.map(level => ({ level }))

test('sections are cut at the shallowest level with two or more headings', () => {
  assert.deepEqual(sectionHeadings(outline([1, 2, 3, 2, 3, 3, 2])), [1, 3, 6], 'one title, three H2 sections')
  assert.deepEqual(sectionHeadings(outline([1, 2, 1, 2])), [0, 2], 'several H1')
  assert.deepEqual(sectionHeadings(outline([1, 2])), [0], 'nothing repeats: the first level')
  assert.deepEqual(sectionHeadings(outline([3, 3, 4])), [0, 1])
  assert.deepEqual(sectionHeadings([]), [])
})

test('extents: text above the first heading is a section of its own when it is long enough', () => {
  assert.deepEqual(sectionExtents([100, 400], 1000), { extents: [{ start: 0, end: 100 }, { start: 100, end: 400 }, { start: 400, end: 1000 }], lead: true })
  assert.deepEqual(sectionExtents([0, 400], 1000), { extents: [{ start: 0, end: 400 }, { start: 400, end: 1000 }], lead: false })
  assert.deepEqual(sectionExtents([], 500), { extents: [{ start: 0, end: 500 }], lead: true })
})

test('rail blocks are in proportion, never lower than the minimum, and fill the rail exactly', () => {
  const blocks = railBlocks([100, 300, 600], 204, 2, 4)
  assert.deepEqual(blocks.map(b => Math.round(b.height)), [20, 60, 120])
  assert.equal(blocks[2].top + blocks[2].height, 204)

  const squeezed = railBlocks([1, 1, 998], 104, 2, 10)
  assert.deepEqual(squeezed.map(b => Math.round(b.height)), [10, 10, 80])
  assert.equal(Math.round(squeezed[2].top + squeezed[2].height), 104)

  const crowded = railBlocks(new Array(50).fill(1), 100, 2, 10) // no room for the minimum: equal shares
  assert.ok(crowded.every(b => b.height > 0))
  assert.deepEqual(railBlocks([], 100, 2, 4), [])
})

test('a position in the document maps to the same fraction of its block', () => {
  const extents = [{ start: 0, end: 100 }, { start: 100, end: 1000 }]
  const blocks = [{ top: 0, height: 50 }, { top: 52, height: 50 }]
  assert.equal(sectionAt(extents, 0), 0)
  assert.equal(sectionAt(extents, 99), 0)
  assert.equal(sectionAt(extents, 100), 1)
  assert.equal(sectionAt(extents, 5000), 1)
  assert.equal(railY(blocks, extents, 50), 25)
  assert.equal(railY(blocks, extents, 550), 77)
  assert.equal(railY(blocks, extents, 2000), 102)
})

test('postures of the Fold', () => {
  assert.equal(postureOf(501, 1145), 'folded-upright')
  assert.equal(postureOf(1169, 477), 'folded-landscape')
  assert.equal(postureOf(1161, 1022), 'unfolded')
  assert.equal(postureOf(1046, 1137), 'unfolded')
  assert.equal(postureOf(1161, 640), 'unfolded', 'unfolded with the keyboard up')
})
