// The near people on the stance contact (person-body.js PERSON_SOLVE on anatomy.js body.contact.solve): the legs
// carry the body, a held foot stays on its world point (also in a turn: the anchor turns with the frame), one
// touchdown a stance, no falls. Numbers: scripts/person-body-measure.mjs measureContact; record
// docs/ground-contact-20261216.md, section 8; skill goose-crowds, "The near people on the body engine".
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bodyParams, cycleLength, J, JOINT_COUNT, poseInto } from '../src/engine/characters/gait.js'
import { createPersonBody } from '../src/engine/characters/person-body.js'
import { measureContact } from '../scripts/person-body-measure.mjs'

test('a walking person stands on its legs: the feet hold, one touchdown a stance, the legs carry the weight', () => {
  // 2026-12-16 (second pass): slip 1.6 to 2.3 mm to 0.9 of the stance, 1.0 touchdowns, weight 0.99 to 1.0
  for (const [seed, age] of [[11, 35], [8, 14], [10, 35]])
    for (const turn of [0, 0.6]) {
      const r = measureContact(bodyParams(seed, { age }), { seconds: 4, turn })
      const w = `(seed ${seed}, turn ${turn})`
      assert.ok(r.contacts, 'the people use the stance contact ' + w)
      assert.ok(r.slipP50 < 0.012, `held foot slip, median ${r.slipP50} m ${w}`)
      assert.ok(r.touchdowns <= 1.1, `touchdowns a stance ${r.touchdowns} ${w}`)
      assert.ok(Math.abs(r.weight - 1) < 0.05, `the legs carry ${r.weight} of the weight ${w}`)
      assert.ok(Math.abs(r.sag) < 0.03, `pelvis against the planner ${r.sag} m ${w}`)
    }
})

test('turning on the spot: a standing person turns about its feet, which stay on their world points', () => {
  const b = bodyParams(11, { age: 35 })
  const pb = createPersonBody(b)
  const pose = new Float32Array(JOINT_COUNT * 3)
  const dt = 1 / 60
  let h = 0
  const legs = ['hindL', 'hindR'].map((n) => pb.sim.limb(n))
  const world = (l) => {
    const lx = l.end[0] + pose[J.pelvis * 3], lz = l.end[2] + pose[J.pelvis * 3 + 2]
    return [lx * Math.cos(h) + lz * Math.sin(h), -lx * Math.sin(h) + lz * Math.cos(h)]
  }
  let first = null, worst = 0
  for (let f = 0; f < 150; f++) {
    // stand 1 s, then turn at 0.5 rad/s for 1.5 s (the root at the origin, as the crowd turns a standing person)
    if (f >= 60) h += 0.5 * dt
    poseInto(pose, b, { phase: 0, speed: 0, walk: 0, t: f * dt })
    pb.update(pose, { dt, x: 0, z: 0, heading: h, phase: 0, speed: 0, walk: 0 })
    if (f === 59) first = legs.map(world)
    if (f > 59)
      legs.forEach((l, i) => {
        assert.ok(l.contact, 'standing feet stay down')
        const [x, z] = world(l)
        worst = Math.max(worst, Math.hypot(x - first[i][0], z - first[i][1]))
      })
  }
  // 2026-12-16: 0.0 mm; before the anchor turned with the frame a held foot was carried round with the body
  assert.ok(worst < 0.01, `feet moved ${worst.toFixed(4)} m in the world while the body turned 0.75 rad`)
})

test('fast walks: long steps stay upright with little support from the catch', () => {
  for (const [seed, age, ratio, hz] of [[4, 35, 1.2, 60], [3, 25, 1.4, 60], [11, 35, 1.4, 72], [8, 14, 1.4, 90]]) {
    const b = bodyParams(seed, { age })
    const r = measureContact(b, { seconds: 4, warm: 1, speed: ratio * b.pace, dt: 1 / hz })
    const what = `seed ${seed}, ${ratio} of pace, ${hz} Hz`
    assert.equal(r.falls, 0, what)
    assert.ok(r.assist < 0.035, `${what}: catch carried ${r.assist} of weight`)
    assert.ok(r.slipP50 < 0.01, `${what}: slip ${r.slipP50} m`)
  }
})

