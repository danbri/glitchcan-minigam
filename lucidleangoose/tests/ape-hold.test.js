import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createPointGrip } from '../src/engine/characters/point-grip.js'
import { holdTrial } from '../scripts/ape-hold.mjs'
import { postureTrial } from '../scripts/ape-posture.mjs'
import { highPosture } from '../src/worlds/crumb-ape-hold.js'

const target = [0.36, 0.6, 0.91]
const h = 1 / 720
const hand = () => ({ position: target.slice(), velocity: [0.9, 0.75, 0.03], force: [0, 0, 0], inverseMassBound: () => 1.6 })

test('grip exchanges equal impulses, limits force and releases with the solved velocity', () => {
  const p = createPointGrip({ target, mass: 3.55, maxForce: 60 })
  const load = hand()
  p.close(load.position)
  const before = p.position.slice()
  p.step(load, h)
  assert.equal(p.state, 'held')
  assert.equal(p.limited, true)
  assert.ok(Math.abs(Math.hypot(...load.force) - 60) < 1e-8)
  for (let k = 0; k < 3; k++) {
    const dp = p.mass * (p.velocity[k] + (k === 1 ? h * 9.81 : 0))
    assert.ok(Math.abs(dp + h * load.force[k]) < 1e-9)
    assert.ok(Math.abs(p.position[k] - before[k] - p.velocity[k] * h) < 1e-9)
  }
  const coasting = p.velocity.slice()
  assert.ok(Math.abs(coasting[0]) > 0.01)
  p.open()
  load.position[0] += 1
  p.step(load, h)
  assert.equal(p.state, 'released')
  assert.deepEqual(load.force, [0, 0, 0])
  assert.deepEqual(p.velocity, [coasting[0], coasting[1] - 9.81 * h, coasting[2]])
  for (let i = 0; i < 720 && p.state !== 'landed'; i++) p.step(load, h)
  assert.equal(p.state, 'landed')
  assert.ok(p.floorImpulse > 0)
  assert.equal(p.position[1], p.radius)
})

test('an out-of-range hand misses, and a broken grip stops applying force', () => {
  for (const missed of [true, false]) {
    const p = createPointGrip({ target, mass: 17.75 })
    const load = hand()
    if (missed) load.position[0] += 0.026
    p.close(load.position)
    assert.equal(p.state, missed ? 'missed' : 'held')
    p.step(load, h)
    load.position[1] += 0.12
    p.step(load, h)
    assert.equal(p.state, missed ? 'missed' : 'slipped')
    assert.deepEqual(load.force, [0, 0, 0])
    assert.ok(p.velocity[1] < 0)
  }
})

test('the farther load increases shoulder torque, passes weight to the ground and leaves cleanly', () => {
  const run = z => holdTrial({ hz: 72, mass: 35.5, side: 1, point: [0.36, 0.6, z] })
  const near = run(0.74), far = run(0.91)
  for (const r of [near, far]) {
    assert.equal(r.steps, 2160)
    assert.ok(r.held && !r.limited && !r.bad)
    assert.ok(r.peakPad < 0.025 && r.minMargin > 0.03)
    assert.ok(Math.abs(r.momentumError) < 1e-6)
    assert.ok(Math.abs(r.lateGroundN - 390.5 * 9.81) < 3)
    assert.ok(Math.abs(r.lateForce - 35.5 * 9.81) < 3)
    assert.ok(r.lateOtherN > r.initialOther + 350)
    assert.ok(r.releaseError !== null && r.releaseError < 1e-8)
    assert.ok(r.landingTime > 0.24 && r.landingTime < 0.29)
    assert.ok(r.recovery < 0.002)
  }
  assert.ok(Math.abs(far.shoulder) - Math.abs(near.shoulder) > 50)
  assert.ok(far.pitch - near.pitch > 50)
})

test('the published hold sweep covers both hands, control rates, distances and empty trials', () => {
  const records = JSON.parse(readFileSync(new URL('../docs/studies/05-figures/ape-hold.json', import.meta.url)))
  const standard = records.filter(r => r.series === 'hold')
  assert.equal(standard.length, 48)
  for (const hz of [60, 72, 90]) for (const side of [-1, 1]) for (const z of [0.74, 0.91]) {
    const set = standard.filter(r => r.hz === hz && r.side === side && r.point[2] === z)
    assert.deepEqual(set.map(r => r.mass), [0, 3.55, 17.75, 35.5])
    for (const r of set) {
      assert.ok(r.held && r.bad === 0 && r.limited === 0 && r.peakPad < 0.025)
      assert.ok(Math.abs(r.lateGroundN - (355 + r.mass) * 9.81) < 3)
      assert.equal(r.releaseError, r.mass ? 0 : null)
    }
  }
})

test('the high reach keeps three supports through transfer and release with the smaller shift', () => {
  const target = { point: [0.27, 0.8, 0.88], hz: 72, side: 1, mass: 35.5 }
  const folded = postureTrial(target)
  const back = postureTrial({ ...target, posture: { ...highPosture, back: 0.08, pitch: 0 } })
  const lower = postureTrial({ ...target, posture: highPosture })
  assert.ok(folded.held && !folded.pass && folded.latePad > 0.05)
  assert.ok(back.held && back.bad === 0 && back.peakPad < 0.025)
  assert.ok(!back.pass && back.phases.reach.bad > 0 && back.phases.release.bad > 0)
  assert.ok(lower.pass && lower.latePad < 0.003)
  assert.ok(lower.transfer.z < folded.transfer.z - 0.04)
  assert.ok(lower.transfer.pitch > folded.transfer.pitch)
  assert.ok(lower.peak < 500 && !lower.limited)
})

test('the stance comparison preserves both the useful adjustment and its limits', () => {
  const file = new URL('../docs/studies/05-figures/ape-posture.json', import.meta.url)
  const { postures, rows } = JSON.parse(readFileSync(file))
  assert.deepEqual(postures.lower, highPosture)
  assert.equal(rows.length, 120)
  const high = rows.filter(r => r.point[1] === 0.8 && r.point[2] === 0.88)
  for (const hz of [60, 72, 90]) for (const side of [-1, 1]) {
    const group = high.filter(r => r.side === side && r.hz === hz)
    assert.equal(group.length, 4)
    const adjusted = group.find(r => r.series === 'lower')
    assert.ok(adjusted.pass && adjusted.peakPad < 0.025 && adjusted.latePad < 0.002)
    assert.ok(adjusted.minMargin > 0.08 && adjusted.releaseError === 0)
    assert.equal(adjusted.phases.reach.steps, 2160)
    assert.equal(adjusted.phases.release.steps, 720)
    for (const phase of Object.values(adjusted.phases)) {
      assert.ok(phase.free > 0 && phase.bad === 0 && phase.minMargin > 0)
    }
    assert.ok(!group.find(r => r.series === 'neutral').pass)
  }
  const far = rows.filter(r => r.point[2] === 0.91)
  assert.ok(far.some(r => r.series === 'lower' && r.phases.reach.bad > 0))
  assert.ok(far.filter(r => r.series === 'neutral').every(r => r.pass))
})
