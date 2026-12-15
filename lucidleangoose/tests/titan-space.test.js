// The Saturn system of #titancity (src/worlds/titan-space.js): Drift's space destinations, their cameras, the rings'
// structure, the baked light, the distances that set the planes; the Grand tour on the guide. Section 11.14 of
// docs/titan-world-20261214.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createSaturnSystem, GRAND_TOUR, ringTau, SAT_POS, SAT_R, SPACE_MOONS, SPACE_PLACES, spaceView } from '../src/worlds/titan-space.js'
import { createGuide, grandTour } from '../src/worlds/titan-guide.js'
import { TITAN_DESTINATIONS } from '../src/worlds/titan-sites.js'

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

test("Drift's ten space destinations, each with a camera where Drift puts it", () => {
  assert.deepEqual(SPACE_PLACES.map((p) => p.id), ['saturn', 'rings', 'clouds', 'mimas', 'enceladus', 'tethys', 'dione', 'rhea', 'hyperion', 'iapetus'])
  const sun = [0.6, 0.3, 0.7]
  // the system: 620,000 km from Saturn, 14 degrees over the ring plane
  const s = spaceView('saturn', sun)
  assert.ok(Math.abs(dist(s.eye, SAT_POS) - 620000) < 1)
  assert.ok(Math.abs(Math.asin(s.eye[1] / 620000) * 180 / Math.PI - 14) < 1e-6)
  // inside the rings: 20 m over the B ring, 105,000 km out, on the sunlit side
  const r = spaceView('rings', sun)
  assert.ok(Math.abs(r.eye[1] - 0.02) < 1e-9)
  assert.ok(Math.abs(Math.hypot(r.eye[0] - SAT_POS[0], r.eye[2]) - 105000) < 1e-6)
  assert.equal(spaceView('rings', [0.6, -0.3, 0.7]).eye[1] < 0, true)
  // the cloud tops: 800 km over the clouds at 45 N
  const c = spaceView('clouds', sun)
  assert.ok(dist(c.eye, SAT_POS) < SAT_R && dist(c.eye, SAT_POS) > 50000)
  // each moon from about 3.4 of its radii (small moons farther), looking at it
  for (const m of SPACE_MOONS) {
    const v = spaceView(m.id, sun)
    const k = dist(v.eye, m.pos) / m.r
    assert.ok(k > 2.5 && k < 6.5, m.id + ' ' + k)
    assert.deepEqual(v.look, [...m.pos])
  }
  assert.equal(spaceView('nowhere'), null)
})

test("the rings' optical depth is Drift's: the Cassini division is thin, the B ring thick", () => {
  assert.equal(ringTau(SAT_R * 1.0), 0)
  assert.ok(ringTau(SAT_R * 1.7) > 0.6)
  assert.ok(ringTau(SAT_R * 1.98) < 0.14)
  assert.ok(ringTau(SAT_R * 2.1) > 0.39)
  assert.equal(ringTau(SAT_R * 2.5), 0)
})

test('the bodies: light baked from the sun, no NaN; the nearest surface sets the planes; the ring patch inside the rings', () => {
  const sys = createSaturnSystem({ lite: true })
  sys.light([0.2, 0.5, 0.8])
  sys.group.traverse((o) => {
    const c = o.geometry?.attributes?.color
    if (!c) return
    for (const v of c.array) assert.ok(Number.isFinite(v), o.name)
  })
  // 800 km over the clouds of an oblate Saturn: 800 km, not under the equatorial radius
  assert.ok(Math.abs(sys.near(spaceView('clouds').eye) - 800) < 1)
  assert.ok(Math.abs(sys.near(spaceView('rings').eye) - 0.02) < 1e-9)
  const patch = sys.group.children.find((o) => o.name === 'Saturn rings (near patch)')
  assert.equal(patch.visible, true)
  sys.near(spaceView('saturn').eye)
  assert.equal(patch.visible, false)
  sys.dispose()
})

test('the Grand tour: Drift\'s stops in order, each a 9 s glide and its note as the caption', () => {
  const ids = new Set([...SPACE_PLACES.map((p) => p.id), ...TITAN_DESTINATIONS.map((d) => d.id), 'orbit', 'market_1'])
  for (const id of GRAND_TOUR) assert.ok(ids.has(id), id)
  const went = [],
    said = []
  const g = createGuide({ tours: { grand: grandTour(GRAND_TOUR) }, go: (p, s) => (went.push([p, s]), true), say: (n) => said.push(n), note: (id) => 'note of ' + id })
  g.start('grand')
  for (let i = 0; i < 4000 && g.state.on; i++) g.tick(0.5)
  assert.deepEqual(went.map((w) => w[0]), [...GRAND_TOUR])
  assert.ok(went.every((w) => w[1] === 9))
  assert.deepEqual(said.filter((n) => n && typeof n === 'object').map((n) => n.text), GRAND_TOUR.map((id) => 'note of ' + id))
  assert.throws(() => g.start('nope'), /short, full, grand/)
})
