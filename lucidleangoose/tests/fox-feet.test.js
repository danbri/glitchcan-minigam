// The fox's feet stay on the ground (src/worlds/fox-body.js, measured by scripts/fox-slip.mjs): a drawn paw in stance
// moves less than 0.05 of the stride in the world, with one touchdown per stance, at the walk, trot and gallop, for the
// duel fox (size 1) and a pack fox (simulated at size 1 in Froude time, drawn at size 4).
// docs/fox-body-20261216.md section 7; skill: skills/tetrapods/SKILL.md ("The fox").
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stanceSlip } from '../scripts/fox-slip.mjs'
import { foxLanding } from '../scripts/fox-landing.mjs'

for (const size of [1, 4])
  test(`size ${size}: a paw in stance stays planted (walk, trot, gallop)`, () => {
    for (const simSpeed of [0.5, 1.2, 3, 4.5]) {
      const r = stanceSlip({ size, simSpeed, seconds: 4 * Math.sqrt(size) })
      const what = `size ${size}, ${r.speed} m/s (${r.gait}): slip ${r.slip} (max ${r.slipMax}), ${r.touchdowns} touchdowns, ${r.stances} stances`
      assert.ok(r.stances >= 6, what)
      assert.ok(r.slip < 0.05, what)
      assert.ok(r.slipMax < 0.1, what)
      assert.ok(r.touchdowns < 1.2, what)
    }
  })

for (const size of [1, 4]) {
  test(`size ${size}: simulated paws clear the ground and land once at both gallops`, () => {
    for (const simSpeed of [3, 4.5]) {
      const r = stanceSlip({ size, simSpeed, seconds: 4, opts: { plant: false } })
      const what = JSON.stringify(r)
      assert.ok(r.stances >= 24, what)
      assert.ok(r.duty > 0.2 && r.duty < 0.45, what)
      assert.ok(r.slip < 0.05 && r.touchdowns <= 1.05, what)
    }
  })

  test(`size ${size}: simulated and drawn paws hold on a tight curve in either direction`, () => {
    for (const turn of [-0.8, 0.8]) {
      for (const plant of [false, true]) {
        const r = stanceSlip({ size, simSpeed: 0.5, turn, seconds: 4, opts: { plant } })
        const what = JSON.stringify({ plant, ...r })
        assert.ok(r.stances >= 6, what)
        assert.ok(r.slip < 0.05 && r.touchdowns <= 1.1, what)
      }
    }
  })
}

test('pack fox repeat height entries and solver load are measured separately', () => {
  const r = foxLanding({ seed: 3, turn: -0.8, simSpeed: 4.5, plant: false })
  assert.equal(r.worldSpeedMS, 9)
  const right = r.repeats.find(event => event.paw === 'rightForePaw')
  assert.ok(right)
  assert.deepEqual(right.entries.map(entry => entry.frame), [121, 123])
  const [, first, between, second] = right.supportFrames
  assert.ok(first.substeps.concat(between.substeps).every(step => !step.contact && step.normalForceN === 0))
  const loaded = second.substeps.find(step => step.normalImpulseNs > 0)
  assert.equal(loaded?.substep, 9)
  assert.ok(loaded.contact && loaded.normalForceN > 0)
})
