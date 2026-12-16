import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { Ray, Vector3 } from 'three'
import { cast } from '../scripts/fields/cast.mjs'
import { greeting, landmarks } from '../scripts/fields/greeting.mjs'
import { compileField } from '../src/engine/field-program.js'
import { intersectField } from '../src/engine/field-sample.js'
const field = (adult, layer) => compileField(greeting(layer, [adult]))

test('the eight silhouettes have finite bounds in every layer', () => {
  assert.equal(cast.length, 8)
  for (const c of cast)
    for (const layer of ['surface', 'fat', 'muscle', 'skeleton']) {
      const groups = field(c, layer).groups
      assert.ok(groups.length)
      for (const g of groups) {
        assert.ok(g.shapes.length <= 24)
        assert.ok([...g.min, ...g.max].every(Number.isFinite))
      }
    }
})

test('the first four silhouettes share all skeletal geometry and pose', () => {
  const sameName = (c) => greeting('skeleton', [{ ...c, name: 'person' }])
  for (const c of cast.slice(1, 4)) {
    assert.deepEqual(landmarks(c), landmarks(cast[0]))
    assert.deepEqual(sameName(c), sameName(cast[0]))
  }
})

test('anterior fat changes the profile while leaving muscle and bone in place', () => {
  const full = cast[1]
  const reduced = { ...full, tissue: { ...full.tissue, belly: null, wrap: null, cover: 0 } }
  const ray = new Ray(new Vector3(0, 0.6 * full.height, 0.5), new Vector3(0, 0, -1))
  for (const layer of ['muscle', 'skeleton']) assert.deepEqual(greeting(layer, [full]), greeting(layer, [reduced]))
  for (const layer of ['fat', 'surface']) {
    const front = (c) => intersectField(field(c, layer), ray).point.z
    assert.ok(front(full) - front(reduced) > 0.07)
  }
})

// The plate writer emits one IDAT block with unfiltered RGB rows. Check
// the actual files seen in the browser as well as the authoring inputs.
function plate(layer, light) {
  const path = new URL('../docs/studies/05-figures/shadow-' + layer + '-' + light + '.png', import.meta.url)
  const png = readFileSync(path)
  assert.equal(png.toString('ascii', 37, 41), 'IDAT')
  const width = png.readUInt32BE(16),
    height = png.readUInt32BE(20),
    row = 1 + 3 * width
  const bytes = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)))
  assert.equal(bytes.length, height * row)
  assert.equal(width, 1536)
  assert.equal(height, 1200)
  return (x, y) => bytes[y * row + 1 + x * 3]
}

for (const light of ['front', 'turn', 'side'])
  test(light + ' light preserves the frame and covers its projected bones', () => {
    const bone = plate('skeleton', light)
    const surface = plate('surface', light)
    const counts = new Array(8).fill(0)
    let missed = 0,
      changed = 0
    for (let y = 0; y < 1200; y++)
      for (let x = 0; x < 1536; x++) {
        const b = bone(x, y),
          s = surface(x, y)
        if (y < 600 && b !== bone(x % 384, y)) changed++
        if (b <= 64 && s >= 191) missed++
        if (s < 128) counts[Math.floor(y / 600) * 4 + Math.floor(x / 384)]++
      }
    assert.equal(changed, 0)
    assert.equal(missed, 0)
    assert.ok(counts.every((n) => n > 15000))
    assert.ok(counts[1] > counts[0] * 1.15)
    assert.equal(new Set(counts.slice(0, 4)).size, 4)
  })
