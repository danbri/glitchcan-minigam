import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { checkStart } from '../scripts/pack-fade.mjs'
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


test('the motion check detects every original flash and accepts both corrected eyes at both thresholds', () => {
  const capture = name => JSON.parse(readFileSync(new URL('../docs/studies/02-metal/distance/fade/' + name + '.json', import.meta.url)))
  for (const prefix of ['', 'film-']) {
    const before = capture(prefix + 'before'), after = capture(prefix + 'after')
    assert.deepEqual(before.setup, after.setup)
    assert.equal(after.frames.length, prefix ? 2 : 8)
    for (const [i, old] of before.frames.entries()) {
      const current = after.frames[i]
      assert.equal(old.name, current.name)
      assert.throws(() => checkStart(old), /changed at zero share/)
      checkStart(current)
      if (prefix) assert.deepEqual(current.trace.filter((f, j) => f.rgba !== old.trace[j].rgba).map(f => f.frame), [0])
    }
  }
})
