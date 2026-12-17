import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createApeStance } from '../src/worlds/crumb-ape-reach.js'
import { createApeHold } from '../src/worlds/crumb-ape-hold.js'
import { trialBody } from '../scripts/ape-fit.mjs'
import { stopTrial } from '../scripts/ape-stop.mjs'

test('asking for a grip preserves the moving body, its clock, contacts and activations', () => {
  const stance = createApeStance({ base: trialBody('roots'), mode: 'stance' })
  const { sim, wb } = stance
  sim.settle(3)
  for (let i = 0; i < 72; i++) sim.step(1 / 72, { speed: 1.5 })
  sim.solve.stance = sim.solve.swing = false
  const snapshot = () => ({
    t: sim.time, trunk: { ...sim.trunk },
    limbs: sim.limbs.map(l => [l.phase, l.contact?.slice(), l.end.slice(), l.force.slice()]),
    joints: sim.joints.map(j => [j.angle, j.rate]),
    muscles: sim.muscles.map(m => [m.a, m.u, m.force]),
  })
  const before = snapshot()
  const held = createApeHold({ point: [0.27, 0.8, 0.88], side: 1, hz: 72, mass: 35.5 }, stance)
  assert.equal(held.sim, sim)
  assert.equal(held.wb, wb)
  assert.deepEqual(snapshot(), before)
  held.tick()
  assert.ok(Math.abs(sim.time - before.t - 1 / 72) < 1e-9)
})

test('after a stop the hand can drift under load despite three supports and an intact grip', () => {
  const options = { method: 'short', side: 1, hz: 72 }
  const held = stopTrial({ ...options, phase: 0 })
  const missed = stopTrial({ ...options, phase: 0.25 })
  assert.ok(held.ok && held.trial.held && held.ready)
  assert.ok(held.trial.landingTime > 0.29 && held.trial.landingTime < 0.4)
  assert.ok(!missed.ok && missed.ready && !missed.firstLoss)
  assert.ok(missed.trial.held && missed.trial.initialPad <= 0.025)
  assert.ok(missed.trial.peakPad > 0.05 && !missed.trial.pass)
  for (const r of [held, missed]) {
    assert.equal(r.walk.steps, 720 * 8.75 + r.extra * 10)
    assert.ok(r.stable >= 72 && r.comSpeed < 0.08 && !r.transfer.low)
    assert.equal(r.trial.phases.reach.steps, 2160)
    assert.equal(r.trial.phases.release.steps, 720)
  }
})

test('the braking record separates readiness, grip and support at held-out speeds', () => {
  const rows = JSON.parse(readFileSync(new URL('../docs/studies/05-figures/ape-stop.json', import.meta.url)))
  assert.equal(rows.length, 216)
  for (const top of [1.1, 1.5, 1.9]) for (const hz of [60, 72, 90]) for (const side of [1, -1]) {
    const subset = rows.filter(r => r.top === top && r.trial.hz === hz && r.trial.side === side)
    for (const method of top === 1.5 ? ['height', 'fixed', 'gate', 'press', 'short'] : ['fixed', 'short']) {
      const group = subset.filter(r => r.method === method)
      const offset = top === 1.5 ? 0 : 0.125
      assert.deepEqual(group.map(r => r.phase), [0, 0.25, 0.5, 0.75].map(phase => phase + offset))
      for (const r of group) {
        assert.equal(r.ready, r.stable >= 72 && r.comSpeed < 0.08)
        assert.equal(r.ok, r.ready && !r.transfer.low && r.trial.pass)
        assert.ok(Math.abs(r.delay * 720 - r.transfer.steps) < 0.00001)
        if (r.ok) assert.ok(!r.firstLoss && r.trial.held && r.trial.releaseError === 0)
      }
    }
  }
})
