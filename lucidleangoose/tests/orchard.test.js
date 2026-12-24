import { test } from 'node:test'
import assert from 'node:assert/strict'
import { harvest, crop, grasp } from '../src/engine/orchard.js'
import { inside } from '../src/engine/fruit-contact.js'

test('Only settled fruit scores, and the carrying hand follows the solved joint angles', () => {
  const h = harvest()
  let peak = 0,
    carried = 0
  for (let i = 0; i < 900; i++) {
    h.advance(1 / 60)
    const apple = h.fruit.find((f) => f.state === 'held')
    if (apple) {
      carried++
      const p = grasp(h.drive.q)
      assert.deepEqual(h.hand, p)
      const gap = Math.hypot(...p.map((v, i) => v - apple.p[i]))
      peak = Math.max(peak, gap)
      assert.ok(gap <= 0.013)
    }
    assert.ok(h.count <= h.fruit.filter((f) => f.state === 'free' && inside(f.p)).length)
  }
  assert.ok(carried > 180 && peak > 0)
  assert.equal(h.count, 6)
  assert.equal(h.events.filter((e) => e.phase === 'open').length, 6)
  assert.ok(h.drive.work > 0)
  assert.ok(h.events.at(-1).time < 15)
})
test('Variable branch positions and sway at the same fixed shoulder', () => {
  for (let j = 0; j < 5; j++) {
    const h = harvest({
      branches: crop.map((b, i) => b.map((x, k) => x + 0.021 * Math.sin(j * 2 + i * 3 + k * 1.3))),
      breeze: j,
    })
    h.advance(18)
    assert.equal(h.count, 6)
    assert.equal(h.phase, 'rest')
  }
})
test('Disabling the muscles or moving the fruit out of reach prevents harvest', () => {
  for (const opts of [{ strength: 0 }, { branches: [[1.15, 1.4, 0.25]] }]) {
    const h = harvest(opts)
    h.advance(20)
    assert.equal(h.count, 0)
    assert.ok(h.fruit.every((f) => f.state === 'tree'))
    assert.ok(h.drive.q.every(Number.isFinite))
  }
})
test('The length of a display frame does not drive the simulated arm', () => {
  const a = harvest(),
    b = harvest()
  for (let i = 0; i < 120; i++) a.advance(0.1)
  for (let i = 0; i < 720; i++) b.advance(1 / 60)
  assert.deepEqual(a.drive.q, b.drive.q)
  assert.deepEqual(a.events, b.events)
})

test('Both fruit meshes have a dimple at the stem and rest at the contact height', async () => {
  const { applePoint } = await import('../src/engine/apple.js')
  for (const sign of [-1, 1]) {
    assert.ok(applePoint(0, sign, 0)[1] * sign < 0.9)
    const y = sign * 0.86
    assert.equal(applePoint(0, y, Math.sqrt(1 - y * y))[1], sign)
    for (let i = 0; i <= 1000; i++) {
      const q = i / 1000
      assert.ok(Math.abs(applePoint(0, sign * q, Math.sqrt(1 - q * q))[1]) <= 1)
    }
  }
})
