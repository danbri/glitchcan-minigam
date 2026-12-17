import test from 'node:test'
import assert from 'node:assert/strict'
import { RedFormat, PerspectiveCamera, Vector3 } from 'three'
import { World } from '../src/engine/world.js'
import { stepSurface } from '../src/engine/step-surface.js'
import { attachAgentControls } from '../src/engine/agent-control.js'
import { wharfDetail } from '../src/worlds/wharf-detail.js'
import { crumbleCamera, startCrumble } from '../src/worlds/crumble.js'
import { patrolRoute } from '../src/worlds/patrol-route.js'
import map from '../public/london/map.json' with { type: 'json' }

import { crumbleWalk, CRUMBLE_SIZE } from '../src/worlds/crumble-c-body.js'
import { patrol } from '../scripts/crumble-patrol-contact.mjs'

test('Patrol begins in stride and low presentation rates keep the body on the route clock', async () => {
  const normal = await patrol(60), sparse = await patrol(6)
  for (const row of [...normal, ...sparse]) assert.equal(row.bodySeconds, row.to - row.from)
  assert.deepEqual(sparse.map(({ hz, ...r }) => r), normal.map(({ hz, ...r }) => r))
  const walk = normal[0]
  assert.equal(walk.touchdowns, 9)
  assert.ok(walk.firstMaxMm < 4 && walk.earlyMaxMm < 5)
  assert.ok(walk.slideMm < 70 && walk.peakN < 5e6)
  assert.ok(walk.impulseNs > 14e6 && walk.impulseNs < 15e6, 'keep the load on the hands')
})

test('Each patrol impact throws dust from the newly loaded hand, once per plant', () => {
  const world = new World()
  try {
    startCrumble(world, undefined, undefined, { companion: false })
    const a = world.crumble, sim = a.sim
    const dust = world.objects.get('crumble').getObjectByName('Crumble · dust')
    const hands = [sim.limb('foreL'), sim.limb('foreR')]
    const counts = hands.map(h => h.touchdowns)
    const sides = new Set()
    let expectedSide = 0
    for (let i = 0; i < 240; i++) {
      world.step(1 / 60)
      if (expectedSide) {
        assert.ok(dust.count > 0)
        assert.equal(Math.sign(dust.instanceMatrix.array[12]), expectedSide)
        expectedSide = 0
      }
      const landed = hands.findIndex((h, k) => h.touchdowns !== counts[k] && h.force[1] > 0)
      assert.equal(a.age === 0, landed >= 0)
      if (landed < 0) continue
      counts[landed] = hands[landed].touchdowns
      expectedSide = Math.sign(hands[landed].end[0])
      sides.add(expectedSide)
      assert.equal(a.heavy, false)
      const before = sim.time
      world.step(0)
      assert.equal(sim.time, before)
      assert.equal(a.age, 0)
    }
    assert.equal(sides.size, 2)
  } finally {
    world.dispose()
  }
})

test('Crumble walks in metres, stops for a stomp and reuses the edited SDF', () => {
  const world = new World()
  try {
    startCrumble(world)
    const actor = world.crumble,
      parent = world.objects.get('crumble')
    const anatomy = world.character.anatomy
    const from = actor.position.clone()
    world.step(1)
    assert.ok(Math.abs(from.distanceTo(actor.position) - crumbleWalk) < 0.05)
    assert.ok(parent.position.distanceTo(actor.position.clone().multiplyScalar(0.1)) < 1e-7)
    assert.ok(parent.scale.x === 0.1)
    assert.ok(actor.cue())
    world.step(1)
    assert.ok(!actor.cue())
    assert.equal(actor.alert, 1)
    assert.equal(actor.speed, 0)
    const still = actor.position.clone()
    world.step(0.61)
    assert.ok(actor.impact > 0.4)
    assert.equal(actor.label, 'Stomp')
    assert.equal(actor.position.distanceTo(still), 0)
    assert.ok(actor.sim.trunk.y > 11 * CRUMBLE_SIZE, 'the body stays up through the stomp')
    const dust = parent.getObjectByName('Crumble · dust')
    assert.equal(dust.count, 0, 'both hands are still in the air at the challenge cue')
    assert.equal(actor.landing.impact, 0)
    const footprint = parent.getObjectByName('Crumble · footprint').material.map
    assert.equal(footprint.format, RedFormat)
    assert.equal(footprint.userData.coverage, true)
    assert.equal(footprint.image.data.byteLength, 320 * 88)
    assert.ok(footprint.image.data.some((v) => v > 140))
    assert.equal(actor.light.length, 4)
    const graph = world.character.getGraph()
    graph.title = 'Crumble test'
    assert.notEqual(anatomy.lucidDocument.title, graph.title)
    world.character.setGraph(graph)
    assert.equal(anatomy.parent, null)
    assert.equal(world.character.anatomy.lucidDocument.title, graph.title)
    assert.equal(actor.position.distanceTo(still), 0)
    for (let frame = 0; frame < 90 && !dust.count; frame++) world.step(1 / 60)
    assert.equal(dust.count, 64)
    assert.equal(actor.landing.impact, 1)
    assert.equal(actor.landing.heavy, true)
    assert.ok(actor.sim.limb(actor.landing.hand).force[1] > 0)
    world.step(2)
    assert.ok(actor.speed > crumbleWalk - 0.1 && actor.position.distanceTo(still) > 2 * CRUMBLE_SIZE)
    const sensed = actor.sense()
    assert.deepEqual(sensed.position, actor.position.toArray())
  } finally {
    world.dispose()
  }
})

