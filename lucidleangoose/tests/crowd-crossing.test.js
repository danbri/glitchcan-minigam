import test from 'node:test'
import assert from 'node:assert/strict'
import { StaticField } from '../src/engine/contact.js'
import { Crowd } from '../src/engine/characters/crowd.js'
import { bodyParams, cycleLength, JOINT_COUNT, poseInto } from '../src/engine/characters/gait.js'
import { FEATURE, personSignals, planParcel } from '../src/engine/characters/person-field.js'
import { createCharacters, placeIndex } from '../src/engine/characters/system.js'
import { crossing, traceCrossing } from '../scripts/walker-response.mjs'
import { peakMean } from '../scripts/sole-window.mjs'

const walker = extra => ({ active: true, x: 0, z: 0, r: 0.25, vx: 0, vz: 0, mass: 70, ...extra })
const personAt = (x, z, vx = 0, vz = 0) => ({ x, z, r: 0.3, vx, vz })
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} vs ${expected}`)

test('a push advances the step only for player travel left after collision resolution', () => {
  for (const kind of ['moving', 'stationary', 'pinned']) {
    const places = placeIndex([{ id: 'home:test', kind: 'home', x: 0, z: 0 }],
      { x0: -10, x1: 10, z0: -10, z1: 10 })
    const system = createCharacters({ count: 1, seed: 9, brain: 'agent', hoursPerSecond: 0, places, lod: { bodies: 0 } })
    const p = system.people[0]
    Object.assign(p, { indoors: false, x: 0, z: 0, heading: 0, carry: 0 })
    system.steer(p.id, { action:'stop' })
    system.update(1/72) // enter the active crowd before the player arrives
    const player = personAt(0, -.32, 0, kind === 'stationary' ? 0 : .6)
    const movers = kind === 'pinned' ? [personAt(0,p.r+.3)] : []
    system.update(1/72, { personBody:player, movers })
    assert.ok(p.personAdvance > .1)
    near(p.pushSpeed, kind === 'moving' ? .6 : 0)
    near(p.speed, 0)
    system.update(1/72)
    near(p.personAdvance, 0)
    near(p.pushSpeed, 0)
    system.dispose()
  }
})

test('a pushed swing lands under control and still supports the walker through the roll', () => {
  // The landing can move between frames. Include the approach and the
  // full transfer, and check both the highest tick and 50 ms of support.
  for (const [hz,seed,side,frame,n] of [[72,75,'right',349,9],[90,158,'left',448,7]]) {
    const { rows } = traceCrossing(hz,seed,0,1,'approach',frame-4,frame+6)
    const ticks = rows.filter(t => t.side === side)
    assert.equal(ticks.length,11*n)
    const first = ticks.find(t => t.load >= .02)
    assert.ok(first && first.frame > frame-4 && first.frame <= frame+1)
    assert.ok(first.before[1] < 0 && first.before[1] > -1.3, `incoming speed ${first.before[1]} m/s`)
    const steady = ticks.find(t => !t.rolling && t.load > 0)
    assert.ok(steady && ticks.some(t => t.rolling && t.before[1] < 0 && t.compliance > steady.compliance))
    const loads = ticks.map(t => t.load)
    const peak = Math.max(...loads), mean = peakMean(loads,hz*n/20)
    assert.ok(peak < 6, `peak of ${peak} body weights`)
    assert.ok(mean > 1.5 && mean < 2.2, `50 ms support averaged ${mean} body weights`)
  }

  const { approach } = crossing(72,75,1,1)
  assert.equal(approach.bumps,1)
  assert.deepEqual(approach.falls,[0,0])
  assert.ok(approach.peakBW < 7 && approach.maxSoleStepMm < 35)
  assert.ok(approach.minimumBoxGapMm > 0)
})

test('a stopped walker steps under a continued push, including with a parcel', () => {
  for (const [hz,seed,carry] of [[72,23,0],[60,41,1],[90,23,1]]) {
    const { appear, approach } = crossing(hz,seed,carry,1)
    for (const trial of [appear,approach]) {
      assert.deepEqual(trial.falls,[0,0])
      assert.equal(trial.firstMm,0)
      assert.equal(trial.bumps,1)
      assert.equal(trial.released,0)
      if (carry) assert.ok(trial.minimumBoxGapMm > 0)
    }
    assert.ok(approach.recoveryMm > 100)
  }
  const west = crossing(90,41,1,-1)
  assert.ok(west.appear.firstMm > 120, 'keep the initial overlap as a separate stress case')
  assert.equal(west.approach.firstMm,0)
  assert.deepEqual(west.approach.falls,[0,0])
})

test('a quick about-face uses the available stride without speeding through swing', () => {
  for (const hz of [60,72,90]) {
    const places = placeIndex([{ id:'home:test', kind:'home', x:0, z:0 }],
      { x0:-10, x1:10, z0:-10, z1:10 })
    const system = createCharacters({ count:1, seed:41, brain:'agent', hoursPerSecond:0, places, lod:{ bodies:0 } })
    const p = system.people[0]
    Object.assign(p, { indoors:false, x:0, z:0, heading:0, carry:0 })
    system.steer(p.id, { move:[.05,-.8], duration_s:2 })
    let limited = 0
    for (let f=0; f<hz; f++) {
      const phase = p.phase
      system.update(1/hz)
      if (p.speed >= .3) continue
      const stride = cycleLength(p.body, .3)
      const demand = p.speed + stride * Math.abs(p.omega)/1.2
      if (demand > 1.4*p.body.pace) limited++
      near((p.phase-phase)*hz*stride, Math.min(demand, 1.4*p.body.pace))
    }
    assert.ok(limited > hz/4, 'exercise sustained fast rotation')
    system.dispose()
  }
})

test('a pivot during a push avoids long loaded steps on both ways into the crossing', () => {
  for (const [hz,seed,carry,entry] of [[72,41,0,'approach'],[90,88,1,'approach'],
    [72,70,0,'appear'],[90,97,1,'appear']]) {
    const trial = crossing(hz,seed,carry,1)[entry]
    assert.deepEqual(trial.falls,[0,0])
    assert.equal(trial.bumps,1)
    if (carry) assert.ok(trial.minimumBoxGapMm > 0)
    assert.ok(trial.maxSoleStepMm < 50, `${seed} travelled ${trial.maxSoleStepMm} mm`)
  }
})

test('a sustained overlap corrects position without repeating the bump until contact re-arms', () => {
  const crowd = new Crowd(), body = walker()
  const person = personAt(0, 0, 1)
  const boundary = body.r + person.r
  const at = x => { body.x = x; return crowd.solve([body], person) }
  const bump = () => assert.equal(at(boundary - 0.07).length, 1)
  bump()
  for (let i = 0; i < 20; i++) {
    assert.deepEqual(at(boundary - 0.07), [])
    near(body.x, boundary)
  }
  assert.deepEqual(at(boundary + 0.019), [])
  assert.deepEqual(at(boundary - 0.07), [])
  assert.deepEqual(at(boundary + 0.021), [])
  bump()
  crowd.solve([body], null)
  bump()
  body.active = false
  crowd.solve([body], person)
  body.active = true
  bump()
  assert.deepEqual(person, personAt(0, 0, 1), 'the player is not moved')
})

test('only positive relative normal speed reports a bump, even on existing deep overlaps', () => {
  for (const [vx, speed] of [[1.3, 0.9], [0.4, 0], [0, 0]]) {
    const body = walker({ x: 0.4, vx: 0.4 })
    const person = personAt(0, 0, vx, 10)
    const events = new Crowd().solve([body], person)
    near(body.x, body.r + person.r)
    near(body.z, 0)
    assert.equal(events.length, speed > 0 ? 1 : 0)
    if (speed > 0) {
      assert.equal(events[0].b, 'person')
      near(events[0].speed, speed)
      near(events[0].nx, -1)
      near(events[0].nz, 0)
    }
  }
  const coincident = walker()
  const still = personAt(0, 0)
  assert.deepEqual(new Crowd().solve([coincident], still), [])
  near(Math.hypot(coincident.x, coincident.z), coincident.r + still.r)
})

test('the rotated planned parcel hits a stationary person in front and leaves room behind', () => {
  const body = bodyParams(42, { height: 1.7, build: 0.5 })
  const pose = new Float32Array(JOINT_COUNT * 3)
  poseInto(pose, body, { speed: 1.1, walk: 1, carry: 1, phase: 0.28 })
  const parcel = planParcel({ type: 'box' }, pose, body, 1)
  const palette = Object.fromEntries(['skin', 'upper', 'lower', 'hair', 'shoe', 'coat', 'hat', 'glass', 'card'].map(n => [n, [0.5, 0.5, 0.5]]))
  const rendered = personSignals({}, pose, body, { carry: 1, look: { outfit: 'casual', features: FEATURE.Box }, palette })
  near(parcel.x0, rendered.boxAt[0] - rendered.boxSize[0])
  near(parcel.z1, rendered.boxAt[2] + rendered.boxSize[2])

  const yaw = 0.74, c = Math.cos(yaw), s = Math.sin(yaw)
  const makeCarrier = () => walker({ r: 0.5, rKind: 0.25, carry: 1, heading: yaw, parcel, vx: s, vz: c })
  const fromLocal = (x, z) => personAt(c * x + s * z, -s * x + c * z)
  const centreX = (parcel.x0 + parcel.x1) / 2
  const front = fromLocal(centreX, parcel.z1 + 0.25)
  const carrier = makeCarrier()
  assert.ok(Math.hypot(front.x, front.z) > carrier.rKind + front.r)
  const [event] = new Crowd().solve([carrier], front)
  near(event.speed, 1)
  near(event.nx, s)
  near(event.nz, c)
  near(carrier.x * s + carrier.z * c, -0.05)

  const deep = fromLocal(centreX, (parcel.z0 + parcel.z1) / 2)
  const recovery = makeCarrier()
  new Crowd().solve([recovery], deep)
  const dx = deep.x - recovery.x, dz = deep.z - recovery.z
  assert.ok(Math.hypot(dx, dz) >= recovery.rKind + deep.r - 1e-10)
  assert.ok((StaticField.push(parcel, c * dx - s * dz, s * dx + c * dz, deep.r)?.depth ?? 0) < 1e-10)

  const back = fromLocal(0, -0.63), passing = makeCarrier()
  assert.ok(Math.hypot(back.x, back.z) < passing.r + back.r)
  assert.deepEqual(new Crowd().solve([passing], back), [])
  assert.deepEqual([passing.x, passing.z], [0, 0])
})

test('real walkers steer away from a nearby player on either side before touching', () => {
  for (const side of [-1, 1]) {
    const places = placeIndex([{ id: 'home:test', kind: 'home', x: 0, z: 0 }],
      { x0: -10, x1: 10, z0: -10, z1: 10 })
    const system = createCharacters({ count: 1, seed: 9, brain: 'agent', hoursPerSecond: 0, places, lod: { bodies: 0 } })
    const body = system.people[0]
    Object.assign(body, { indoors: false, x: 0, z: 0, heading: 0, carry: 0 })
    const personBody = personAt(side * 0.45, 1.65)
    const behind = personAt(side * 0.45, -1.65)
    system.steer(body.id, { move: [0, 1], duration_s: 1 })
    for (let i=0; i<8; i++) system.update(1/72, { personBody:behind })
    near(body.heading, 0)
    for (let i = 0; i < 30; i++) {
      system.update(1 / 72, { personBody })
      assert.equal(system.stats.bumps, 0)
    }
    assert.ok(side * body.heading < -0.05)
    assert.ok(side * body.x < -0.01)
    assert.ok(body.z > 0)
    system.dispose()
  }
})