test('short swings and long steps keep the toes steady while the heel rises', () => {
  for (const [seed, age, hz] of [[5, 9, 72], [5, 9, 90], [4, 35, 60], [11, 35, 72]]) {
    const b = bodyParams(seed, { age })
    const r = measureContact(b, { seconds: 4, warm: 1, speed: 1.4 * b.pace, dt: 1 / hz, roll: true })
    const what = `seed ${seed}, ${hz} Hz`
    assert.equal(r.falls, 0, what)
    assert.ok(r.slipP50 < 0.05, `${what}: held sole slip ${r.slipP50} m`)
    assert.ok(r.toeP95 < 0.02, `${what}: toe slide ${r.toeP95} m`)
    assert.ok(r.heelP50 > 0.05 * b.leg, `${what}: heel height ${r.heelP50} m`)
  }
})

test('no falls: varied walkers, speeds and turns stay on their feet; the catch carries little', () => {
  const ages = [9, 14, 25, 35, 50, 72, 80]
  let falls = 0, assist = 0, n = 0
  for (let seed = 1; seed <= 7; seed++) {
    const b = bodyParams(seed, { age: ages[seed - 1] })
    const pb = createPersonBody(b)
    const pose = new Float32Array(JOINT_COUNT * 3)
    const v = b.pace * (0.8 + 0.1 * (seed % 5)), turn = seed % 2 ? 0.5 : 0, dt = 1 / 60
    let phase = b.phase0, x = 0, z = 0, h = 0
    for (let f = 0; f < 60 * 5; f++) {
      h += turn * dt
      x += Math.sin(h) * v * dt
      z += Math.cos(h) * v * dt
      phase += (v * dt) / cycleLength(b, v)
      poseInto(pose, b, { phase, speed: v, walk: 1, t: f * dt })
      pb.update(pose, { dt, x, z, heading: h, phase, speed: v })
      assert.ok(pose.every(Number.isFinite), 'finite pose')
    }
    falls += pb.falls
    assist += pb.assist
    n++
  }
  // 2026-12-16: no falls; the catch's mean share of the weight 2.2 % (seed 4 at 1.2 of its pace 12.8 %, five walkers
  // 0). Faster walks (1.4 of the pace) still fall now and then: docs/ground-contact-20261216.md, section 8
  assert.equal(falls, 0, 'falls')
  assert.ok(assist / n < 0.03, `the catch carried ${(assist / n).toFixed(4)} of the weight`)
})

test('fast landings keep the ankle stable between display frames', () => {
  for (const [seed, age, hz] of [[34, 35, 60], [5, 9, 90]]) {
    const b = bodyParams(seed, { age })
    const run = { seconds: 4, warm: 1, speed: b.pace * 1.4, dt: 1 / hz, roll: true }
    const { loads, ...r } = measureContact(b, { ...run, loads: true })
    assert.deepEqual(r, measureContact(b, run), 'observing the solver must preserve the walk')
    assert.equal(r.falls, 0)
    assert.equal(loads.reversals, 0)
    assert.ok(loads.peakRate > 0 && loads.peakRate < 80, `seed ${seed}, ankle ${loads.peakRate} rad/s`)
    assert.ok(loads.peakLoad > 1 && loads.peakLoad < 8, `seed ${seed}, peak load ${loads.peakLoad} BW`)
    assert.ok(r.slipP50 < 0.01 && r.toeP95 < 0.02, `seed ${seed}, slip ${r.slipP50}, toe ${r.toeP95}`)
    if (seed === 5) assert.equal(r.touchdowns, 1)
  }
})