test('Crumble challenges the street automatically and maintains the same route across playback rates', () => {
  const run = (hz) => {
    const world = new World()
    try {
      startCrumble(world)
      let display = 0
      for (let i = 0; i < hz * 13; i++) {
        world.step(1 / hz)
        display = Math.max(display, world.crumble.alert)
      }
      assert.equal(display, 1)
      return world.crumble.position
    } finally {
      world.dispose()
    }
  }
  assert.ok(run(6).distanceTo(run(30)) < 0.12)
})

test('Both Crumble tracking shots stay clear of mapped buildings around Jubilee Park', () => {
  const walls = []
  for (const [, , , , outline] of map.buildings)
    for (let j = 0; j < outline.length; j += 2) {
      const i = (j + 2) % outline.length
      const x = outline[j] / 10,
        z = outline[j + 1] / 10,
        u = outline[i] / 10,
        v = outline[i + 1] / 10
      if (Math.min(x, u) > 206 || Math.max(x, u) < -70 || Math.min(z, v) > 264 || Math.max(z, v) < 0)
        continue
      const dx = u - x,
        dz = v - z
      const len = dx * dx + dz * dz
      if (len) walls.push({ x, z, dx, dz, len })
    }
  const actor = { position: new Vector3(), distance: 0, age: 0, impact: 0 }
  const camera = new PerspectiveCamera(),
    controls = { target: new Vector3() }
  const rig = crumbleCamera(actor)
  const point = new Vector3()
  const total = patrolRoute.getLength() * 10
  for (const wide of [false, true]) {
    if (wide) rig.toggle()
    assert.equal(rig.wide, wide)
    let min = Infinity
    for (let i = 0; i <= 1024; i++) {
      actor.distance = (total * i) / 1024
      patrolRoute.getPointAt(0.535 + i / 1024, actor.position).multiplyScalar(10)
      rig.follow(camera, controls)
      for (let k = 0; k <= 16; k++) {
        point.lerpVectors(camera.position, controls.target, k / 16).multiplyScalar(10)
        for (const e of walls) {
          const x = point.x - e.x,
            z = point.z - e.z
          const f = Math.max(0, Math.min(1, (x * e.dx + z * e.dz) / e.len))
          min = Math.min(min, (x - f * e.dx) ** 2 + (z - f * e.dz) ** 2)
        }
      }
    }
    assert.ok(min > 16, 'Clearance in metres ' + Math.sqrt(min))
  }
  rig.home()
  assert.equal(rig.wide, false)
})

test('The street reports the ground under each pad and throws dust at the height of each fragment', () => {
  const world = new World()
  try {
    const surface = stepSurface()
    world.footways = surface
    wharfDetail(map, false, null, surface)
    startCrumble(world, undefined, undefined, { companion: false })
    const a = world.crumble, controls = attachAgentControls(world)
    const dust = world.objects.get('crumble').getObjectByName('Crumble · dust')
    world.step(1 / 60)
    const snapshot = controls.sense('crumble').signals
    assert.ok(Math.abs(snapshot.footing.foreL.rise_m - 0.12) < 1e-6)
    assert.equal(snapshot.footing.foreL.support_m, 0)
    assert.equal(snapshot.footing.hindR.rise_m, 0)
    assert.equal(snapshot.footing.foreL.load_n, a.sim.limb('foreL').force[1])
    snapshot.footing.foreL.load_n = -1
    assert.ok(a.footing().foreL.load_n >= 0)
    for (let i = 0; i < 100 && dust.count === 0; i++) world.step(1 / 60)
    assert.equal(dust.count, 15)
    const hand = a.sim.limb(a.landing.hand)
    assert.ok(hand.force[1] > 0)
    const heights = new Set()
    for (let i = 0; i < dust.count; i++) {
      const p = new Vector3().fromArray(dust.instanceMatrix.array, 16 * i + 12)
      p.applyAxisAngle(new Vector3(0, 1, 0), a.yaw).add(a.position)
      const y = surface.heightAt(p.x, p.z, 0, a.position.y)
      assert.ok(Math.abs(p.y - y - 0.08) < 1e-6)
      heights.add(y.toFixed(3))
    }
    assert.ok(heights.size > 1, 'the same throw crosses a kerb')
    const landing = controls.sense('crumble').signals.landing
    assert.equal(landing.hand, a.landing.hand)
    assert.equal(landing.impact, 0.24)
    const saved = dust.instanceMatrix.array.slice()
    world.step(0)
    assert.deepEqual(dust.instanceMatrix.array, saved)
    a.pixels = 7
    world.step(1 / 60)
    assert.equal(controls.sense('crumble').signals.footing, null)
  } finally {
    world.dispose()
  }
})

test('At six updates a second, the first three stomps land left, left, right and match the 60 Hz throws', () => {
  function run(hz) {
    const world = new World()
    const events = []
    try {
      startCrumble(world, undefined, undefined, { companion: false })
      const a = world.crumble
      const dust = world.objects.get('crumble').getObjectByName('Crumble · dust')
      let active = false
      for (let i = 1; i <= hz * 50; i++) {
        world.step(1 / hz)
        if (a.landing.heavy && !active) {
          assert.ok(a.landing.impact > 0.4 && a.sim.limb(a.landing.hand).force[1] > 0)
          assert.equal(dust.count, 64)
          events.push([Math.round(60 * (i / hz - a.landing.age)), a.landing.hand])
        }
        active = a.landing.heavy
      }
      return events
    } finally {
      world.dispose()
    }
  }
  const normal = run(60)
  assert.deepEqual(normal.map(e => e[1]), ['foreL', 'foreL', 'foreR'])
  assert.deepEqual(run(6), normal)
})
