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

test('the moving-camera comparison keeps the actor, cameras, field pipeline and control populations fixed', () => {
  const base = '../docs/studies/02-metal/distance/gaps/'
  const run = tag => JSON.parse(readFileSync(new URL(base + tag + '.json', import.meta.url)))
  for (const pipeline of ['pan', 'half']) for (const view of ['default', 'oblique']) {
    const control = run(pipeline + '-original-' + view)
    const trial = run(pipeline + '-plane-' + view)
    assert.equal(control.setup.halfFields, pipeline === 'half')
    assert.equal(control.setup.fieldMode, pipeline === 'half' ? 'portable' : 'standard')
    assert.deepEqual(control.shot, trial.shot)
    assert.deepEqual(control.setup, trial.setup)
    assert.equal(control.frames.length, 2)
    for (const [i, a] of control.frames.entries()) {
      const b = trial.frames[i]
      assert.equal(a.pixels, b.pixels)
      assert.equal(a.outerPair.stable, b.outerPair.stable)
      for (const r of [a, b]) {
        assert.equal(r.frames.length, 9)
        for (const [j, f] of r.frames.entries()) {
          assert.equal(f.eye, j / 4 - 1)
          assert.equal(f.progress, 0.5)
          assert.equal(f.common, a.frames[j].common)
          assert.equal(f.adjacent?.stable, a.frames[j].adjacent?.stable)
          assert.ok(f.common && f.missing <= f.common)
        }
        for (const k of ['stable', 'changed'])
          assert.equal(r.adjacentPairs[k], r.frames.slice(1).reduce((s, f) => s + f.adjacent[k], 0))
      }
    }
  }
})
