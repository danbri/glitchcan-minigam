import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { scapularGap } from '../scripts/layers/scapular-contact.mjs'
import fit from '../src/engine/characters/muscle-body/scapular-contact.json' with { type: 'json' }

test('the loaded controller and reference SDF use the same bilateral contacts', async () => {
  const { instance: { exports: w } } = await WebAssembly.instantiate(
    readFileSync(new URL('../src/engine/ana/controller.wasm', import.meta.url)), {})
  assert.equal(w.gpu_stand(1, 0, 0), 1)
  assert.ok(w.gpu_pose_begin())
  const model = w.gpu_model()
  const rows = new Float32Array(w.memory.buffer, model + 4*7912, 8)
  assert.deepEqual([...rows], fit.sides.flat(2).map(Math.fround))
  w.gpu_abort()
})

test('rib clearance between fitted angles, with a separate surface on each side', async () => {
  const { gap, margin, count } = await scapularGap()
  assert.equal(margin, fit.margin)
  assert.ok(count > 10000)
  const rad = Math.PI / 180
  for (const [side, rows] of fit.sides.entries()) {
    assert.equal(rows.length, 2)
    assert.ok(gap(side, 0, 0) > margin)
    assert.ok(gap(side, -3*rad, -4*rad) < 0, 'the unguarded return should intersect ribs')
    // Hold the actual SDF out of the runtime. Probe half degrees which
    // were absent from the fit, including the change of active contact.
    for (let i = -7.5; i < 31; i++) {
      const up = i * rad
      const floor = Math.max(...rows.map(([slope, intercept]) => intercept - slope * up))
      assert.ok(floor < 27*rad)
      const clearance = gap(side, Math.max(-10*rad, floor), up)
      assert.ok(clearance > .5 * margin, 'side '+side+', angle '+i+', gap '+clearance)
    }
  }
})
