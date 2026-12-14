import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createSparring } from '../src/worlds/spar-physics.js'

const h = 1 / 120
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`)
const gap = (a, b) => Math.hypot(b.position.x - a.position.x, b.position.z - a.position.z)

test('six, sixty and ninety rendered frames per second yield identical bouts', () => {
  function run(rate) {
    const sim = createSparring()
    for (let i = 0; i < rate * 12; i++) sim.step(1 / rate)
    return sim.actors.map(({ dt, ...actor }) => actor)
  }
  const slow = run(6)
  close(slow[0].time, 12)
  assert.deepEqual(run(60), slow)
  assert.deepEqual(run(90), slow)
})

test('a bout includes a feint, ascent, contact, withdrawal and a counter by the other fox', () => {
  const sim = createSparring()
  const [a, b] = sim.actors
  const phases = new Set()
  const initiators = new Set()
  let high = 0,
    lowSpeed = 0,
    pressure = 0,
    spread = 0,
    sideways = 0,
    lifted = 0,
    low = 1
  assert.ok(gap(a, b) > 1.14 && gap(a, b) < 1.22)
  for (let i = 0; i < 120 * 14; i++) {
    sim.step(h)
    phases.add(sim.phase)
    assert.ok(sim.label)
    if (sim.contact > 0) initiators.add(sim.leader)
    pressure = Math.max(pressure, sim.contact)
    spread = Math.max(spread, gap(a, b))
    sideways = Math.max(sideways, Math.abs(a.position.z - b.position.z))
    high = Math.max(high, a.position.y, b.position.y)
    lowSpeed = Math.min(lowSpeed, a.speed, b.speed)
    lifted = Math.max(lifted, a.pawL, b.pawR)
    low = Math.min(low, a.alert)
  }
  for (const phase of ['watch', 'feint', 'load', 'spring', 'push', 'break', 'flank', 'recover'])
    assert.ok(phases.has(phase), phase)
  assert.deepEqual([...initiators], [0, 1])
  assert.ok(pressure > 40 && high > 0.065 && lifted > 0.6)
  assert.ok(lowSpeed < -0.5 && spread > 1.38 && sideways > 0.8 && low < 0.46)
})

test('paired contact conserves horizontal momentum after foot traction, with ballistic hops', () => {
  const sim = createSparring()
  sim.setParams(1, { mass: 8 })
  const [a, b] = sim.actors
  let push = 0,
    flight = 0
  // Include another chest contact after the new, longer gripping exchange.
  for (let tick = 0; tick < 1400; tick++) {
    const before = sim.actors.map(({ position, velocity }) => ({
      p: position.clone(),
      v: velocity.clone(),
    }))
    sim.step(h)
    close(a.contactForce.clone().add(b.contactForce).length(), 0)
    if (sim.contact > 0) push++
    for (const [i, actor] of sim.actors.entries()) {
      const { p, v } = before[i]
      const { position, velocity, mass, groundForce, contactForce } = actor
      assert.ok(groundForce.length() <= 0.91 * mass * 9.81 + 1e-9)
      for (const k of ['x', 'z']) {
        close(velocity[k], v[k] + ((groundForce[k] + contactForce[k]) * h) / mass)
        close(position[k], p[k] + velocity[k] * h)
      }
      if (p.y > 0 && position.y > 0) {
        flight++
        close(groundForce.length(), 0)
        close(velocity.y, v.y - 9.81 * h)
        close(position.y, p.y + v.y * h - 0.5 * 9.81 * h * h)
      }
      const target = actor.midpoint
        .clone()
        .applyAxisAngle(new Vector3(0, 1, 0), actor.yaw)
        .add(position)
      close(target.distanceTo(a.position.clone().lerp(b.position, 0.5)), 0)
    }
  }
  assert.ok(push > 15 && flight > 15)
})

test('activation builds gradually and muscle work against body mass sets the jump height', () => {
  function peak(mass, strength) {
    const sim = createSparring()
    const [fox] = sim.actors
    sim.setParams(0, { mass: { value: mass }, strength })
    sim.cue(0)
    sim.step(h)
    const first = fox.muscles.extensor
    assert.ok(first > 0 && first < 0.5)
    let height = 0,
      excitation = 0
    for (let i = 0; i < 120; i++) {
      sim.step(h)
      height = Math.max(height, fox.position.y)
      excitation = Math.max(excitation, fox.drive)
    }
    assert.ok(excitation > 0.9 && fox.muscles.extensor < 0.1)
    return height
  }
  const ordinary = peak(6, 1)
  assert.ok(peak(6, 2) > ordinary * 1.8)
  assert.ok(peak(12, 1) < ordinary * 0.6)
})

test('remote selection waits out contact and does not teleport either body', () => {
  const sim = createSparring()
  sim.cue(1)
  assert.equal(sim.leader, 1)
  assert.equal(sim.phase, 'load')
  for (let i = 0; i < 240 && sim.phase !== 'push'; i++) sim.step(h)
  assert.equal(sim.phase, 'push')
  const initial = structuredClone(sim.actors)
  sim.cue(1)
  assert.deepEqual(structuredClone(sim.actors), initial)
  for (let i = 0; i < 240 && sim.round === 0; i++) sim.step(h)
  assert.equal(sim.round, 1)
  assert.equal(sim.leader, 1)
  assert.equal(sim.phase, 'load')
  sim.cue(0)
  assert.equal(sim.leader, 0)
  assert.throws(() => sim.cue(2), /fox/)
})

test('Only the lead paw reaches, independent approaches can repeat and the pair can change sides', () => {
  const sim = createSparring()
  sim.setParams(1, { mass: 7.8, strength: 1.08 })
  const [a, b] = sim.actors
  assert.notEqual(a.seed, b.seed)
  let contacts = 0,
    reach = 0,
    swapped = false
  const leads = [],
    sides = new Set()
  let event = 0
  for (let n = 0; n < 120 * 30; n++) {
    sim.step(h)
    if (a.position.x > b.position.x) swapped = true
    if (sim.contact < 8) continue
    const lead = sim.actors[sim.leader],
      guard = sim.actors[1 - sim.leader]
    assert.ok(lead.challenger && !guard.challenger)
    assert.equal(guard.contactWeight, 0)
    if (lead.contactWeight > 0.7) reach++
    assert.ok(Math.hypot(lead.contactPoint.x, lead.contactPoint.z) <= 0.6020001)
    contacts++
    if (sim.impact && sim.impact.id !== event) {
      leads.push(sim.leader)
      sides.add(lead.contactSide)
      event = sim.impact.id
    }
  }
  assert.ok(contacts > 45 && reach > 0.75 * contacts)
  assert.equal(sides.size, 2)
  assert.ok(swapped)
  assert.ok(leads.includes(0) && leads.includes(1))
  assert.ok(leads.some((id, k) => id === leads[k - 1]))
})

test('A 12 kg lunge breaks the 3 kg guard’s stance and carries it across the clearing, in either direction', () => {
  for (const big of [0, 1]) {
    const sim = createSparring()
    sim.setParams(big, { mass: 12, strength: 2 })
    sim.setParams(1 - big, { mass: 3, strength: 0.4 })
    const lead = sim.actors[big],
      guard = sim.actors[1 - big]
    let start,
      peakSkid = 0,
      peakLoss = 0,
      peakRecoil = 0,
      opposed = 0
    let distance = 0,
      twist = 0
    for (let k = 0; k < 240; k++) {
      sim.step(h)
      if (!sim.impact) continue
      start ??= guard.position.clone()
      if (lead.time - sim.impact.time > 0.55) break
      assert.equal(sim.leader, big)
      assert.equal(sim.impact.id, 1)
      assert.ok(sim.impact.impulse > 0)
      if (sim.contact > 0) {
        assert.ok(guard.contactForce.length() > 0)
        close(lead.contactForce.clone().add(guard.contactForce).length(), 0)
        opposed++
      }
      assert.ok(lead.skid < 0.05)
      peakSkid = Math.max(peakSkid, guard.skid)
      peakLoss = Math.max(peakLoss, guard.stagger)
      peakRecoil = Math.max(peakRecoil, guard.recoil)
      twist = Math.max(twist, Math.abs(guard.twist))
      distance = Math.max(distance, start.distanceTo(guard.position))
    }
    assert.ok(opposed >= 3 && peakSkid > 0.9 && peakLoss > 0.8 && peakRecoil > 0.85 && twist > 0.45)
    assert.ok(distance > 0.58, 'light fox displaced ' + distance)
    sim.reset(big)
    assert.equal(sim.impact, null)
    assert.equal(lead.mass, 12)
    assert.equal(guard.skid, 0)
    assert.equal(guard.stagger, 0)
  }
})

test('changing mass and strength during contact keeps both bodies separated and inside frame', () => {
  const sim = createSparring()
  const [a, b] = sim.actors
  for (let i = 0; i < 120 * 30; i++) {
    if (!(i % 30)) sim.cue(i % 60 === 0 ? 0 : 1)
    if (!(i % 120)) {
      sim.setParams(0, { mass: i % 360 === 0 ? 3 : 12, strength: i % 240 === 0 ? 0.4 : 2 })
      sim.setParams(1, { mass: i % 360 === 0 ? 12 : 3, strength: i % 240 === 0 ? 2 : 0.4 })
    }
    sim.step(h)
    assert.ok(gap(a, b) >= 0.625 - 1e-9)
    for (const actor of sim.actors) {
      assert.ok(actor.position.y >= 0 && actor.position.length() <= 2.4)
      for (const v of Object.values(actor.muscles)) assert.ok(v >= 0 && v <= 1)
    }
  }
  assert.ok(sim.round >= 8)
})
