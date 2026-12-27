import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import data from '../public/london/map.json' with { type: 'json' }
import { stepSurface } from '../src/engine/step-surface.js'
import { trackAngle, trackingShot } from '../src/engine/tracking-shot.js'
import { conflicts, lineClear, outing, parkWalk } from '../src/worlds/claudio-walk.js'
import { moglobStatics } from '../src/worlds/moglob-contact.js'
import { wharfDetail } from '../src/worlds/wharf-detail.js'

const ground = stepSurface()
const scene = wharfDetail(data, false, null, ground)
const field = moglobStatics({ londonMap: { data }, scene, scale: 1 })
const path = parkWalk(data, ground, field)
const empty = () => []
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))

for (const hz of [12, 60]) {
  const dt = 1 / hz
  test('Claudio brakes, waits with four paws loaded and resumes at ' + hz + ' Hz', () => {
    const visit = outing(path, field)
    const { s, paws } = visit.run
    for (let i = 0; i < 2 * hz; i++) visit.update(dt, empty)
    assert.ok(s.speed > 3.5)
    visit.barrier()
    const gate = visit.gate.distance
    for (let i = 0; i < 3 * hz; i++) visit.update(dt, empty)
    const stopped = s.distance
    assert.ok(gate - stopped > 2 && gate - stopped < 3)
    assert.equal(visit.reason, 'Path closed')
    for (let i = 0; i < hz; i++) {
      visit.update(dt, empty)
      assert.ok(paws.every((p) => p.l.force[1] > 0))
      assert.ok(s.speed < 0.001 && Math.abs(s.distance - stopped) < 0.001)
    }
    visit.barrier()
    assert.equal(visit.gate, null)
    for (let i = 0; i < 2 * hz; i++) visit.update(dt, empty)
    assert.ok(s.distance > gate && s.speed > 3)
  })

  test('Claudio anticipates a crossing pedestrian and lets them pass at ' + hz + ' Hz', () => {
    const visit = outing(path, field)
    const { s } = visit.run
    for (let i = 0; i < 2 * hz; i++) visit.update(dt, empty)
    const start = s.t
    const crossing = path.at(s.distance + 4)
    const dx = Math.cos(s.yaw),
      dz = -Math.sin(s.yaw)
    function walker() {
      const side = 3 - 2.5 * (s.t - start)
      return {
        id: 'walker',
        label: 'Passer-by',
        r: 0.32,
        x: crossing.x + dx * side,
        z: crossing.z + dz * side,
        vx: -2.5 * dx,
        vz: -2.5 * dz,
      }
    }
    const initial = walker()
    assert.equal(conflicts(path, s, [{ ...initial, vx: 0, vz: 0 }]), null)
    assert.equal(conflicts(path, s, [initial]), initial)
    let slowest = Infinity
    for (let i = 0; i < 5 * hz; i++) {
      visit.update(dt, () => [walker()])
      if (!i) assert.equal(visit.target, 0)
      const p = walker()
      assert.ok(Math.hypot(p.x - s.x, p.z - s.z) > 2)
      slowest = Math.min(slowest, s.speed)
    }
    assert.ok(slowest < 0.01 && s.speed > 3 && s.distance > 14)
  })
}

test('Claudio’s gait is independent of how the same physics steps are grouped into frames', () => {
  const slow = outing(path, field)
  const fast = outing(path, field)
  for (let i = 0; i < 3 * 12; i++) {
    slow.update(1 / 12, empty)
    for (let j = 0; j < 5; j++) fast.update(1 / 60, empty)
    assert.equal(slow.run.s.distance, fast.run.s.distance)
    assert.equal(slow.run.s.speed, fast.run.s.speed)
  }
  assert.deepEqual(slow.memory, fast.memory)
})

test('A barrier placed near a bend blocks both lanes without cutting through the approach', () => {
  for (const seconds of [7.5, 8.5]) {
    const visit = outing(path, field)
    const { s } = visit.run
    for (let i = 0; i < seconds * 24; i++) visit.update(1 / 24, empty)
    visit.barrier()
    const gate = visit.gate
    // The full-width bar spans both rails. Measure distance to its plane
    // throughout the approach, including any travel on the opposite rail.
    for (let i = 0; i < 10 * 24; i++) {
      visit.update(1 / 24, empty)
      const along = (s.x - gate.x) * Math.sin(gate.yaw) + (s.z - gate.z) * Math.cos(gate.yaw)
      assert.ok(Math.abs(along) > 1.5, 'barrier too close at ' + s.t)
    }
    assert.ok(s.speed < 0.001 && Math.abs(gate.distance - s.distance - 2.5) < 0.5)
  }
})

test('Three circuits of Jubilee Park stay on the footway and retain the latest eight sightings', () => {
  const visit = outing(path, field)
  const { s } = visit.run
  const sightings = []
  let turn = 0
  for (let i = 0; i < 72 * 12; i++) {
    const { x, z, yaw } = s
    visit.update(1 / 12, empty)
    assert.ok(ground.heightAt(s.x, s.z, 0, 3.98) >= 4.09)
    assert.ok(field.depth(s.x, s.z, 0.41) <= 0)
    assert.ok(Math.hypot(s.x - x, s.z - z) * 12 < 4)
    const delta = wrap(s.yaw - yaw)
    assert.ok(Math.abs(delta) * 12 < 2)
    turn += delta
    const latest = visit.memory.at(-1)
    if (latest !== sightings.at(-1)) sightings.push(latest)
    assert.ok(visit.memory.length <= 8)
  }
  assert.ok(s.distance > 6 * path.half && Math.abs(turn - 6 * Math.PI) < 1e-6)
  assert.ok(sightings.length > 8)
  assert.deepEqual(visit.memory, sightings.slice(-8))
})

