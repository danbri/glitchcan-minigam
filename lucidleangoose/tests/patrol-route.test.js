import { makePatrol } from '../src/worlds/patrol.js'
import { PerspectiveCamera, Vector3 } from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { patrolRoute as path, patrolRoads } from '../src/worlds/patrol-route.js'
import map from '../public/london/map.json' with { type: 'json' }

const samples = 2048

test('Jubilee Park patrol closes at constant walking speed with broad bends', () => {
  assert.ok(Math.abs(path.getLength() - 67.36) < 0.01)
  assert.ok(path.getPointAt(-0.1).distanceTo(path.getPointAt(0.9)) < 1e-8)
  const step = path.getLength() / samples
  let turn = 0
  for (let i = 0; i < samples; i++) {
    const u = i / samples,
      next = (i + 1) / samples
    const p = path.getPointAt(u),
      a = path.getTangentAt(u),
      b = path.getTangentAt(next)
    assert.ok(Math.abs(p.y - 0.398) < 1e-9)
    assert.ok(Math.abs(p.distanceTo(path.getPointAt(next)) - step) < 0.0001)
    const angle = Math.atan2(a.x * b.z - a.z * b.x, a.dot(b))
    assert.ok(Math.abs(angle) < step / 1.35, 'Turn tighter than 13.5 m at ' + u)
    turn += angle
  }
  assert.ok(Math.abs(turn - 2 * Math.PI) < 1e-7)
})

// Coordinates in map.json are decimetres. Keep only edges around the circuit.
function segments(raw, closed = true) {
  const result = []
  for (let j = closed ? 0 : 2; j < raw.length; j += 2) {
    const i = (j + raw.length - 2) % raw.length
    const x = raw[i] / 100,
      z = raw[i + 1] / 100,
      ex = raw[j] / 100,
      ez = raw[j + 1] / 100
    if (Math.min(x, ex) > 19 || Math.max(x, ex) < -6 || Math.min(z, ez) > 26 || Math.max(z, ez) < 1)
      continue
    const dx = ex - x,
      dz = ez - z
    const len = dx * dx + dz * dz
    if (len) result.push({ x, z, dx, dz, len })
  }
  return result
}
function clearance(x, z, edges) {
  let d = Infinity
  for (const e of edges) {
    const u = x - e.x,
      v = z - e.z
    const t = Math.min(1, Math.max(0, (u * e.dx + v * e.dz) / e.len))
    d = Math.min(d, (u - t * e.dx) ** 2 + (v - t * e.dz) ** 2)
  }
  return Math.sqrt(d)
}
test('A 16 m long, 14 m wide body clears every facade and quay edge', () => {
  const barriers = [
    ...map.buildings.flatMap(([, , , , outline]) => segments(outline)),
    ...map.land.flatMap((polygon) => polygon.flatMap((ring) => segments(ring))),
  ]
  const roads = patrolRoads.flatMap((id) => {
    const [bridge, points] = map.roads[id]
    assert.equal(bridge, 0)
    return segments(points, false)
  })
  let onRoad = 0
  for (let i = 0; i < samples; i++) {
    const u = i / samples,
      p = path.getPointAt(u),
      f = path.getTangentAt(u)
    if (clearance(p.x, p.z, roads) < 0.3) onRoad++
    assert.ok(clearance(p.x, p.z, barriers) > 0.97, 'Centre too near a facade or dock at ' + u)
    // One-metre intervals along the spine and 0.5 m clearance beyond
    // the wings on both sides. Includes the inside and outside of turns.
    for (let j = -8; j <= 8; j++) {
      const d = clearance(p.x + j * 0.1 * f.x, p.z + j * 0.1 * f.z, barriers)
      assert.ok(d > 0.75, 'Insufficient span at ' + u)
    }
  }
  // The western leg crosses the plaza and the southern road is divided.
  assert.ok(onRoad > samples * 0.5)
})

test('Default patrol cameras keep a clear line of sight to Squibb all the way around the circuit', () => {
  const barriers = map.buildings.flatMap(([, , , , outline]) => segments(outline))
  const camera = new PerspectiveCamera(),
    orbit = { target: new Vector3() }
  const closest = [Infinity, Infinity, Infinity]
  for (let i = 0; i < samples; i++) {
    const patrol = makePatrol(i / samples)
    for (let mode = 0; mode < 3; mode++) {
      patrol.follow(camera, orbit)
      const from = camera.position,
        to = orbit.target
      for (let j = 0; j <= 15; j++) {
        const t = j / 15
        const gap = clearance(from.x * (1 - t) + t * to.x, from.z * (1 - t) + t * to.z, barriers)
        closest[mode] = Math.min(closest[mode], gap)
      }
      patrol.nextView()
    }
  }
  assert.ok(
    closest.every((d) => d > 0.5),
    'Camera too near a wall, clearances in metres ' + closest.map((v) => v * 10),
  )
})
