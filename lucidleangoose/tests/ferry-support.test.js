import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Vector3 } from 'three'
import { traffic } from '../src/worlds/londonTraffic.js'
import { movingSupports, deckGrip } from '../src/engine/moving-support.js'

test('foredecks and contact anchors agree over turns, through the old wrap and while hidden', () => {
  const s = movingSupports(),
    updates = []
  const group = traffic((fn) => updates.push(fn), s)
  const boats = group.children.filter((c) => c.name.startsWith('thames-ferry-'))
  assert.equal(boats.length, 4)
  let maxSpeed = 0,
    maxSlip = 0
  const previous = []
  const spot = (b) => new Vector3(2, 3, 17.5).applyEuler(b.rotation).add(b.position)
  for (const b of boats) {
    const hit = s.sample(spot(b))
    assert.equal(hit.id, b.name)
    s.load(b.name, hit)
    assert.ok(!s.evict(b.name))
  }
  group.visible = false
  for (let i = 0; i <= 12000; i++) {
    for (const f of updates) f(i * 0.125)
    for (const [j, b] of boats.entries()) {
      const hit = s.anchor(b.name),
        p = spot(b)
      maxSlip = Math.max(maxSlip, p.distanceTo(hit))
      if (i) maxSpeed = Math.max(maxSpeed, p.distanceTo(previous[j]) * 8)
      previous[j] = p
    }
  }
  console.log({ maxSpeed, maxSlip })
  assert.ok(maxSlip < 1e-8)
  assert.ok(maxSpeed < 17)
})

test('a 20 kg load can ride or slip from the same unobserved ferry, and retains momentum on support loss', () => {
  function trial(mu) {
    const s = movingSupports(),
      updates = []
    const group = traffic((fn) => updates.push(fn), s)
    group.visible = false
    const id = 'thames-ferry-1',
      deck = s.get(id),
      dt = 1 / 120
    const load = { x: deck.x, y: deck.y, z: deck.z, vx: deck.vx, vz: deck.vz, mass: 20 }
    let error = 0
    for (let i = 0; i < 120 * 300; i++) {
      const hit = s.sample(load)
      if (!hit) {
        s.release('load')
        return { slipped: i * dt, error }
      }
      assert.equal(hit.id, id)
      s.load('load', hit)
      error = Math.max(error, Math.hypot(hit.localX, hit.localZ))
      const grip = deckGrip(hit, load, load.mass * 9.81 * dt, mu)
      load.vx += grip.x / load.mass
      load.vz += grip.z / load.mass
      load.x += load.vx * dt
      load.z += load.vz * dt
      for (const f of updates) f((i + 1) * dt)
    }
    assert.ok(!s.evict(id))
    assert.deepEqual(s.remove(id), ['load'])
    assert.equal(s.sample(load), null)
    assert.deepEqual(deckGrip(s.anchor('load'), load, 10, mu), { x: 0, z: 0 })
    assert.ok(Math.hypot(load.vx, load.vz) > 8)
    return { error }
  }
  const dry = trial(0.8),
    ice = trial(0.001)
  console.log({ dry, ice })
  assert.ok(!dry.slipped && dry.error < 1)
  assert.ok(ice.slipped < 300)
})
