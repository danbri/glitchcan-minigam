import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {applyHeathForm} from '../src/engine/characters/heath-forms.js'
import {lateralPaths} from '../src/engine/characters/reflex-lateral.js'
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

test('Heath preserves a 7 mm neighbourhood around all 16 attachments on both sides', () => {
  const anchors = []
  for (const [j, path] of paths.entries()) {
    const [ox, oy] = j < 2 ? [0, 0] : j < 4 ? [0, .88] : kneeOffset
    for (const [k, [x, y]] of [path.from, path.to].entries()) {
      anchors.push([path.id, x + ox, y + oy, path.lateral[2 * k]])
    }
  }
  for (const path of lateralPaths) {
    for (const [x, y, z] of [path.femur, path.pelvis]) {
      anchors.push([path.name, x, y + .88, z])
    }
  }
  assert.equal(anchors.length, 16)
  for (const [id, x, y, z] of anchors) {
    const sides = new Set()
    for (let i = 0; i < before.length; i += 6) {
      const dy = before[i + 1] - 10000 * y
      if (Math.abs(dy) > 70) continue
      const dx = before[i] - 10000 * x
      const dz = Math.abs(before[i + 2]) - 10000 * z
      if (dx * dx + dy * dy + dz * dz > 70 * 70) continue
      sides.add(Math.sign(before[i + 2]))
      assert.equal(after[i], before[i], id)
      assert.equal(after[i + 2], before[i + 2], id)
    }
    assert.equal(sides.size, 2, id)
  }
})

test('Heath outer silhouettes differ in both views and keep the same foot pads', () => {
  const mesh = readFileSync(new URL('../docs/studies/picture-house/heath-envelope.bin', import.meta.url))
  const data = Uint8Array.from(mesh).buffer
  const n = new Uint32Array(data)[1]
  const m = new Int16Array(data, 16, n * 6)
  const f = new Int16Array(applyHeathForm(data, 'F'), 16, n * 6)
  for (let i = 0; i < m.length; i += 6) {
    assert.equal(m[i + 1], f[i + 1])
    if (m[i + 1] <= 800) assert.deepEqual(m.subarray(i, i + 6), f.subarray(i, i + 6))
  }
  // Compare exactly the same vertices before and after the warp. Use a
  // lateral cutoff through the gap between the forearm and the waist.
  function spread(points, low, high, radius, axis) {
    let min = Infinity, max = -Infinity
    for (let i = 0; i < points.length; i += 6) {
      const y = m[i + 1] / 10
      if (y < low || y > high || Math.abs(m[i + 2]) > radius * 10) continue
      min = Math.min(min, points[i + axis])
      max = Math.max(max, points[i + axis])
    }
    return (max - min) / 10
  }
  const change = (...region) => spread(f, ...region) - spread(m, ...region)
  assert.ok(change(1225, 1320, 110, 0) > 4) // chest profile
  assert.ok(change(1330, 1445, 260, 2) < -65) // shoulders
  assert.ok(change(1200, 1300, 158, 2) < -35) // chest
  assert.ok(change(1080, 1120, 158, 2) < -30) // waist
  assert.ok(change(840, 955, 190, 2) > 32) // hips
  assert.ok(change(680, 780, 188, 2) > 22) // upper thigh
  assert.ok(change(1525, 1570, 80, 2) < -14) // jaw
  assert.ok(change(990, 1040, 140, 0) < -12) // abdomen in profile
  assert.ok(change(535, 605, 180, 0) < -8) // thigh in profile
  assert.ok(change(180, 315, 150, 0) < -5) // calf in profile
})

test('Heath normals follow the inverse lateral stretch', () => {
  // At the midpoint of the ribcage ramp, dZ/dz = 1 - 19 * 1.5 / 93.
  const fixture = new ArrayBuffer(28)
  new Uint32Array(fixture, 0, 4).set([1, 1, 0, 1])
  new Int16Array(fixture, 16).set([100, 11600, 955, 7])
  new Int8Array(fixture, 24).set([90, 0, 90, 75])
  const normal = new Int8Array(applyHeathForm(fixture, 'F'), 24)
  assert.ok(Math.abs(normal[0] / normal[2] - (1 - 19 * 1.5 / 93)) < .02)
  assert.equal(normal[1], 0)
})
