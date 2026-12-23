import assert from 'node:assert/strict'
import test from 'node:test'
import { blocks, outsideFirst } from '../src/engine/ana/hair-order.js'

test('strands: each block keeps its strands and goes from outside to inside', () => {
  const N = 1000, C = 10, P = 17, rest = new Float32Array(3 * P * C), clumps = new Float32Array(16 * C), a = new Float32Array(4 * N), b = new Uint8Array(8 * N)
  for (let c = 0; c < C; c++) { for (let k = 0; k < P; k++) rest[3 * (P * c + k)] = 0.1 + 0.01 * c; clumps[16 * c + 4] = c; clumps[16 * c + 8] = 1 }
  for (let i = 0; i < N; i++) { a.set([i, 0, 0, (i * 7) % C], 4 * i); b[8 * i] = i % 256 }
  const r = outsideFirst({ N, C, centre: [0, 0, 0], rest, clumps, a, b }, P)
  let from = 0
  for (const to of blocks(N, [0.75, 0.4, 0.1])) {
    const ids = Array.from(r.order.subarray(from, to))
    assert.deepEqual([...ids].sort((p, q) => p - q), Array.from({ length: to - from }, (_, k) => from + k))
    for (let k = from + 1; k < to; k++) assert.ok(r.a[4 * k + 3] <= r.a[4 * k - 1])
    from = to
  }
  r.order.forEach((i, k) => { assert.equal(r.a[4 * k], i); assert.equal(r.b[8 * k], i % 256) })
})
