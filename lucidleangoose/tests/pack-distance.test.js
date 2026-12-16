import test from 'node:test'
import assert from 'node:assert/strict'
import { compareMasks, measurePack, silhouette } from '../scripts/pack-distance.mjs'

test('Pack measurement uses pixel centres, sRGB decoding and every changed pixel', () => {
  const mixed = measurePack([[0, 255, 0, 0], [7, 255, 255, 255]], 4)
  assert.deepEqual(mixed, { area: 2, red: 1, cx: 2, cy: 1, yMean: 0.6063 })
  assert.equal(measurePack([[17, 128, 128, 128]], 10).yMean, 0.2159)
  assert.throws(() => measurePack([], 10), /Empty/)
})

test('Pack overlap is per pixel and motion is signed in screen axes', () => {
  const a = { cx: 10.5, cy: 9.5 }, b = { cx: 9.5, cy: 10.5 }
  assert.deepEqual(compareMasks(a, b, [1, 2, 3], [2, 3, 4]), { intersection: 2, iou: 0.5, dx: -1, dy: 1 })
  assert.equal(compareMasks(a, a, [1, 2], [1, 2]).iou, 1)
  assert.equal(compareMasks(a, b, [1], [2]).iou, 0)
})

test('Silhouette flags full-width background inside the occupied row range', () => {
  assert.deepEqual(silhouette([21, 22, 70, 55, 49], 10), { first: 2, last: 7, gaps: [3, 6] })
  assert.deepEqual(silhouette([4, 5, 9, 10], 5).gaps, [])
  assert.throws(() => silhouette([], 10), /Empty/)
})