test('Pan crosses the angle seam by the short arc in either direction at uneven frame times', () => {
  for (const sign of [-1, 1]) {
    const state = { angle: sign * (Math.PI - 0.3), v: 0 }
    const goal = -state.angle
    for (let i = 0; i < 200; i++) {
      const dt = [1 / 120, 1 / 60, 1 / 24, 0.13][i % 4]
      const { angle, v } = state
      trackAngle(state, goal, dt)
      assert.ok(Math.abs(state.v - v) <= 0.48 * dt + 1e-12)
      assert.ok(Math.abs(state.v) <= 0.26)
      assert.ok(Math.abs(state.angle - angle) <= 0.26 * dt + 1e-12)
      assert.ok(sign * (state.angle - angle) >= 0)
    }
    assert.ok(Math.abs(wrap(goal - state.angle)) < 0.001)
  }
})

test('Cinema camera keeps its angular speed and acceleration budgets through both turns', () => {
  const subject = outing(path, field)
  const tracking = trackingShot({
    subject,
    path,
    clear: (a, b) => lineClear(field, a, b, 0.14, 0.12),
    lighting: () => ({ sun: [0.7, 0.5, -0.5], lit: true, wet: () => false }),
  })
  const camera = { position: new Vector3(), aspect: 16 / 9 }
  const controls = { target: new Vector3() }
  const { s } = subject.run
  tracking.follow(camera, controls)
  let peak = 0
  for (let i = 0; i < 26 * 20; i++) {
    const previous = tracking.shot,
      t = s.t
    subject.update(i % 2 ? 1 / 12 : 1 / 60, empty)
    tracking.follow(camera, controls)
    const { pan, rate } = tracking.shot
    const dt = s.t - t
    assert.ok(Math.abs(pan - previous.pan) <= 0.26 * dt + 1e-12)
    assert.ok(Math.abs(rate - previous.rate) <= 0.48 * dt + 1e-12)
    const arm = camera.position.clone().sub(controls.target)
    assert.ok(Math.abs(wrap(Math.atan2(arm.x, arm.z) - pan)) < 1e-6)
    peak = Math.max(peak, Math.abs(rate))
  }
  assert.ok(s.distance > 2 * path.half && peak > 0.1 && peak <= 0.26)
})

test('A forecast is shared across hazards, including the two-second endpoint', () => {
  let samples = 0
  const traced = {
    at(d) {
      samples++
      return path.at(d)
    },
  }
  const s = { ...path.at(0), distance: 0, speed: 3.8 }
  const people = Array.from({ length: 8 }, (_, i) => ({ ...path.place(12, i / 4 + 1), r: 0.32 }))
  assert.equal(conflicts(traced, s, people), null)
  assert.equal(samples, 21)
})

test('A nearer wall occludes the reflection on a facade behind it', async () => {
  const { facadeLight } = await import('../src/worlds/claudio-street.js')
  const p = { x: 0, z: 0 }
  const wall = { ax: -8, az: -10, dx: 0, dz: 1, len: 20 }
  const sun = [0.98, 0.2, 0]
  assert.equal(facadeLight([wall], p, -1, 0, sun), 0)
  const glare = facadeLight([wall], p, 1, 0, sun)
  assert.ok(glare < 0)
  const side = { ax: -6, az: -2, dx: Math.SQRT1_2, dz: Math.SQRT1_2, len: 6 }
  const score = facadeLight([wall, side], p, 1, 0, sun)
  assert.ok(score > 0)
  assert.equal(score, facadeLight([side], p, 1, 0, sun))
})

test('A cab parks inside the measured kerb. Passing is limited to a walk and checked again for motion', async () => {
  const { parkRoad } = await import('../src/worlds/claudio-street.js')
  const { createLaneGraph } = await import('../src/engine/traffic/lanes.js')
  const lanes = createLaneGraph(parkRoad)
  lanes.addChunk('park', [
    {
      id: 'street',
      points: [
        [0, 0],
        [0, 40],
      ],
      cls: 'residential',
    },
  ])
  const offset = lanes.kerbOffset(0)
  const radius = 0.95
  assert.ok(Math.abs(offset + radius + 0.2 - 2.978) < 1e-8)
  const start = { ...path.at(0), distance: 0, speed: 0 }
  const cab = { ...path.place(start.along + 1, -offset), label: 'Traffic', r: radius, space: 1.25 }
  assert.equal(conflicts(path, start, [cab]), cab)
  assert.equal(conflicts(path, start, [cab], true), null)
  const moving = { ...cab, vx: 1.5 }
  assert.equal(conflicts(path, start, [moving], true), moving)
  const blocking = { ...cab, ...path.at(1) }
  assert.equal(conflicts(path, start, [blocking], true), blocking)
})

test('The local key comes from street fixtures and stays in world space through a turn', async () => {
  const { streetLight } = await import('../src/worlds/claudio-street.js')
  const p = path.at(0)
  const light = streetLight(scene, p)
  const [x, y, z, power] = light({ ...p, yaw: 0 }, p.y)
  const reversed = light({ ...p, yaw: Math.PI }, p.y)
  assert.ok(power > 0 && y > 0)
  assert.ok(Math.abs(reversed[0] + x) < 1e-8 && Math.abs(reversed[2] + z) < 1e-8)
  assert.equal(reversed[3], power)
})
