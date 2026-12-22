import assert from 'node:assert/strict'
import test from 'node:test'
import { Pilot, stops } from './pilot.js'
import { floor, ice, gravel } from './world.js'
import { erode, lodMix, melt, safeStride, vault } from './plan.js'

test('emitted JS respects the corridor and the overlap endpoints', () => {
  for (const mouth of [0, 0.25, 0.5, 0.75, 1])
    for (const s of [-1, -0.2, 0, 0.5, 1]) assert.ok(erode(mouth, s, s, s) >= 0.0416 - 1e-12)
  for (const x of [-2, 0, 2])
    for (const y of [2, 5.5, 9])
      for (const z of [-49, -48, -29, -10, 0, 18, 29, 48, 49]) {
        assert.ok(vault(x, y, Math.max(0, Math.abs(z) - 48)) < 0)
        assert.ok(ice(x, y, z) >= 0.0416)
      }
  for (let i = -32; i <= 32; i++) {
    const a = i / 8,
      b = 1.4 - a
    assert.ok(melt(a, b, 2) <= Math.min(a, b))
    assert.ok(safeStride(a, 2) >= 0 && safeStride(a, 2) <= 2)
    assert.ok(lodMix(a, -1, 2) <= lodMix(a + 0.01, -1, 2))
  }
  assert.equal(lodMix(47, 47, 119), 0)
  assert.equal(lodMix(119, 47, 119), 1)
})
test('every preset has headroom, ground clearance and an orthonormal view', () => {
  for (const name of Object.keys(stops)) {
    const p = new Pilot(name)
    assert.ok(p.height > 0.2)
    assert.ok(ice(...p.eye.toArray()) > 0)
    const { fw, rt, up } = p.frame()
    for (const a of [fw, rt, up]) assert.ok(Math.abs(Math.hypot(...a) - 1) < 1e-10)
    for (const [a, b] of [
      [fw, rt],
      [rt, up],
      [up, fw],
    ])
      assert.ok(Math.abs(a.reduce((n, x, i) => n + x * b[i], 0)) < 1e-10)
  }
})
for (const hz of [10, 60])
  test('flyCamera path clears the field at ' + hz + ' Hz', () => {
    const p = new Pilot('arch')
    p.tour()
    const at = new Set()
    let h = Infinity,
      field = Infinity,
      frames = 0
    while (p.run && frames < 90 * hz) {
      at.add(p.destination)
      p.update(1 / hz)
      h = Math.min(h, p.height)
      field = Math.min(field, ice(...p.eye.toArray()))
      frames++
    }
    console.log({ hz, frames, h, field })
    assert.deepEqual([...at], ['rim', 'arch', 'cave', 'exit', 'pebbles'])
    assert.equal(p.run, null)
    assert.ok(h >= 0.2399 && field > 0.35)
    assert.ok(Math.hypot(...p.eye.toArray().map((a, i) => a - stops.pebbles.eye[i])) < 1e-5)
  })
test('manual control can interrupt a paused descent, approach a wall, back out and take off', () => {
  const p = new Pilot('orbit')
  p.tour()
  p.update(0.4)
  const hand = p.eye.clone()
  p.run.pause()
  p.update(0.1)
  assert.ok(p.eye.distanceTo(hand) < 1e-7)
  p.fly(0, 1, 0, 0.01)
  assert.equal(p.run, null)
  p.eye.set(0, 5, 11)
  p.target.set(20, 5, 11)
  for (let i = 0; i < 90; i++) {
    p.fly(1, 0, 0, 0.1, 4)
    assert.ok(ice(...p.eye.toArray()) > 0.34)
  }
  const x = p.eye.x
  assert.ok(x >= 5 && x <= 11)
  p.fly(-1, 0, 0, 0.1)
  assert.ok(p.eye.x < x - 0.15)
  p.jump('pebbles')
  for (let i = 0; i < 10; i++) p.fly(0, 0, -1, 0.1)
  assert.ok(p.height >= 0.08 && p.height < 0.09)
  p.fly(0, 0, 1, 0.1)
  assert.ok(p.height > 0.18)
})
test('the flight probes the rendered floor under every stone centre', () => {
  let count = 0
  for (const { data } of gravel()) {
    for (let i = 0; i < data.length; i += 6) {
      const [x, y, z, r] = data.subarray(i, i + 4)
      assert.ok(Math.abs(y - floor(x, z) - 0.16 * r) < 0.0001)
      count++
    }
  }
  assert.ok(count > 25000)
})
