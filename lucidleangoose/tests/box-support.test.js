import test from 'node:test'
import assert from 'node:assert/strict'
import { boxSupport } from '../src/engine/characters/box-support.js'
import { testWeightField } from '../scripts/fields/test-weight.mjs'

const boxes = testWeightField().root.children.map(box => ({ center: box.transform.translate, half: box.params.size }))
const support = boxSupport(boxes)
const signs = [-1, 1]

function multiply([x, y, z, w], [a, b, c, d]) {
  return [
    w * a + x * d + y * c - z * b,
    w * b - x * c + y * d + z * a,
    w * c + x * b - y * a + z * d,
    w * d - x * a - y * b - z * c
  ]
}

function cornerSupport(q) {
  const inverse = [-q[0], -q[1], -q[2], q[3]]
  let lowest = Infinity
  for (const { center, half } of boxes) {
    for (const x of signs) for (const y of signs) for (const z of signs) {
      const corner = [center[0] + x * half[0], center[1] + y * half[1], center[2] + z * half[2], 0]
      const rotated = multiply(multiply(q, corner), inverse)
      lowest = Math.min(lowest, rotated[1])
    }
  }
  return -lowest
}

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} vs ${expected}`)
}

function unit(q) {
  const length = Math.hypot(...q)
  return q.map(v => v / length)
}

test('the calibration weight rests on its base upright and its handle upside down', () => {
  for (const [q, distance] of [[[0, 0, 0, 1], 0.08], [[1, 0, 0, 0], 0.176]]) {
    near(support(q), distance)
    near(support(q), cornerSupport(q))
  }
})

test('oblique and seeded random rotations match independent corner enumeration', () => {
  const oblique = unit([1, -2, 3, 4])
  near(support(oblique), cornerSupport(oblique))

  let seed = 12345
  function randomComponent() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 0x80000000 - 1
  }
  for (let i = 0; i < 64; i++) {
    const q = unit(Array.from({ length: 4 }, randomComponent))
    near(support(q), cornerSupport(q))
  }
})
