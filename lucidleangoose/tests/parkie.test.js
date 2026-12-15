// Parkie: the civic robot's scene, skeleton, mind, the cab rank's turnover and
// the drivers' stop point. docs/parkie-20261215.md.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import parkie from '../public/characters/parkie.json' with { type: 'json' }
import { compileField, finishIndex, SURFACE_FINISH } from '../src/engine/field-program.js'
import { createDrivers, drivableNetwork } from '../src/engine/vehicles.js'
import { footSlip, parkiePose, STRIDE } from '../src/worlds/parkie-pose.js'
import { createParkieMind } from '../src/worlds/parkie-mind.js'
import { unitDocument } from '../src/worlds/parkie.js'
import { rankCycle } from '../src/worlds/moglob-cabs.js'

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const joints = (p) => Object.entries(p).filter(([k, v]) => Array.isArray(v) && !/Turn$/.test(k) && v.length === 3)

test('Parkie: the scene compiles with the rust finish, its parts and per-unit parameters', () => {
  assert.equal(finishIndex('rust'), SURFACE_FINISH + 5)
  const program = compileField(parkie)
  assert.ok(program.count > 40 && program.count < 90, 'primitives ' + program.count)
  assert.ok(JSON.stringify(parkie).includes('"finish":"rust"'))
  for (const part of ['Cabinet', 'Face', 'Beacon', 'Leg', 'Strut', 'PaddleArm', 'ClawArm', 'Details']) assert.ok(parkie.defs[part], part)
  // unit 4: digit 1 is 0 (no g), digit 2 is 4 (no a, d, e)
  const four = unitDocument({ number: 4, tool: 1, wear: 0.3 })
  assert.equal(four.params.u1g.value, 0)
  assert.equal(four.params.u1a.value, 1)
  assert.deepEqual(['a', 'd', 'e'].map((s) => four.params['u2' + s].value), [0, 0, 0])
  assert.equal(four.params.tool.value, 1)
  assert.equal(four.title, 'Parkie 04')
  assert.equal(parkie.params.tool.value, 0, 'the scene itself is not changed')
  // stands on the ground: the lowest point near y = 0, the top (the beacon) about 2.1 m up
  program.update(parkiePose({ time: 1 }))
  let low = Infinity,
    high = -Infinity
  for (const g of program.groups) {
    low = Math.min(low, g.bounds.min.y)
    high = Math.max(high, g.bounds.max.y)
  }
  assert.ok(Math.abs(low) < 0.06, 'lowest ' + low)
  assert.ok(high > 1.9 && high < 2.3, 'top ' + high)
})

test('Parkie: the good foot holds still while planted; the gait has a limp', () => {
  assert.ok(footSlip(0.45) < 0.03, 'slip ' + footSlip(0.45))
  // the cabinet rolls onto the strut while the good leg swings
  const stance = parkiePose({ distance: 0.2 * STRIDE, speed: 0.45 })
  const swing = parkiePose({ distance: 0.8 * STRIDE, speed: 0.45 })
  assert.ok(swing.bodyTurn[2] < stance.bodyTurn[2] - 4, 'roll ' + stance.bodyTurn[2] + ' ' + swing.bodyTurn[2])
  assert.ok(swing.pelvis[1] < stance.pelvis[1], 'the pelvis drops')
})

test('Parkie: no pops: a small change of any action weight moves no joint far; a blow loops without a jump', () => {
  for (const k of ['wave', 'block', 'grumble', 'startle', 'strike']) {
    for (const v of [0, 0.3, 0.7]) {
      const a = parkiePose({ time: 2, [k]: v, whack: 0.6 })
      const b = parkiePose({ time: 2, [k]: v + 0.01, whack: 0.6 })
      for (const [name, p] of joints(a)) assert.ok(dist(p, b[name]) < 0.02, k + ' ' + name + ' ' + dist(p, b[name]))
    }
  }
  const start = parkiePose({ time: 2, whack: 0 }),
    end = parkiePose({ time: 2, whack: 0.9999 })
  for (const [name, p] of joints(start)) assert.ok(dist(p, end[name]) < 0.01, 'whack loop ' + name)
  // contact: at the strike the claw is by the cabinet's side
  const hit = parkiePose({ time: 2, whack: 0.75 })
  assert.ok(hit.clawWrist[0] > -0.6 && hit.clawWrist[0] < -0.3, 'claw x ' + hit.clawWrist[0])
})

