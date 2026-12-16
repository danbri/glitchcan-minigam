import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { reachTrial } from '../scripts/ape-reach.mjs'
import { createApeReach } from '../src/worlds/crumb-ape-reach.js'
import { createWholeBody } from '../src/engine/characters/whole-body.js'

const rows = JSON.parse(readFileSync(new URL('../docs/studies/05-figures/ape-reach.json', import.meta.url)))
const passes = r => r.maxGap <= 0.025 && r.lateMargin > 0 && r.bad === 0

test('aim correction closes the middle reach while the other three limbs bear weight', () => {
  const run = mode => reachTrial({ hz: 72, point: [0.36, 0.6, 0.8], side: 1, mode })
  const walking = run('stance'), whole = run('whole'), corrected = run('feedback')
  assert.ok(whole.firstLift < walking.firstLift)
  assert.ok(whole.lateMargin > 0)
  assert.equal(corrected.firstLift, whole.firstLift)
  assert.ok(passes(corrected))
  assert.ok(corrected.maxGap < 0.1 * whole.maxGap)
  assert.equal(corrected.unsupported, 0)
  assert.deepEqual(corrected.trace.at(-1).loaded.slice().sort(), ['foreR', 'hindL', 'hindR'])
})

test('the published reach sweep pairs every controller, hand, frequency and target', () => {
  assert.equal(rows.length, 54)
  for (const hz of [60, 72, 90]) for (const name of ['foreL', 'foreR']) {
    for (const y of [0.35, 0.6, 0.82]) {
      const trials = rows.filter(r => r.hz === hz && r.name === name && r.point[1] === y)
      assert.deepEqual(trials.map(r => r.mode).sort(), ['feedback', 'stance', 'whole'])
      assert.ok(trials.every(r => Math.sign(r.point[0]) === (name === 'foreL' ? 1 : -1)))
      const corrected = trials.find(r => r.mode === 'feedback')
      assert.ok(passes(corrected))
      assert.equal(corrected.support.steps, 3 * 720)
      assert.equal(corrected.support.lostMs, 0)
      assert.ok(Math.abs(corrected.support.lateImpulseNs / (0.5 * 355 * 9.81) - 1) < 0.001)
    }
  }
})

test('the high right reach reproduces the published measurement at 90 Hz', () => {
  const r = rows.find(r => r.mode === 'feedback' && r.hz === 90 && r.name === 'foreR' && r.point[1] === 0.82)
  const measured = reachTrial({ ...r, side: -1 })
  assert.ok(passes(measured))
  assert.equal(measured.support.lostMs, 0)
  assert.ok(measured.support.minMargin > 0)
  for (const key of ['firstLift', 'minMargin', 'lateMargin', 'maxGap', 'meanGap']) {
    assert.ok(Math.abs(measured[key] - r[key]) < 0.00001, key)
  }
})

test('street balance partitions support mass and preserves the additive convention for other rigs', () => {
  const { sim, wb, weight } = createApeReach({ hz: 72, side: 1, point: [0.29, 0.82, 0.94] })
  assert.equal(wb.weight, weight)
  assert.equal(wb.mass, sim.body.trunk.mass)
  assert.throws(() => createWholeBody(sim, { totalMass: 100 }), /totalMass/)
  const additive = createWholeBody(sim)
  assert.ok(Math.abs(additive.mass - 517.42) < 1e-8)
  const c = wb.centreOfMass(), a = additive.centreOfMass()
  for (const [i, key] of ['x', 'y', 'z'].entries()) {
    const extra = (additive.mass - wb.mass) * sim.trunk[key]
    assert.ok(Math.abs(a[i] * additive.mass - c[i] * wb.mass - extra) < 1e-8)
  }
})

test('a small forward shift keeps the supporting hand loaded throughout a high reach', () => {
  const options = { hz: 72, side: -1, point: [-0.29, 0.82, 0.94], mode: 'feedback' }
  const before = reachTrial({ ...options, lean: 0 })
  const after = reachTrial(options)
  assert.ok(before.support.longestMs > 100)
  assert.equal(after.support.lostMs, 0)
  assert.ok(passes(after))
})
