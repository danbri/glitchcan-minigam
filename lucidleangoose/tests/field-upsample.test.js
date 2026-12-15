// The half-resolution SDF field pass (src/engine/field-upsample.js): tiers, sizes, and the CPU copy of the
// upsample rule. The GPU path and its pixel error: scripts/half-field-browser.mjs, docs/quest-perf-20261215.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import { COVER, HALF_TIERS, NEAR_SHARE, downShader, fieldScale, halfSize, upShader, upsampleRef } from '../src/engine/field-upsample.js'
import { TIERS } from '../src/engine/governor.js'

test('half resolution on the Quest and phone tiers only', () => {
  for (const t of HALF_TIERS) assert.ok(TIERS[t], t + ' is a governor tier')
  assert.equal(fieldScale('quest'), 0.5)
  assert.equal(fieldScale('phone'), 0.5)
  assert.equal(fieldScale('ios-phone'), 0.5)
  assert.equal(fieldScale('desktop'), 1)
  assert.equal(fieldScale(undefined), 1)
})

test('half size rounds up, so every full pixel has a block', () => {
  assert.deepEqual(halfSize(960, 600), [480, 300])
  assert.deepEqual(halfSize(961, 601), [481, 301])
  assert.deepEqual(halfSize(1, 1), [1, 1])
})

// A half-resolution image from functions of the half pixel (x, y).
function low(width, height, { colour, field, mesh }) {
  const at = (i) => [i % width, Math.floor(i / width)]
  return { width, height, colour: (i) => colour(...at(i)), field: (i) => field(...at(i)), mesh: (i) => mesh(...at(i)) }
}

test('a flat field: every full pixel gets the field, colour and depth unchanged', () => {
  const img = low(8, 6, { colour: () => [0.2, 0.4, 0.6], field: () => 0.5, mesh: () => 0.1 })
  for (let y = 0; y < 12; y++)
    for (let x = 0; x < 16; x++) {
      const r = upsampleRef(img, x, y)
      assert.ok(r)
      assert.ok(Math.abs(r.depth - 0.5) < 1e-12)
      r.colour.forEach((c, j) => assert.ok(Math.abs(c - [0.2, 0.4, 0.6][j]) < 1e-12))
    }
})

test('no field: nothing is drawn (the mesh stays)', () => {
  const img = low(8, 6, { colour: () => [1, 0, 0], field: () => 0.1, mesh: () => 0.1 })
  for (let y = 0; y < 12; y++) for (let x = 0; x < 16; x++) assert.equal(upsampleRef(img, x, y), null)
})

test('a silhouette edge moves by at most one full pixel', () => {
  // The field covers half pixels x < 4 (full pixels x < 8).
  const img = low(8, 4, { colour: () => [1, 1, 1], field: (x) => (x < 4 ? 0.5 : 0), mesh: () => 0 })
  let kinds = ''
  for (let x = 0; x < 16; x++) kinds += upsampleRef(img, x, 3) ? '#' : '.'
  assert.equal(kinds, '########........')
})

test('depth-aware: no colour mixing across a depth edge', () => {
  // A near field (depth 0.8, red) beside a far one (depth 0.2, blue): only hits within 5 % of the nearest.
  const img = low(8, 4, {
    colour: (x) => (x < 4 ? [1, 0, 0] : [0, 0, 1]),
    field: (x) => (x < 4 ? 0.8 : 0.2),
    mesh: () => 0,
  })
  for (let x = 0; x < 16; x++) {
    const r = upsampleRef(img, x, 3)
    assert.ok(r)
    const pure = (r.colour[0] === 1 && r.colour[2] === 0) || (r.colour[0] === 0 && r.colour[2] === 1)
    assert.ok(pure, 'mixed colour at ' + x + ': ' + r.colour)
  }
})

test('the WGSL carries the same constants as the CPU rule', () => {
  assert.match(upShader, new RegExp('cover<' + COVER))
  assert.match(upShader, new RegExp('near\\*' + NEAR_SHARE))
  // Reversed Z: the farthest mesh depth of a block is the smallest value.
  assert.equal((downShader.match(/d=min\(d,/g) ?? []).length, 3)
})
