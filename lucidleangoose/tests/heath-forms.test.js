import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {applyHeathForm} from '../src/engine/characters/heath-forms.js'
import {paths, kneeOffset} from '../src/engine/characters/reflex-balance.js'

const bytes = readFileSync(new URL('../docs/studies/picture-house/heath-body.bin', import.meta.url))
const source = Uint8Array.from(bytes).buffer
const variant = applyHeathForm(source, 'F')
const count = new Uint32Array(source)[1]
const before = new Int16Array(source, 16, 6 * count)
const after = new Int16Array(variant, 16, 6 * count)

test('Heath forms preserve the source, reference, header and triangle indices', () => {
  const reference = applyHeathForm(source)
  assert.notEqual(reference, source)
  assert.notEqual(variant, source)
  assert.deepEqual(Buffer.from(reference), bytes)
  assert.deepEqual(Buffer.from(source), bytes)
  assert.deepEqual(variant.slice(0, 16), source.slice(0, 16))
  const triangles = 16 + 12 * count
  assert.deepEqual(variant.slice(triangles), source.slice(triangles))
  assert.throws(() => applyHeathForm(source, '?'), RangeError)
  assert.throws(() => applyHeathForm(source.slice(0, 16), 'F'), RangeError)
})

test('Heath keeps all heights, bone profiles, feet, knee seats, tags and occlusion', () => {
  const normals = new Int8Array(variant, 16)
  const original = new Int8Array(source, 16)
  for (let i = 0; i < before.length; i += 6) {
    const y = before[i + 1] / 10
    const material = before[i + 3] >> 2
    assert.equal(after[i + 1], before[i + 1])
    assert.equal(after[i + 3], before[i + 3])
    if ([0, 11, 12].includes(material)) assert.equal(after[i], before[i])
    if (y <= 80 || (y >= 385 && y <= 455)) {
      assert.equal(after[i], before[i])
      assert.equal(after[i + 2], before[i + 2])
    }
    const k = 2 * i + 8
    assert.equal(normals[k + 3], original[k + 3])
    const length = Math.hypot(normals[k], normals[k + 1], normals[k + 2])
    // The source has some unreferenced vertices with no normal.
    if (!length) assert.equal(Math.hypot(original[k], original[k + 1], original[k + 2]), 0)
    else assert.ok(Math.abs(length - 127) < .87)
  }
})

test('Heath preserves a 7 mm neighbourhood around all 12 attachments on both sides', () => {
  for (const [j, path] of paths.entries()) {
    const [ox, oy] = j < 2 ? [0, 0] : j < 4 ? [0, .88] : kneeOffset
    for (const [k, [x, y]] of [path.from, path.to].entries()) {
      const z = path.lateral[2 * k]
      const sides = new Set()
      for (let i = 0; i < before.length; i += 6) {
        const dy = before[i + 1] - 10000 * (y + oy)
        if (Math.abs(dy) > 70) continue
        const dx = before[i] - 10000 * (x + ox)
        const dz = Math.abs(before[i + 2]) - 10000 * z
        if (dx * dx + dy * dy + dz * dz > 70 * 70) continue
        sides.add(Math.sign(before[i + 2]))
        assert.equal(after[i], before[i])
        assert.equal(after[i + 2], before[i + 2])
      }
      assert.equal(sides.size, 2, path.id)
    }
  }
})

test('Heath changes local proportions in both views', () => {
  function spread(points, low, high, radius, axis) {
    let min = Infinity, max = -Infinity
    for (let i = 0; i < points.length; i += 6) {
      const y = before[i + 1] / 10
      if (y < low || y > high || Math.abs(before[i + 2]) > radius * 10) continue
      min = Math.min(min, points[i + axis])
      max = Math.max(max, points[i + axis])
    }
    return (max - min) / 10
  }
  const change = (...region) => spread(after, ...region) - spread(before, ...region)
  assert.ok(change(1330, 1445, 260, 2) < -40) // shoulders
  assert.ok(change(1200, 1300, 160, 2) < -18) // chest
  assert.ok(change(943, 1011, 180, 2) > 25) // pelvis
  assert.ok(change(535, 605, 180, 0) < -6) // thigh profile
  assert.ok(change(180, 315, 150, 0) < -4) // calf profile
})

test('Heath normals follow the inverse lateral stretch', () => {
  // At the midpoint of the 48 mm ramp, dZ/dz = 1 + 10 * 1.5 / 48.
  const fixture = new ArrayBuffer(28)
  new Uint32Array(fixture, 0, 4).set([1, 1, 0, 1])
  new Int16Array(fixture, 16).set([100, 8750, 1500, 7])
  new Int8Array(fixture, 24).set([90, 0, 90, 75])
  const normal = new Int8Array(applyHeathForm(fixture, 'F'), 24)
  assert.ok(Math.abs(normal[0] / normal[2] - 1.3125) < .02)
  assert.equal(normal[1], 0)
})
