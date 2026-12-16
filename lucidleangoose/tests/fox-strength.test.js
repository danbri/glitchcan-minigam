// The fox's limb strength from the gallop's stance moments (fox-body.js foxStrength, GALLOP) and the legs' abduction
// joint (withAbduction): the derivation, and the simulated paws (fox-slip.mjs --sim) and trunk that they fix.
// Record: docs/fox-body-20261216.md, section 8. Skill: skills/tetrapods/SKILL.md, "The fox".
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createFoxBody, foxStrength, GALLOP, RED_FOX, FOX_SOLVE } from '../src/worlds/fox-body.js'
import { measureStance } from '../scripts/stance-contact.mjs'
import { stanceSlip } from '../scripts/fox-slip.mjs'

test('the elbow, knee, carpus and hock strength comes from the gallop: reserve x peak force x lever / moment arm', () => {
  const { fore, hind, table } = foxStrength()
  assert.equal(table.length, 4)
  for (const row of table) {
    // the peak force: pi/2 x (half the pair's share) / duty x the body's weight
    const share = row.joint === 'Elbow' || row.joint === 'Wrist' ? GALLOP.foreShare : 1 - GALLOP.foreShare
    const M = row.peakN / ((Math.PI / 2) * (share / 2 / GALLOP.duty) * 9.81)
    assert.ok(M > 7 && M < 8.5, `the simulated fox's mass ${M.toFixed(2)} kg (trunk 6 kg and the limbs and head)`)
    assert.ok(Math.abs(row.momentNm / (row.peakN * row.lever) - 1) < 0.01, row.joint)
    // (the table's numbers are rounded: within 1 %)
    assert.ok(Math.abs(row.extensorN / ((GALLOP.reserve * row.momentNm) / (row.armMm / 1000)) - 1) < 0.01, row.joint)
    assert.ok(row.bodyWeights > row.before, `${row.joint}: ${row.bodyWeights} body weights, more than the ${row.before} before`)
  }
  assert.deepEqual(RED_FOX.muscle.fore, fore)
  assert.deepEqual(RED_FOX.muscle.hind, hind)
  // the first joints keep their unsourced 16 body weights
  assert.equal(fore[0], 16)
  assert.equal(hind[0], 16)
})

test('the fox legs have an abduction joint; the stronger muscles keep the reflex stiffness they were tuned with', () => {
  const actor = { position: new Vector3(), velocity: new Vector3(), speed: 0, size: 1, yaw: 0, look: 0 }
  const fb = createFoxBody(actor, { seed: 3 })
  for (const l of fb.sim.limbs) {
    assert.ok(l.ab, `${l.name} has an abduction joint`)
    assert.ok(l.ab.lo < 0 && l.ab.hi > 0)
  }
  // every muscle record has a gain (one shape); the elbow's extensor: 12 / its sourced body weights
  assert.ok(fb.sim.muscles.every((m) => typeof m.gain === 'number'))
  const tri = fb.sim.muscles.find((m) => m.name === 'triL')
  assert.ok(Math.abs(tri.gain - 12 / RED_FOX.muscle.fore[1]) < 1e-9)
})

const fox = () => {
  const actor = { position: new Vector3(), velocity: new Vector3(), speed: 0, size: 1, yaw: 0, look: 0 }
  const fb = createFoxBody(actor, { seed: 3, plant: false, solve: FOX_SOLVE })
  fb.sim.fox = fb
  fb.sim.actor = actor
  return fb.sim
}
const run = (sim, dt, v) => {
  sim.actor.speed = v
  sim.fox.step(dt)
}

// (sag 2.2 % after the strength change; 3.2 to 3.6 % since the swing control of 2026-12-16 (FOX_SOLVE touch,
// swingServo, swingDamping), which removed the swing's ringing: docs/fox-body-20261216.md section 9)
test('the gallop at 4.5 m/s holds the trunk up: sag under 4 % of the leg (14 % before)', () => {
  const r = measureStance(fox(), { speed: 4.5, step: run, seconds: 6 })
  assert.ok(r.sag < 0.04, `sag ${r.sag}`)
  assert.ok(r.touchdowns < 1.25, `touchdowns ${r.touchdowns}`)
})

test('the slow trot, straight and turning at 0.8 rad/s: the simulated paws hold (0.06 and 0.23 of the stride before)', () => {
  const straight = stanceSlip({ size: 1, simSpeed: 0.5, opts: { plant: false } })
  assert.ok(straight.slip < 0.05, `straight slip ${straight.slip}`)
  assert.ok(straight.touchdowns <= 1.05, `straight touchdowns ${straight.touchdowns}`)
  const turning = stanceSlip({ size: 1, simSpeed: 0.5, turn: 0.8, opts: { plant: false } })
  assert.ok(turning.slip < 0.15, `turning slip ${turning.slip}`)
  // (1.0 to 1.25 over seeds 1 to 6 with the swing control of 2026-12-16; section 9)
  assert.ok(turning.touchdowns <= 1.3, `turning touchdowns ${turning.touchdowns}`)
})
