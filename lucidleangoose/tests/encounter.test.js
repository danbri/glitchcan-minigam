import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import data from '../public/london/map.json' with { type: 'json' }
import { World } from '../src/engine/world.js'
import { wharfDetail } from '../src/worlds/wharf-detail.js'
import { stepSurface } from '../src/engine/step-surface.js'
import { moglobStatics, mountContact } from '../src/worlds/moglob-contact.js'
import { mountClaudio, district } from '../src/worlds/claudio-street.js'
import { bodySpace, response } from '../src/engine/body-space.js'

function replay(follow, enter) {
  const w = new World()
  w.londonMap = { data }
  w.simulationEye = district
  w.footways = stepSurface()
  w.preset = { sun: [0.77, 0.43, -0.67] }
  const scene = wharfDetail(data, false, null, w.footways)
  const statics = moglobStatics({ londonMap: w.londonMap, scene, scale: 1 })
  const contact = mountContact(w, { statics })
  const camera = new PerspectiveCamera(),
    controls = { target: new Vector3() }
  const prev = globalThis.location
  globalThis.location = { hash: '#moglob?view=claudio&people=0' }
  try {
    mountClaudio(w, statics, contact, { tier: 'desktop' })
    const { visit, camera: tracking, space } = w.outing
    const s = visit.run.s
    contact.start()
    const trace = []
    let cart
    for (let i = 0; i < 170; i++) {
      // A second controller joins without a route or advance notice.
      // Cross the entire torso in one tick, between two perception samples.
      if (i === enter) {
        cart = contact.add({
          id: 'visitor',
          kind: 'cart',
          parts: [[0.12]],
          height: 0.49,
          kinematic: true,
          x: s.x - 0.7 * Math.cos(s.yaw),
          z: s.z + 0.7 * Math.sin(s.yaw),
        })
      } else if (i === enter + 1 && cart) {
        cart.vx = 28 * Math.cos(s.yaw)
        cart.vz = -28 * Math.sin(s.yaw)
        cart.x += cart.vx * 0.05
        cart.z += cart.vz * 0.05
      } else if (i === enter + 2 && cart) contact.remove(cart.id)
      w.step(0.05)
      if (follow) tracking.follow(camera, controls)
      const p = visit.path.at(s.distance)
      trace.push([s.x, s.z, s.vx, s.vz, s.distance, Math.hypot(s.x - p.x, s.z - p.z)])
    }
    return { trace, ...space.stats }
  } finally {
    globalThis.location = prev
    w.dispose()
  }
}

test('late crossing survives the next paw step and is independent of the spectator', () => {
  const control = replay(false, -10)
  for (const at of [17, 58]) {
    const cut = replay(false, at)
    const watched = replay(true, at)
    assert.deepEqual(cut, watched)
    assert.deepEqual(cut.trace.slice(0, at), control.trace.slice(0, at))
    assert.equal(cut.last.b, 'visitor')
    assert.equal(cut.swept, 1)
    const peak = Math.max(...cut.trace.map((a) => a[5]))
    console.log({ at, peak, impulse: cut.last.impulse, residual: cut.trace.at(-1)[5] })
    assert.ok(peak > 0.25)
    assert.ok(cut.trace.at(-1)[5] < 0.02)
  }
})

test('two participating bodies receive equal opposite impulses, with no kick across a height gap', () => {
  const w = new World()
  w.simulationEye = district
  const contact = mountContact(w, {})
  const space = bodySpace(contact, () => 0)
  const a = contact.add({ id: 'A', x: 0, vx: 1, mass: 20, parts: [[0.2]], height: 0.3 })
  const b = contact.add({ id: 'B', x: 0.42, y: 0.31, vx: -1, mass: 80, parts: [[0.2]] })
  space.respond(a)
  space.respond(b)
  contact.start()
  w.step(0.05)
  assert.equal(space.stats.impulses, 0)
  b.y = 0
  w.step(0.05)
  assert.equal(space.stats.impulses, 1)
  assert.ok(a.vx < 1 && b.vx > -1)
  assert.ok(Math.abs(a.mass * a.vx + b.mass * b.vx + 60) < 1e-10)
  w.dispose()
  for (const dt of [0.0001, 0.01, 0.04, 0.2, 1])
    for (const u of [0, 0.03, 2, 10, 300]) {
      assert.ok(response(u, 0, dt) <= u)
      assert.ok(response(u, 0.7, dt) <= 3.5)
    }
})
