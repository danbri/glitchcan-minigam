import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Pilot, locate, landingAt, sites } from '../docs/studies/titan-atlas/pilot.js'
import { terrainCache, GRID, LEVELS, SIDE } from '../src/engine/planet-cache.js'

const start = (query) => locate(new URLSearchParams(query))
const orbit = (site) => {
  const pilot = new Pilot(site, { landing: 0, bed: 0 })
  pilot.jump('orbit')
  return pilot.frame()
}

test('orbit centre picks the same expedition, including the Assembly Hall', () => {
  for (const { id } of sites) {
    const site = start({ site: id })
    for (const [w, h] of [
      [390, 844],
      [1600, 900],
    ]) {
      const frame = orbit(site)
      const pt = landingAt(site, frame, w / 2, h / 2, w, h)
      assert.equal(start(pt).id, id)
      assert.ok(Math.abs(pt.lat - site.lat) < 1e-7 && Math.abs(pt.lon - site.lon) < 1e-7)
      assert.equal(landingAt(site, frame, 0, 0, w, h), null)
    }
  }
})
test('poles have a single frame each and east wraps at the date line', () => {
  for (const lat of [-90, 90]) {
    const a = start({ lat, lon: 80 }),
      b = start({ lat, lon: -12 })
    assert.deepEqual(a.U, b.U)
    assert.equal(landingAt(a, orbit(a), 200, 300, 400, 600).lat, lat)
  }
  const site = start({ lat: 0, lon: 180 })
  const pick = (x) => landingAt(site, orbit(site), x, 300, 800, 600)
  assert.deepEqual(site.U, start({ lat: 0, lon: -180 }).U)
  assert.ok(pick(399).lon > 179 && pick(401).lon < -179)
  assert.ok(landingAt(site, orbit(site), 400, 299, 800, 600).lat > 0)
})
test('the Lean cache dimensions and signed slot encoding agree across exponent boundaries', () => {
  assert.deepEqual([GRID, SIDE, LEVELS], [96, 99, 16])
  const plan = terrainCache(),
    prior = new Map()
  for (let j = 0; j < 300; j++) {
    const h = 2 ** (-4 + ((j * 17) % 47) * 0.5)
    const eye = [(j % 3) - 2, h, j % 5]
    const { rows, n, dirty } = plan(eye, h)
    const slots = new Set()
    for (let i = 0; i < n; i++) {
      const [x, z, size, code] = rows.slice(i * 4, i * 4 + 4)
      const slot = Math.abs(code) - 1
      assert.equal(slot, (7 + Math.log2(size)) % LEVELS)
      assert.ok(slot >= 0 && slot < LEVELS && !slots.has(slot))
      slots.add(slot)
      if (code < 0) assert.deepEqual(prior.get(slot), [x, z, size])
      prior.set(slot, [x, z, size])
    }
    assert.equal(dirty, rows.filter((c, i) => i % 4 === 3 && c > 0).length)
    assert.equal(plan(eye, h).dirty, 0)
  }
})
test('a fixed vertical pass fills only the 14 distinct sample spacings', () => {
  const plan = terrainCache()
  const heights = [8.7, 4, 2, 1, 0.5, 0.25, 0.5, 1, 2, 4, 8.7]
  const results = heights.map((h) => plan([0, h, 0], h))
  assert.deepEqual(
    results.map((r) => r.dirty),
    [9, 2, 1, 1, 1, 0, 0, 0, 0, 0, 0],
  )
  console.log(
    'all levels vs actual fills',
    results.reduce((s, r) => s + r.n, 0),
    results.reduce((s, r) => s + r.dirty, 0),
  )
})

test('a half turn shows the far hemisphere and leaves the orbital radius unchanged', () => {
  const site = start({ lat: 0, lon: 0 })
  const pilot = new Pilot(site, { bed: 0, landing: 0 })
  pilot.jump('orbit')
  const radius = () => Math.hypot(pilot.eye.x, pilot.eye.y + 2575000, pilot.eye.z)
  const distance = radius()
  pilot.turn(Math.PI, 0)
  assert.ok(Math.abs(distance - radius()) < 1e-7)
  const far = landingAt(site, pilot.frame(), 0.5, 0.5, 1, 1)
  assert.ok(Math.abs(far.lat) < 1e-6 && Math.abs(Math.abs(far.lon) - 180) < 1e-6)
  pilot.turn(-Math.PI, 0)
  assert.ok(Math.abs(landingAt(site, pilot.frame(), 0.5, 0.5, 1, 1).lon) < 1e-6)
})

test('tangent-frame changes retain Titan-fixed eye position and gaze across the poles', () => {
  const world = (p, eye) => {
    const v = eye ? p.eye : p.direction
    return p.site.U.map(
      (u, i) => v.x * p.site.E[i] + (v.y + (eye ? 2575000 + p.datum : 0)) * u + v.z * p.site.S[i],
    )
  }
  for (const lat of [-90, -22, 67, 90]) {
    const a = new Pilot(start({ lat, lon: 179.99 }), { bed: 0, landing: 0, datum: 317 })
    assert.equal(a.nextChart(), null)
    a.shift(a.eye.clone().set(17777, 2021, -25000))
    const b = new Pilot(start(a.nextChart()), { bed: 0, landing: 0, datum: -101 })
    b.rebase(a)
    assert.ok(Math.hypot(b.eye.x, b.eye.z) < 0.01)
    for (const eye of [true, false]) {
      const after = world(b, eye)
      const delta = Math.hypot(...world(a, eye).map((v, i) => v - after[i]))
      assert.ok(delta < (eye ? 1e-7 : 1e-10))
    }
    assert.equal(b.nextChart(), null)
  }
})
