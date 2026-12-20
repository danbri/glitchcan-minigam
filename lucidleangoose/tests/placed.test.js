// Placed scenes (engine/placed-scenes.js; docs/multiverse-20261215.md section 0a): the registry, links,
// gate, event triggers, ambience weight and the activation state machine, with no browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import { LABEL_REACH_MAX, PLACED, eventDue, eyeLabels, gateOpen, lookWeight, placedAt, placedBodies, placedLabels, placedLink, placedOn, placedStates, retiredRoute, solarHour, standInRing, surfaceDistance } from '../src/engine/placed-scenes.js'
import { readFileSync } from 'node:fs'
import { SITES, multiversePlaces } from '../src/multiverse.js'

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

test('Placed scenes: the map and list_places give them as places on their Earth', () => {
  const all = multiversePlaces([{ id: 'moglob', name: 'Moglob', place: 'London' }])
  const rows = all.places.filter((p) => p.kind === 'placed')
  // The wizard battle and the rooftop stand are gated (tests/one-earth.test.js): not listed while their variables do
  // not hold. The patrol is on both Earths: a row on each.
  assert.deepEqual(rows.map((p) => p.id), ['placed/whale', 'placed/fox-fight', 'placed/squibb-patrol', 'placed/squibb-patrol@earth-1', 'placed/squibb-hearth', 'placed/jellyfish', 'placed/picture-house'])
  const bodies = Object.fromEntries(rows.map((r) => [r.id, r.body]))
  assert.deepEqual(bodies, { 'placed/whale': 'earth', 'placed/fox-fight': 'earth', 'placed/squibb-patrol': 'earth', 'placed/squibb-patrol@earth-1': 'earth-1', 'placed/squibb-hearth': 'earth-1', 'placed/jellyfish': 'earth', 'placed/picture-house': 'earth-1' })
  for (const r of rows) {
    assert.equal(r.crs, 'EPSG:4326')
    assert.equal(r.route, 'moglob')
    // a row on Earth -1 is at Earth -1's lon, on an Earth -1 site, and its link names the body
    assert.equal(SITES[r.site].body, r.body, r.id)
    assert.equal(r.link.includes('body=earth-1'), r.body === 'earth-1', r.id)
    if (r.body === 'earth-1') assert.ok(r.lon * byId(r.id.replace(/^placed\/|@.*$/g, '')).anchor.lon < 0, r.id)
  }
  const hearth = rows.find((r) => r.id === 'placed/squibb-hearth')
  assert.equal(hearth.site, 'stromboli-1')
  assert.equal(hearth.link, '#moglob?view=aerial&lon=-15.211&lat=38.7937&body=earth-1&range=260&heading=200&pitch=35')
  assert.equal(hearth.events.find((e) => e.id === 'breathe').link, hearth.link + '&event=squibb-hearth.breathe')
  const pictureHouse = rows.find((r) => r.id === 'placed/picture-house')
  assert.equal(pictureHouse.name, 'Lucid Goose Picture House')
  assert.equal(pictureHouse.site, 'hampstead-heath-1')
  assert.equal(pictureHouse.link, '#moglob?view=aerial&lon=0.1658&lat=51.5615&body=earth-1&range=46&heading=334&pitch=20')
  assert.equal(pictureHouse.lon, SITES[pictureHouse.site].lon)
  assert.equal(pictureHouse.lat, SITES[pictureHouse.site].lat)
  assert.equal(byId('picture-house').anchor.on, 'ground')
  const old = '#moglob?view=aerial&lon=0.020843&lat=51.502137&body=earth-1&height=6.5'
  assert.equal(retiredRoute(old + '&range=46&heading=334&pitch=20&panel=cinema'), pictureHouse.link + '&panel=cinema')
  assert.equal(retiredRoute(old + '&range=34&heading=346&pitch=7&show=lift'), pictureHouse.link.split('&range')[0] + '&range=34&heading=346&pitch=7&show=lift')
  assert.equal(retiredRoute(old + '&range=120&heading=334&pitch=20'), null)
  assert.equal(retiredRoute(pictureHouse.link), null)
  // the patrol's Earth row keeps its link (the #moglob testbed); its Earth -1 row is the same view in the mirror
  assert.equal(rows.find((r) => r.id === 'placed/squibb-patrol').link, '#moglob?view=aerial&lon=-0.019498&lat=51.504902&range=420&heading=200&pitch=25')
  assert.equal(rows.find((r) => r.id === 'placed/squibb-patrol@earth-1').link, '#moglob?view=aerial&lon=0.019498&lat=51.504902&body=earth-1&range=420&heading=160&pitch=25')
  assert.equal(rows[0].site, 'greenland-dock')
  assert.equal(rows[1].site, 'hampstead-heath')
  assert.equal(rows[1].approximate, true)
  // the encounter with Crumble is a fox-fight event with its own link (docs/agent-physics-20261215.md, section 3)
  const crumble = rows[1].events.find((e) => e.id === 'crumble')
  assert.equal(crumble.name, 'Crumble and the fox pack')
  assert.equal(crumble.link, placedLink(byId('fox-fight')) + '&event=fox-fight.crumble')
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

test('One Earth: old scene routes open their places (#arctic, #sparring), with chapters and matchups as events', async () => {
  const { retiredRoute, parseEvents, withEvents } = await import('../src/engine/placed-scenes.js')
  assert.equal(retiredRoute('#arctic'), placedLink(byId('whale')))
  assert.equal(retiredRoute('#arctic?act=roll'), placedLink(byId('whale')) + '&event=whale.roll')
  assert.equal(retiredRoute('#arctic?act=nonsense'), placedLink(byId('whale')))
  assert.equal(retiredRoute('#sparring?match=red&view=silver'), placedLink(byId('fox-fight')) + '&event=fox-fight.bout-red,fox-fight.pick-silver')
  assert.equal(retiredRoute('#sparring?match=wild'), placedLink(byId('fox-fight')) + '&event=fox-fight.bout')
  assert.equal(retiredRoute('#moglob'), null)
  // Every other key #moglob reads stays, as written (2026-12-15: sexpr and grab were dropped)
  assert.equal(retiredRoute('#arctic?act=roll&sexpr'), placedLink(byId('whale')) + '&sexpr&event=whale.roll')
  assert.equal(retiredRoute('#sparring?grab&view=silver'), placedLink(byId('fox-fight')) + '&grab&event=fox-fight.pick-silver')
  assert.equal(retiredRoute('#sparring?match=red&grab&sexpr'), placedLink(byId('fox-fight')) + '&grab&sexpr&event=fox-fight.bout-red')
  assert.equal(
    retiredRoute('#arctic?live=source&panel=anatomy&vars=met_whale:true&time=2026-12-14T00:00Z&comp=bloom&tier=quest'),
    placedLink(byId('whale')) + '&live=source&panel=anatomy&vars=met_whale:true&time=2026-12-14T00:00Z&comp=bloom&tier=quest',
  )
  // the route's own keys become events or go; the link's own keys win; keys #moglob does not read go
  assert.equal(retiredRoute('#sparring?body&match=wild'), placedLink(byId('fox-fight')) + '&event=fox-fight.bout')
  assert.equal(retiredRoute('#arctic?lon=1&range=9&view=street&chars=150'), placedLink(byId('whale')))
  assert.equal(retiredRoute('#arctic?act=roll&event=whale.roll,whale.dive'), placedLink(byId('whale')) + '&event=whale.roll,whale.dive')
  // every kept key is one #moglob reads (url-keys.js)
  const { URL_KEYS, keyFor } = await import('../src/engine/url-keys.js')
  for (const k of URL_KEYS) {
    const out = retiredRoute('#arctic?' + k.key + '=1')
    const kept = new URLSearchParams(out.split('?')[1]).has(k.key) && !new URLSearchParams(placedLink(byId('whale')).split('?')[1]).has(k.key)
    assert.equal(kept, keyFor('moglob', k.key) && !['act', 'view', 'lon', 'lat', 'point', 'height', 'alt', 'range', 'heading', 'pitch', 'body', 'place', 'follow', 'event'].includes(k.key), k.key)
  }
  assert.deepEqual(parseEvents('whale.roll,bad,x.y.z,fox-fight.bout-red'), [
    { id: 'whale', event: 'roll' },
    { id: 'fox-fight', event: 'bout-red' },
  ])
  assert.equal(withEvents('#moglob?view=aerial&event=whale.roll&lon=1', [{ id: 'fox-fight', event: 'pick-silver' }]), '#moglob?view=aerial&lon=1&event=fox-fight.pick-silver')
  assert.equal(withEvents('#moglob?event=whale.roll', []), '#moglob')
})

test('One Earth: a requested event fires when the scene shows, after the triggered ones; manual events never trigger', () => {
  const s = placedStates([byId('fox-fight')])
  assert.equal(s.request('fox-fight', 'bout-red'), true)
  assert.equal(s.request('fox-fight', 'no-such'), false)
  assert.equal(s.request('nowhere', 'bout'), false)
  const at = (d) => new Map([['fox-fight', d]])
  // far: nothing fires, the request waits
  assert.deepEqual(s.update(at(5000)).filter((a) => a.type === 'event'), [])
  s.update(at(5))
  s.loaded('fox-fight')
  const fired = s.update(at(5)).filter((a) => a.type === 'event').map((a) => a.event)
  // the arrival's bout, then the link's matchup (which wins); manual matchups do not trigger by themselves
  assert.deepEqual(fired, ['bout', 'bout-red'])
  assert.deepEqual(s.update(at(5)).filter((a) => a.type === 'event'), [])
  // freed past leave: a pending request is dropped
  s.request('fox-fight', 'pick-silver')
  s.update(at(5000))
  assert.deepEqual(s.get('fox-fight').requested, [])
})

test('One Earth: share links carry events and a roof height (time-place.js)', async () => {
  const { readShare, shareHash, shareOf } = await import('../src/time-place.js')
  const r = readShare('#moglob?view=aerial&lon=-0.020109&lat=51.502598&height=157.8&range=80&event=whale.roll,fox-fight.bout-red')
  assert.deepEqual(r.events, [
    { id: 'whale', event: 'roll' },
    { id: 'fox-fight', event: 'bout-red' },
  ])
  assert.equal(r.go.height_m, 157.8)
  // A target well above the ground keeps its height in the link; a street view does not.
  const roof = shareOf({ route: '#moglob', target: { lon: -0.020109, lat: 51.502598, height_m: 157.8, above_ground_m: 152 }, camera: { range: 80, heading_deg: 350, pitch_deg: 8 } }, 'moglob')
  assert.equal(roof.height, 157.8)
  assert.match(shareHash(roof), /height=157\.8/)
  const street = shareOf({ route: '#moglob', target: { lon: -0.02, lat: 51.5, height_m: 5, above_ground_m: 1 }, camera: { range: 30 } }, 'moglob')
  assert.equal(street.height, undefined)
  const ev = shareOf({ route: '#moglob', target: { lon: -0.16, lat: 51.57 }, camera: {}, placed_events: [{ id: 'fox-fight', event: 'bout-red' }] }, 'moglob')
  assert.match(shareHash(ev), /event=fox-fight\.bout-red/)
})

test('One Earth: the water takes any placed whale (gpu-ocean.js whaleFrame)', async () => {
  const { whaleFrame } = await import('../src/engine/gpu-ocean.js')
  const { Group } = await import('three')
  const data = new Float32Array(152)
  whaleFrame(null, data)
  assert.equal(data[151], 0)
  // an anchor 0.1 world units a metre, turned 90 degrees about y, at (50, 2, -30)
  const g = new Group()
  g.scale.setScalar(0.1)
  g.rotation.y = Math.PI / 2
  g.position.set(50, 2, -30)
  whaleFrame(g, data)
  const [ox, oz, xx, xz, zx, zz, k, on] = data.subarray(144, 152)
  assert.equal(on, 1)
  assert.ok(Math.abs(ox - 50) < 1e-5 && Math.abs(oz + 30) < 1e-5)
  assert.ok(Math.abs(k - 10) < 1e-4, k)
  // local +x points along world -z after a quarter turn about y
  assert.ok(Math.abs(xx) < 1e-6 && Math.abs(xz + 1) < 1e-6, [xx, xz])
  assert.ok(Math.abs(zx - 1) < 1e-6 && Math.abs(zz) < 1e-6, [zx, zz])
})

// The jellyfish capture showed "Crumble" over "Breach": Moglob's street character's name (updateViewButton, on any
// tool call) and the whale's chapter left in #place when the focus moved to the jellyfish. Then (2026-12-15) above
// Stromboli the labels said "Crumble", "Canary Wharf", "Patrol": the street's labels with nothing placed in focus.
// eyeLabels gives the labels from what is under the eye only; main.js showLabels is their one writer in #moglob.
test('Labels under the eye: every placed scene shows its own name and place, not the street character or the last scene', () => {
  const home = { labels: { title: 'Crumble', sequence: 'Canary Wharf', place: 'Patrol' }, lon: -0.0195, lat: 51.5049, body: 'earth', radius_m: 1500, up_m: 150 }
  for (const p of PLACED) {
    // each scene on its own body (Earth -1: lon negated, its own sites)
    const ctx = { body: p.body, bodyName: p.body === 'earth-1' ? 'Earth -1' : 'Earth', world: 'Moglob', home, sites: Object.values(SITES) }
    const at = placedAt(p)
    const focus = { id: p.id, name: p.name, place: p.place }
    for (const l of [placedLabels(focus, home.labels), eyeLabels({ ...ctx, focus, eye: { ...at, h: 50 } })]) {
      assert.equal(l.title, p.name, p.id)
      assert.equal(l.sequence, p.place, p.id)
      // no label is carried over from the scene before (the whale's 'Breach') or from the world
      assert.equal(l.place, '', p.id)
    }
    // Near the scene but not in it (no focus): the site under the eye, never the street's labels.
    const near = eyeLabels({ ...ctx, eye: { ...at, h: 3000 } })
    assert.notEqual(near.title, 'Crumble', p.id)
    assert.equal(near.place, '', p.id)
    if (!p.site.startsWith('canary-wharf')) assert.equal(near.title, SITES[p.site].name, p.id)
  }
  assert.equal(placedLabels(null, home.labels), home.labels)
})

test('Labels under the eye: world-level views far from any placed scene', () => {
  const home = { labels: { title: 'Crumble', sequence: 'Canary Wharf', place: 'Patrol' }, lon: -0.0195, lat: 51.5049, body: 'earth', radius_m: 1500, up_m: 150 }
  const ctx = { body: 'earth', bodyName: 'Earth', world: 'Moglob', home, sites: Object.values(SITES) }
  const at = (lon, lat, h, extra = {}) => eyeLabels({ ...ctx, ...extra, eye: { lon, lat, h } })
  // above Stromboli (the reported case): 4 km up over the crater, and 6 km to the side
  assert.deepEqual(at(15.211, 38.7937, 4000), { title: 'Stromboli', sequence: 'Earth', place: '' })
  assert.deepEqual(at(15.211, 38.85, 4000), { title: 'Stromboli', sequence: 'Earth', place: '' })
  // far from everything: the mid Atlantic, the Alps, the Sahara at street and at aircraft height: the world and the body
  for (const [lon, lat] of [[-30, 40], [8, 46.5], [5, 23]])
    for (const h of [100, 9000]) assert.deepEqual(at(lon, lat, h), { title: 'Moglob', sequence: 'Earth', place: '' }, [lon, lat, h].join())
  // from orbit over London: no site is under the eye (reach is at most LABEL_REACH_MAX)
  assert.deepEqual(at(-0.0195, 51.5049, 20e6), { title: 'Moglob', sequence: 'Earth', place: '' })
  assert.deepEqual(at(-0.0195, 51.5049, LABEL_REACH_MAX * 2), { title: 'Moglob', sequence: 'Earth', place: '' })
  // high over Canary Wharf, out of the street: the site, not the character
  assert.deepEqual(at(-0.0195, 51.5049, 3000), { title: 'Canary Wharf', sequence: 'Earth', place: '' })
  // on the street: the street's own labels (Crumble on patrol)
  assert.deepEqual(at(-0.019, 51.5045, 60), home.labels)
  // Hampstead, 1 km up and out of the fox glade's focus: the site
  assert.equal(at(-0.1645, 51.5733, 1000).title, 'Hampstead Heath')
  // Earth -1: the street of Earth is not there; its own site and body name
  assert.deepEqual(at(0.0195, 51.5049, 300, { body: 'earth-1', bodyName: 'Earth -1' }), { title: 'Canary Wharf, Earth -1', sequence: 'Earth -1', place: '' })
  // a shown scene with no focus within its label_m (the wizard battle on the Bank East roofs, inside the street's
  // home circle): the scene's labels, not Crumble's; outside label_m, or not shown (gate shut), never the scene
  const wiz = byId('wizard-battle')
  assert.deepEqual(at(-0.020109, 51.502598, 200, { shown: [{ entry: wiz, distance: 90 }] }), { title: wiz.name, sequence: wiz.place, place: '' })
  assert.equal(at(-0.020109, 51.502598, 200, { shown: [{ entry: wiz, distance: 900 }] }).title, 'Canary Wharf')
  assert.equal(at(-0.020109, 51.502598, 200).title, 'Canary Wharf')
  for (const p of PLACED) assert.ok((p.label_m ?? p.focus_m) > 0, p.id + ': a scene needs label_m or focus_m to be named')
  // before the first frame (no eye yet): the home labels, as load() wrote them
  assert.deepEqual(eyeLabels({ ...ctx, eye: null }), home.labels)
})

test('main.js: one writer of the labels in a globe world (showLabels), fed by eyeLabels', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8')
  const focusFn = main.slice(main.indexOf('function placedFocus('), main.indexOf('// Where the world'))
  // the labels are written before the whale's panel, which then writes its live chapter into #place
  assert.ok(focusFn.indexOf('showLabels(world, true)') > 0 && focusFn.indexOf('showLabels(world, true)') < focusFn.indexOf('whaleUI.set(world)'))
  assert.doesNotMatch(focusFn, /textContent =/)
  const fn = main.slice(main.indexOf('function labelsUnderEye('), main.indexOf('function navigate('))
  assert.match(fn, /eyeLabels\(\{ focus: placed\.focus\(\), eye/)
  // the street's character name and the viewpoint labels go into the home labels in a globe world
  const button = main.slice(main.indexOf('function updateViewButton('), main.indexOf("$('#patrol-view').onclick"))
  assert.match(button, /labelHome\.labels\.title = avatarName\(active\)/)
  assert.match(button, /Object\.assign\(player\.world\.labelHome\.labels/)
})

test('Section 0h (accepted 2026-12-16): which Earth each placed scene is on, and the loader frees it on the other', () => {
  const on = Object.fromEntries(PLACED.map((p) => [p.id, placedBodies(p)]))
  assert.deepEqual(on, {
    whale: ['earth'],
    'fox-fight': ['earth'],
    'wizard-battle': ['earth-1'],
    'squibb-patrol': ['earth', 'earth-1'],
    'rooftop-stand': ['earth-1'],
    'squibb-hearth': ['earth-1'],
    jellyfish: ['earth'],
    'picture-house': ['earth-1'],
  })
  assert.equal(placedOn(byId('whale'), 'earth-1'), false)
  assert.equal(placedOn(byId('squibb-hearth'), 'earth'), false)
  assert.equal(placedOn(byId('squibb-patrol'), 'earth-1'), true)
  // worlds/placed.js gives a scene on another body the distance Infinity: it never loads there, and frees on a crossing.
  const s = placedStates([byId('squibb-hearth')])
  assert.deepEqual(s.update(new Map([['squibb-hearth', Infinity]])), [])
  assert.deepEqual(s.update(new Map([['squibb-hearth', 100]])), [{ type: 'load', id: 'squibb-hearth' }])
  s.loaded('squibb-hearth')
  assert.deepEqual(s.update(new Map([['squibb-hearth', Infinity]])), [{ type: 'free', id: 'squibb-hearth' }])
  // The rooftop stand's link on Earth -1: the apex as lon, lat, height (a point= would frame Earth's frame point,
  // which Earth -1's mirror draws 2.7 km away); the heading mirrored.
  assert.equal(placedLink(byId('rooftop-stand'), { gate: true }), '#moglob?view=aerial&lon=0.019477&lat=51.504931&height=238.8&body=earth-1&range=95&heading=135&pitch=8&vars=rooftop_stand:true')
  assert.deepEqual(placedAt(byId('squibb-hearth')), { lon: -15.211, lat: 38.7937 })
  assert.deepEqual(placedAt(byId('whale')), { lon: byId('whale').anchor.lon, lat: byId('whale').anchor.lat })
})
