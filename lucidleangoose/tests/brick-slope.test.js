import test from 'node:test'
import assert from 'node:assert/strict'
import { brickSlopes } from '../src/engine/characters/brick-slope.js'

// Two bricks side by side in x, a distance that is not straight: 0.5 x² + 2 y - 3 z in voxels.
const f = (x, y, z) => 0.5 * x * x + 2 * y - 3 * z, brick = (from) => Int8Array.from({ length: 729 }, (_, v) => Math.round(f(from + (v % 9), Math.floor(v / 9) % 9, Math.floor(v / 81)) - 60))
const corner = (x, y, z) => x + 3 * (y + 2 * z), cellAt = (x) => Array.from({ length: 8 }, (_, k) => corner(x + (k & 1), (k >> 1) & 1, k >> 2)), cell = Uint32Array.from([...cellAt(0), ...cellAt(1)]), bricks = new Int8Array(1458); bricks.set(brick(0)); bricks.set(brick(8), 729)

test('the slope is the same on both sides of a shared face', () => {
  const s = brickSlopes({ cell, bricks })
  for (let y = 0; y < 9; y++) for (let z = 0; z < 9; z++) for (const a of s) assert.equal(a[8 + 9 * y + 81 * z], a[729 + 9 * y + 81 * z])
  assert.ok(Math.abs(s[0][8 + 9 * 4 + 81 * 4] - 16) <= 1); assert.equal(s[1][4 + 9 * 4 + 81 * 4], 4); assert.equal(s[2][4 + 9 * 4 + 81 * 4], -6)
})
test('bricks of two groups are not neighbours', () => {
  const s = brickSlopes({ cell, bricks, parts: [0, 1] }), at = 8 + 9 * 4 + 81 * 4, d = brick(0); assert.equal(s[0][at], 2 * (d[at] - d[at - 1]))
})