test('Parkie: the mind waves cars in, blocks one, whacks its lamp, startles, and varies its idles', () => {
  const mind = createParkieMind({ home: { x: 0, z: 0, yaw: 0 }, beat: [[-8, 0], [8, 0]], seed: 5 })
  const seen = new Set()
  let held = false
  const dt = 1 / 20
  for (let i = 0; i < 20 * 600; i++) {
    const t = i * dt
    const c = t % 60
    const senses = {
      arrivals: c > 10 && c < 18 ? [{ id: 'rank1', x: 6, z: -30 + (c - 10) * 3.5 }] : [],
      passing: c > 30 && c < 45 ? [{ id: 'cab3', x: -2, z: -40 + (c - 30) * 1.5, lane: [-2, 0] }] : [],
      people: t > 300 && t < 304 ? [{ x: mind.state.x + 1, z: mind.state.z + 1 }] : [],
    }
    const s = mind.step(dt, senses)
    seen.add(s.action)
    if (s.action === 'block') held ||= !!s.hold
    for (const [k, v] of Object.entries(mind.pose(t))) assert.ok(Number.isFinite(v), k)
  }
  for (const a of ['idle', 'patrol', 'waveIn', 'block', 'flicker', 'whack', 'grumble', 'startle']) assert.ok(seen.has(a), 'did ' + a + ': ' + [...seen])
  assert.ok(held, 'a stop point while blocking')
  // never the same idle twice running (in the history of actions)
  const h = mind.state.history
  for (let i = 1; i < h.length; i++) if (h[i].startsWith('idle:') && h[i - 1].startsWith('idle:')) assert.notEqual(h[i], h[i - 1])
  // steering: a cue for a few seconds, then back to its own behaviour
  mind.steer({ cue: 'whack' }, 2)
  for (let i = 0; i < 20; i++) mind.step(dt, {})
  assert.ok(mind.pose(0).strike > 0.5)
  for (let i = 0; i < 60; i++) mind.step(dt, {})
  assert.equal(mind.state.steer, null)
})

test('Parkie: the cab rank turns over, one cab at a time, and ends parked in its slot', () => {
  const cycle = rankCycle(3, 7)
  const phases = new Set()
  let moving = 0
  for (let i = 0; i < 20 * 400; i++) {
    const s = cycle.step(0.05)
    moving = Math.max(moving, s.filter((c) => c.phase !== 'parked').length)
    for (const c of s) {
      phases.add(c.phase)
      assert.ok(Number.isFinite(c.along) && Number.isFinite(c.out))
    }
  }
  for (const p of ['parked', 'leaving', 'away', 'arriving']) assert.ok(phases.has(p), p)
  assert.equal(moving, 1)
})

test('Parkie: a driver stops short of a stop point on its edge (hold)', () => {
  // a square loop of 300 m sides (no dead ends)
  const nodes = [[0, 0], [300, 0], [300, 300], [0, 300]].map(([x, z]) => ({ x, z, out: [] }))
  for (let i = 0; i < 4; i++) {
    const a = nodes[i],
      b = nodes[(i + 1) % 4]
    a.out.push({ to: b, road: { cls: 'primary' } })
    b.out.push({ to: a, road: { cls: 'primary' } })
  }
  const net = drivableNetwork(nodes)
  let stop = null
  const d = createDrivers(net, { count: 1, seed: 2, hold: (dr) => (stop && dr.e === stop.e && dr.s < stop.s ? stop.s - dr.s : Infinity) })
  const car = d.drivers[0]
  for (let i = 0; i < 200; i++) d.step(0.05)
  stop = { e: car.e, s: Math.min(net.edges[car.e].len - 1, car.s + 30) }
  for (let i = 0; i < 400; i++) d.step(0.05)
  assert.ok(car.v < 0.05, 'stopped: ' + car.v)
  assert.ok(car.e === stop.e && stop.s - car.s > 2.5 && stop.s - car.s < 8, 'gap ' + (stop.s - car.s))
})
