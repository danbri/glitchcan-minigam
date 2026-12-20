import assert from 'node:assert/strict'
import {test} from 'node:test'
import {groundAt} from '../src/engine/characters/heath-ground.js'

test('the track rolls along x with little height change between the feet', () => {
  assert.equal(groundAt([0, 0])[0], 0)
  let low = Infinity
  let high = -Infinity
  for (let i = -400; i <= 400; i++) {
    const x = i / 40
    for (const z of [-0.35, -0.15, 0, 0.15, 0.35]) {
      const [height, dx, dz] = groundAt([x, z])
      assert.ok(Math.abs(height) < 0.013)
      assert.ok(Math.abs(dx) < 0.032)
      assert.ok(Math.abs(dz) < 0.003)
      low = Math.min(low, height)
      high = Math.max(high, height)
    }
    assert.ok(Math.abs(groundAt([x, -0.15])[0] - groundAt([x, 0.15])[0]) < 0.001)
  }
  assert.ok(low < -0.008 && high > 0.008)
})

test('the field gains relief to both sides of the track', () => {
  for (const z of [-1.7, 1.7]) {
    const heights = Array.from({length: 201}, (_, index) => groundAt([index / 20, z])[0])
    assert.ok(Math.max(...heights) - Math.min(...heights) > 0.06)
  }
})

test('returned slopes match height differences across the lattice and track boundaries', () => {
  const step = 1e-5
  const xs = [-2 / 0.92, -1 / 1.65, -0.17, 0, 0.29, 1 / 0.92, 2 / 1.65]
  const zs = [-1.62, -1.25, -1 / 1.35, -0.35, -0.22, 0, 0.35, 1 / 1.35, 1.25, 1.81]
  for (const x of xs) {
    for (const z of zs) {
      const [, dx, dz] = groundAt([x, z])
      const left = groundAt([x - step, z])
      const right = groundAt([x + step, z])
      const near = groundAt([x, z - step])
      const far = groundAt([x, z + step])
      assert.ok(Math.abs(dx - (right[0] - left[0]) / (2 * step)) < 1e-6, `x slope at ${x},${z}`)
      assert.ok(Math.abs(dz - (far[0] - near[0]) / (2 * step)) < 1e-6, `z slope at ${x},${z}`)
      assert.ok(Math.abs(right[1] - left[1]) < 0.0001, `x continuity at ${x},${z}`)
      assert.ok(Math.abs(far[2] - near[2]) < 0.0001, `z continuity at ${x},${z}`)
    }
  }
})
