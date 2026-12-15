// Placed scenes (engine/placed-scenes.js; docs/multiverse-20261215.md section 0a): the registry, links,
// gate, event triggers, ambience weight and the activation state machine, with no browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import { PLACED, eventDue, gateOpen, lookWeight, placedLink, placedStates, solarHour, standInRing, surfaceDistance } from '../src/engine/placed-scenes.js'
import { multiversePlaces } from '../src/multiverse.js'

const byId = (id) => PLACED.find((p) => p.id === id)

test('Placed scenes: the whale in Greenland Dock and the fox fight in Ken Wood, on Earth, with sane radii', () => {
  const whale = byId('whale'),
    foxes = byId('fox-fight')
  assert.equal(whale.body, 'earth')
  // Greenland Dock (OSM way 259674282 centroid) is about 1.8 km from One Canada Square.
  const dock = surfaceDistance(whale.anchor.lon, whale.anchor.lat, -0.0195, 51.5049)
  assert.ok(dock > 1500 && dock < 2100, dock)
  // Ken Wood is about 12 km away, and the two scenes never load together.
  const apart = surfaceDistance(whale.anchor.lon, whale.anchor.lat, foxes.anchor.lon, foxes.anchor.lat)
  assert.ok(apart > 11000, apart)
  for (const p of PLACED) {
    assert.ok(p.radius_m.leave > p.radius_m.enter, p.id + ' hysteresis')
    assert.ok(p.look.outer_m > p.look.inner_m)
    assert.ok(p.radius_m.leave < apart / 2)
  }
})

