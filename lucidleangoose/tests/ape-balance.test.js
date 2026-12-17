import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { trialBody } from '../scripts/ape-fit.mjs'
import { balanceTrial } from '../scripts/ape-balance.mjs'
import { withAbduction } from '../src/engine/characters/whole-body.js'
import { createCrumbleC } from '../src/worlds/crumble-c-body.js'
import { apeGroundPose } from '../src/worlds/crumb-ape-reach.js'

test('a grounded start uses the actual pad, preserves neutral gait and starts with zero impulse', () => {
  for (const mode of ['roots', 'current']) {
    const body = withAbduction(trialBody(mode))
    const holds = {}
    for (const l of body.limbs) holds[l.name] = [l.side * (l.fore ? 0.366 : 0.221), 0, l.fore ? 0.45 : -0.26]
    const original = structuredClone(body)
    const groundPose = apeGroundPose(body, holds)
    const posed = createCrumbleC({ body, groundPose, settle: 0 })
    const control = createCrumbleC({ body, settle: 0 })
    assert.deepEqual(body, original)
    for (const l of posed.limbs) {
      const [x, , z] = holds[l.name]
      assert.deepEqual(l.neutral, control.limb(l.name).neutral)
      assert.deepEqual(l.force, [0, 0, 0])
      assert.deepEqual(l.contact, [l.end[0], l.end[2]])
      assert.ok(Math.hypot(l.end[0] - x, l.end[2] - z) < 0.001)
      assert.ok(l.radius - l.end[1] > 0 && l.radius - l.end[1] < 0.003)
    }
    posed.step(1 / 720, { free: true })
    for (const l of posed.limbs) {
      assert.ok(l.force[1] > 0)
      assert.deepEqual(l.endV, [0, 0, 0])
    }
    for (const invalid of [{ foreL1: 40 }, { foreL1: NaN }, { missing: 0 }, { constructor: 0 }]) {
      assert.throws(() => createCrumbleC({ body, groundPose: invalid, settle: 0 }), RangeError)
    }
  }
})

test('the same high hold loses pressure with a 90 Hz start and keeps it with a grounded start', () => {
  const a = { hz: 90, side: 1, trace: true }
  const before = balanceTrial({ ...a, method: 'original' })
  const after = balanceTrial({ ...a, method: 'grounded' })
  assert.ok(!before.pass && before.missing === 0 && before.low > 0 && before.zero > 0)
  assert.ok(before.minTriangle > 0 && before.minShare > 0.25 && before.minMargin < 0)
  assert.ok(after.pass && after.low === 0 && after.minN > 0.01 * 355 * 9.81)
  assert.ok(after.peakPad < 0.025 && after.releaseError < 1e-8)
  for (const row of [before, after]) {
    assert.equal(row.samples, 5040)
    assert.equal(row.force.length, 420)
    assert.equal(row.low, row.phases.reach.bad + row.bad + row.phases.release.bad)
  }
})

test('the published comparison crosses settle and reach rates on both sides', () => {
  const { rows, high, other } = JSON.parse(readFileSync(new URL('../docs/studies/05-figures/ape-balance.json', import.meta.url)))
  const at = (r, [x, y, z]) => r.point[0] === x * r.side && r.point[1] === y && r.point[2] === z
  assert.equal(rows.length, 204)
  for (const side of [1, -1]) for (const hz of [60, 72, 90]) {
    const group = rows.filter(r => r.side === side && r.hz === hz)
    const control = group.filter(r => at(r, high))
    for (const settleHz of [60, 72, 90]) {
      for (const method of ['original', 'short', 'grounded']) {
        const r = control.find(r => r.method === method && r.settleHz === settleHz)
        assert.equal(r.pass, method !== 'original' || settleHz !== 90)
        assert.equal(!!r.force, settleHz === hz)
        assert.equal(r.samples, 5040)
        assert.equal(r.mass, 35.5)
      }
    }
    assert.equal(control.find(r => r.method === 'pressure').pass, false)
    for (const target of other) {
      const set = group.filter(r => at(r, target))
      assert.deepEqual(set.map(r => r.method), ['original', 'short', 'grounded'])
      assert.ok(set[2].pass && set[2].low === 0 && set[2].peakPad < 0.025)
    }
  }
})
