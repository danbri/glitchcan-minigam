// The contact layer (engine/contact.js): masses from sizes, statics, mass shares, heights, the near band and the
// route plan round walls. docs/agent-physics-20261215.md, section 1.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createContactWorld, planRoute, shapeMass, StaticField, SHAPES } from '../src/engine/contact.js'
import { crumbleBody } from '../src/worlds/crumble-c-body.js'
import { Crowd } from '../src/engine/characters/crowd.js'

test('Masses from size and density match the real animals and the models', () => {
  const m = Object.fromEntries(Object.keys(SHAPES).map((k) => [k, shapeMass(k)]))
  assert.ok(m.person > 60 && m.person < 90, 'a person ' + m.person)
  assert.ok(m.fox >= 5 && m.fox <= 8, 'a red fox weighs 5 to 8 kg: ' + m.fox)
  assert.ok(
    Math.abs(m.crumble / crumbleBody.trunk.mass - 1) < 0.05,
    'Crumble as his anatomy: ' + m.crumble,
  )
  assert.ok(m.cab > 1200 && m.cab < 1800, 'a London cab ' + m.cab)
})

test('A body is pushed out of a wall and a trunk, and each contact is an event for its owner', () => {
  const statics = new StaticField()
  statics.addSegment(0, -5, 0, 5, 0.4, 'wall-1', 'building')
  statics.addCircle(10, 0, 0.4, 'tree-1', 'trunk', 8)
  const world = createContactWorld({ statics })
  const heard = []
  const a = world.add({
    id: 'a',
    kind: 'person',
    x: 0.1,
    z: 0,
    vx: -1.2,
    onContact: (ev) => heard.push(ev),
  })
  const b = world.add({ id: 'b', kind: 'person', x: 10.2, z: 0, vx: -1 })
  world.step(1 / 60)
  assert.ok(a.x >= 0.2 + 0.25 - 1e-9, 'out of the wall: ' + a.x)
  assert.ok(Math.hypot(b.x - 10, b.z) >= 0.65 - 1e-9, 'out of the trunk')
  assert.equal(heard[0].b, 'wall-1')
  assert.equal(heard[0].kind, 'building')
  assert.ok(heard[0].static && heard[0].speed > 1)
  assert.ok(world.events.some((e) => e.b === 'tree-1'))
})

test('Corrections are shared by mass; a light kinematic body does not move a giant, a giant moves a person', () => {
  const world = createContactWorld()
  const crumble = world.add({ id: 'crumble', kind: 'crumble', x: 0, z: 0 })
  // his left hand (SHAPES.crumble, scaled with him)
  const [hx, hz] = SHAPES.crumble.parts[3]
  const cab = world.add({ id: 'cab', kind: 'cab', kinematic: true, x: hx + 0.9, z: hz, vx: -2 })
  world.step(1 / 60)
  assert.ok(Math.hypot(crumble.x, crumble.z) < 0.01, 'Crumble barely moves for a cab: ' + crumble.x)
  assert.equal(cab.x, hx + 0.9, "the cab is its driver's")
  const person = world.add({ id: 'p', kind: 'person', x: hx + 0.6, z: hz + 0.1 })
  world.remove('cab')
  world.step(1 / 60)
  assert.ok(Math.hypot(person.x - hx - 0.6, person.z - hz - 0.1) > 0.3, 'the person is pushed out of his hand')
  assert.ok(Math.hypot(crumble.x, crumble.z) < 0.01)
})

test("Parts at different heights pass: a fox under Crumble's belly, not through his hand", () => {
  const world = createContactWorld()
  world.add({ id: 'crumble', kind: 'crumble', x: 0, z: 0 })
  const under = world.add({ id: 'fox1', kind: 'fox', x: 0, z: 0 })
  const [hx, hz, hr] = SHAPES.crumble.parts[3]
  const atHand = world.add({ id: 'fox2', kind: 'fox', x: hx, z: hz + 0.2 })
  world.step(1 / 60)
  assert.equal(under.x, 0)
  assert.equal(under.z, 0)
  assert.ok(Math.hypot(atHand.x - hx, atHand.z - hz) > hr, 'pushed off the hand')
  // the crowd sees only his hands and feet as movers (people walk under him)
  const movers = world.movers(0, 0, 50)
  assert.equal(movers.filter((m) => m.id === 'crumble').length, 4)
})

test('Bodies far from the eye get no contact (their owners avoid at the route level)', () => {
  const statics = new StaticField()
  statics.addBox(-1, -1, 1, 1, 'stall')
  const world = createContactWorld({ statics, nearRadius: 50 })
  const far = world.add({ id: 'far', kind: 'person', x: 300, z: 0 })
  const far2 = world.add({ id: 'far2', kind: 'person', x: 300.1, z: 0 })
  const near = world.add({ id: 'near', kind: 'person', x: 0.5, z: 0 })
  world.step(1 / 60, { eye: [0, 1.6, 0] })
  assert.equal(world.stats.near, 1)
  assert.equal(far.x, 300)
  assert.equal(far2.x, 300.1)
  assert.ok(near.x >= 1.25 - 1e-9)
})

test('A route plan keeps a giant off a wall and a trunk, moving sideways at most slew a sample', () => {
  const statics = new StaticField()
  // a street 40 m wide along x with a kiosk in the middle at x = 100 and a tree at x = 160
  statics.addSegment(-50, -20, 300, -20)
  statics.addSegment(-50, 20, 300, 20)
  statics.addBox(96, -4, 104, 4, 'kiosk')
  statics.addCircle(160, 2, 0.5, 'plane', 'trunk', 9)
  const loop = [
    [-40, 0],
    [290, 0],
    [290, 1],
    [-40, 1],
  ]
  const r = planRoute(loop, statics, { radius: 6.6, maxOffset: 14, closed: false })
  assert.ok(r.before > 0, 'the centre line goes through the kiosk')
  assert.equal(r.blocked, 0)
  for (let i = 1; i < r.offsets.length; i++) assert.ok(Math.abs(r.offsets[i] - r.offsets[i - 1]) <= 1)
  for (const [x, z] of r.points) assert.equal(statics.depth(x, z, 6.6), 0)
})

test("The crowd shares the world's static field: a person stays out of a building edge", () => {
  const statics = new StaticField()
  statics.addSegment(0, -10, 0, 10, 0.4, 'b', 'building')
  const crowd = new Crowd({ statics })
  const people = [{ x: 0.1, z: 0, vx: -1, vz: 0, r: 0.25, mass: 70, active: true }]
  const ev = crowd.solve(people)
  assert.ok(people[0].x >= 0.45 - 1e-9)
  assert.equal(ev[0].b, 'b')
  assert.equal(crowd.statics.length, 1)
})

test('A driver stops for the giant and the donkey in its lane: ahead() gives the metres to the nearest part', () => {
  const c = createContactWorld()
  assert.ok(shapeMass('donkey') > 180 && shapeMass('donkey') < 250)
  c.add({ id: 'crumble', kind: 'crumble', x: 0, z: 30, yaw: 0 })
  // a car at the origin heading +z: the back of his trunk (z 24.6, r 5.4 m) is the first part in its lane
  const d = c.ahead(3.6, 0, 0, { kinds: ['crumble', 'donkey'] })
  assert.ok(d > 18 && d < 24, String(d))
  // heading away, or in another street 30 m to the side: nothing ahead
  assert.equal(c.ahead(3.6, 0, Math.PI, { kinds: ['crumble'] }), Infinity)
  assert.equal(c.ahead(40, 0, 0, { kinds: ['crumble'] }), Infinity)
})