test('Placed scenes: links are free #moglob views at the anchor', () => {
  assert.equal(placedLink(byId('whale')), '#moglob?view=aerial&lon=-0.03756&lat=51.49499&range=40&heading=200&pitch=10')
  assert.match(placedLink(byId('fox-fight')), /^#moglob\?view=aerial&lon=-0\.1645&lat=51\.5733&range=7&/)
})

test('Placed scenes: the map and list_places give them as places on Earth', () => {
  const all = multiversePlaces([{ id: 'moglob', name: 'Moglob', place: 'London' }])
  const rows = all.places.filter((p) => p.kind === 'placed')
  // The wizard battle is gated (tests/one-earth.test.js): not listed while ready_for_wizards does not hold.
  assert.deepEqual(rows.map((p) => p.id), ['placed/whale', 'placed/fox-fight', 'placed/squibb-hearth'])
  for (const r of rows) {
    assert.equal(r.body, 'earth')
    assert.equal(r.crs, 'EPSG:4326')
    assert.equal(r.route, 'moglob')
  }
  assert.equal(rows[0].site, 'greenland-dock')
  assert.equal(rows[1].site, 'hampstead-heath')
  assert.equal(rows[1].approximate, true)
  // Without the moglob world (a build without it) there is nowhere to place them.
  assert.equal(multiversePlaces([]).places.filter((p) => p.kind === 'placed').length, 0)
})

test('Placed scenes: gate, ambience weight, solar hour and event triggers', () => {
  assert.equal(gateOpen({ gate: null }), true)
  const wizard = { gate: { var: 'ready_for_wizards', equals: true } }
  assert.equal(gateOpen(wizard, {}), false)
  assert.equal(gateOpen(wizard, { ready_for_wizards: true }), true)
  assert.equal(gateOpen(wizard, new Map([['ready_for_wizards', true]])), true)
  const look = { inner_m: 50, outer_m: 450 }
  assert.equal(lookWeight(look, 10), 1)
  assert.equal(lookWeight(look, 500), 0)
  assert.equal(lookWeight(look, 250), 0.5)
  assert.equal(solarHour(Date.UTC(2026, 11, 15, 12), 15), 13)
  assert.equal(solarHour(Date.UTC(2026, 11, 15, 0), -30), 22)
  assert.equal(eventDue({ near_m: 60 }, { distance: 50 }), true)
  assert.equal(eventDue({ near_m: 60 }, { distance: 70 }), false)
  // Dusk to dawn wraps past midnight.
  assert.equal(eventDue({ hours: [17, 7] }, { distance: 0, hour: 23 }), true)
  assert.equal(eventDue({ hours: [17, 7] }, { distance: 0, hour: 12 }), false)
  assert.equal(eventDue({ var: { var: 'met_fox' } }, { distance: 0, vars: { met_fox: 1 } }), true)
})

test('Placed scenes: enter loads, the edge band keeps, leave frees; the gate holds a scene back', () => {
  const s = placedStates(PLACED)
  const at = (whale, foxes = 1e6) => new Map([['whale', whale], ['fox-fight', foxes]])
  assert.deepEqual(s.update(at(5000)), [])
  assert.deepEqual(s.update(at(800)), [{ type: 'load', id: 'whale' }])
  // Still loading: no second load.
  assert.deepEqual(s.update(at(700)), [])
  assert.equal(s.loaded('whale'), 'active')
  // Within 150 m the breach event fires once, and again only after leaving past 400 m.
  assert.deepEqual(s.update(at(100)), [{ type: 'event', id: 'whale', event: 'breach' }])
  assert.deepEqual(s.update(at(90)), [])
  assert.deepEqual(s.update(at(500)), [])
  assert.deepEqual(s.update(at(100)), [{ type: 'event', id: 'whale', event: 'breach' }])
  // Past enter (900) but inside leave (1300): kept, hidden, idle for the governor.
  assert.deepEqual(s.update(at(1000)), [{ type: 'hide', id: 'whale' }])
  assert.deepEqual(s.idle().map((r) => r.id), ['whale'])
  assert.deepEqual(s.update(at(850)), [{ type: 'show', id: 'whale' }])
  assert.deepEqual(s.update(at(1400)), [{ type: 'free', id: 'whale' }])
  assert.equal(s.get('whale').loads, 1)
  assert.equal(s.get('whale').frees, 1)
  // No room under the budget: deferred, then loaded when room comes.
  assert.deepEqual(s.update(at(800), { room: () => false }), [])
  assert.equal(s.get('whale').state, 'deferred')
  assert.deepEqual(s.update(at(800)), [{ type: 'load', id: 'whale' }])
  // The governor frees a kept scene.
  s.loaded('whale')
  s.update(at(1100))
  s.freed('whale')
  assert.equal(s.get('whale').state, 'away')
  // A gated scene waits for its story variable.
  const gated = placedStates([{ ...byId('whale'), id: 'wizards', gate: { var: 'ready_for_wizards', equals: true }, events: [] }])
  assert.deepEqual(gated.update(new Map([['wizards', 10]])), [])
  assert.deepEqual(gated.update(new Map([['wizards', 10]]), { vars: { ready_for_wizards: true } }), [{ type: 'load', id: 'wizards' }])
})

test('Placed scenes: a stand-in wood ring round an anchor with the glade left open', () => {
  const { ring, holes } = standInRing([100, -50], 170, 14)
  assert.equal(ring.length, 56)
  assert.equal(holes.length, 1)
  for (let i = 0; i < ring.length; i += 2) {
    const r = Math.hypot(ring[i] - 100, ring[i + 1] + 50)
    assert.ok(r > 170 * 0.8 && r < 170 * 1.2, r)
  }
})

test('Placed scenes: the globe frame holds a place 1,800 km away (Stromboli) to the millimetre', async () => {
  const { DOCKLANDS, globeFrame, localFrame } = await import('../src/engine/geo-frame.js')
  const g = globeFrame(localFrame(DOCKLANDS), { scale: 0.1 })
  // The summit of Stromboli (approximate) at 924 m.
  const p = g.point(15.2114, 38.7936, 924)
  assert.ok(Math.hypot(p[0], p[2]) > 1.5e6)
  const q = g.geodetic(p)
  assert.ok(Math.abs(q.lon - 15.2114) * 111e3 * Math.cos((38.79 * Math.PI) / 180) < 0.001)
  assert.ok(Math.abs(q.lat - 38.7936) * 111e3 < 0.001)
  assert.ok(Math.abs(g.altitude(p) - 924) < 0.001)
})

test('Earth -1: a body that mirrors Earth; links name it and round-trip', async () => {
  const { BODIES, mirrorOf } = await import('../src/engine/crs.js')
  const { readShare, shareHash, shareFromView } = await import('../src/time-place.js')
  assert.equal(BODIES['earth-1'].mirror_of, 'earth')
  assert.equal(BODIES['earth-1'].a, BODIES.earth.a)
  const m = mirrorOf('earth-1')
  assert.equal(m.of.id, 'earth')
  assert.equal(m.lon(0.0195), -0.0195)
  assert.equal(m.heading(110), 250)
  assert.equal(m.heading(0), 0)
  assert.equal(mirrorOf('earth'), null)
  const hash = '#moglob?view=aerial&body=earth-1&lon=0.0195&lat=51.5049&range=900&heading=110&pitch=25'
  const s = readShare(hash)
  assert.equal(s.body, 'earth-1')
  assert.deepEqual(s.go, { lon: 0.0195, lat: 51.5049, range_m: 900, heading_deg: 110, pitch_deg: 25, body: 'earth-1' })
  // A get_view on Earth -1 gives the body in its link.
  const view = { globe: { body: 'earth-1' }, target: { lon: 0.0195, lat: 51.5049 }, camera: { range: 900, heading_deg: 110, pitch_deg: 25 } }
  const share = shareFromView(view, 'moglob')
  assert.equal(share.body, 'earth-1')
  assert.equal(shareHash({ ...share, route: 'moglob', view: 'aerial' }), hash)
  // Earth links stay as they were (no body key).
  assert.equal(readShare('#moglob?lon=1&lat=2').body, undefined)
  const all = multiversePlaces([{ id: 'moglob', name: 'Moglob', place: 'London' }])
  const mirror = all.places.find((p) => p.id === 'moglob@earth-1')
  assert.equal(mirror.body, 'earth-1')
  assert.equal(mirror.link, hash)
  assert.ok(all.bodies.some((b) => b.id === 'earth-1'))
})

test('Placed scenes: the ambience weight follows the state of the same update (no stale 0 after show)', () => {
  const s = placedStates(PLACED.filter((p) => p.id === 'whale'))
  const at = (d) => new Map([['whale', d]])
  s.update(at(40))
  assert.equal(s.loaded('whale'), 'active')
  s.update(at(40))
  assert.equal(s.get('whale').weight, 1)
  s.update(at(1000)) // past enter: kept, no weight
  assert.equal(s.get('whale').state, 'kept')
  assert.equal(s.get('whale').weight, 0)
  s.update(at(40)) // shown again: weight in the same update
  assert.equal(s.get('whale').state, 'active')
  assert.equal(s.get('whale').weight, 1)
})
