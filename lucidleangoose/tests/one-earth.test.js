// One Earth (docs/multiverse-20261215.md, sections 0a and 0b): story variables and the gate of the wizard
// battle, the vars= link key, the gated place on the map. No browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createStoryVars, parseStoryValue, storyVars } from '../src/engine/story-vars.js'
import { PLACED, gateOpen, placedLink, placedStates } from '../src/engine/placed-scenes.js'
import { multiversePlaces } from '../src/multiverse.js'
import { readShare, shareHash, shareOf } from '../src/time-place.js'

const byId = (id) => PLACED.find((p) => p.id === id)

test('Story variables: names, values, change events, removal', () => {
  const v = createStoryVars()
  const seen = []
  v.on((k, x) => seen.push([k, x]))
  assert.equal(v.set('ready_for_wizards', true), true)
  v.set('ready_for_wizards', true) // no change, no event
  v.set('earth', -1)
  assert.deepEqual(v.all(), { ready_for_wizards: true, earth: -1 })
  assert.throws(() => v.set('1bad', true), /name/)
  assert.throws(() => v.set('x', NaN), /finite/)
  assert.throws(() => v.set('x', {}), /boolean/)
  assert.equal(v.remove('earth'), true)
  assert.equal(v.remove('earth'), false)
  assert.deepEqual(seen, [['ready_for_wizards', true], ['earth', -1], ['earth', undefined]])
  assert.equal(parseStoryValue('true'), true)
  assert.equal(parseStoryValue('false'), false)
  assert.equal(parseStoryValue('-1'), -1)
  assert.equal(parseStoryValue('Frost'), 'Frost')
  assert.equal(parseStoryValue(' '), ' ')
})

test('vars= in a link: booleans and numbers round-trip; text and lists are left out', () => {
  const hash = shareHash({ route: 'moglob', view: 'aerial', lon: -0.0201, lat: 51.5026, vars: { ready_for_wizards: true, earth: -1, who: 'x' } })
  assert.match(hash, /vars=ready_for_wizards:true,earth:-1$/)
  const s = readShare(hash)
  assert.deepEqual(s.vars, { ready_for_wizards: true, earth: -1 })
  // A link with no vars has no vars field (the share round trip of tests/controls.test.js).
  assert.equal('vars' in readShare('#moglob?view=aerial&lon=0&lat=51'), false)
  assert.deepEqual(readShare('#moglob?vars=a:1;2,b:true').vars, { b: true })
  // get_view's story_vars go into the share state.
  const share = shareOf({ route: '#moglob', target: { lon: 0, lat: 51 }, camera: { range: 10 }, story_vars: { ready_for_wizards: true } }, 'moglob')
  assert.deepEqual(share.vars, { ready_for_wizards: true })
})

test('Wizard battle: placed at Canary Wharf in the Docklands frame, behind ready_for_wizards', () => {
  const p = byId('wizard-battle')
  assert.equal(p.anchor.frame, 'docklands')
  assert.equal(p.gate.var, 'ready_for_wizards')
  assert.equal(gateOpen(p, {}), false)
  assert.equal(gateOpen(p, { ready_for_wizards: true }), true)
  assert.equal(gateOpen(p, new Map([['ready_for_wizards', false]])), false)
  // On Earth -1 (section 0h, accepted 2026-12-16): lon and heading are Earth -1's, the roof height as height=.
  assert.equal(p.body, 'earth-1')
  assert.equal(placedLink(p), '#moglob?view=aerial&lon=0.020109&lat=51.502598&height=157.8&body=earth-1&range=80&heading=10&pitch=8')
  assert.equal(placedLink(p, { gate: true }), '#moglob?view=aerial&lon=0.020109&lat=51.502598&height=157.8&body=earth-1&range=80&heading=10&pitch=8&vars=ready_for_wizards:true')
  // Earth's link of the same anchor stays the frame point.
  assert.equal(placedLink(p, { body: 'earth' }), '#moglob?view=aerial&point=-35.45,157.8,257.35&range=80&heading=350&pitch=8')
  // The state machine holds it back until the gate opens, and frees it when the gate shuts.
  const m = placedStates([p])
  const near = new Map([['wizard-battle', 50]])
  assert.deepEqual(m.update(near, { vars: {} }), [])
  assert.deepEqual(m.update(near, { vars: { ready_for_wizards: true } }), [{ type: 'load', id: 'wizard-battle' }])
  assert.equal(m.loaded('wizard-battle'), 'active')
  const acts = m.update(near, { vars: { ready_for_wizards: true } })
  assert.deepEqual(acts, [{ type: 'event', id: 'wizard-battle', event: 'clash' }])
  assert.deepEqual(m.update(near, { vars: { ready_for_wizards: false } }), [{ type: 'free', id: 'wizard-battle' }])
})

test('Wizard battle: the map lists it only for those ready to see it', () => {
  const worlds = [{ id: 'moglob', name: 'Moglob', place: 'London' }]
  const ids = (vars) => multiversePlaces(worlds, [], undefined, vars).places.filter((r) => r.kind === 'placed').map((r) => r.id)
  assert.equal(ids(new Map()).includes('placed/wizard-battle'), false)
  assert.equal(ids(new Map([['ready_for_wizards', true]])).includes('placed/wizard-battle'), true)
  // The page's store is the default.
  storyVars.clear()
  assert.equal(ids(undefined).includes('placed/wizard-battle'), false)
  storyVars.set('ready_for_wizards', true)
  const row = multiversePlaces(worlds).places.find((r) => r.id === 'placed/wizard-battle')
  assert.equal(row.gate, 'ready_for_wizards')
  assert.equal(row.site, 'canary-wharf-1')
  assert.equal(row.body, 'earth-1')
  assert.equal(row.lon, 0.020109)
  storyVars.clear()
})

test('Parkie on Earth -1: the same mind, deranged: refuses arrivals, beckons people, flips orders, glitches, walks backwards', async () => {
  const { createParkieMind, DERANGED_LINES } = await import('../src/worlds/parkie-mind.js')
  const mind = createParkieMind({ home: { x: 0, z: 0, yaw: 0 }, beat: [[-8, 0], [8, 0]], seed: 5, temper: 'deranged' })
  const seen = new Set()
  let held = false,
    snapped = 0,
    backwards = 0
  const dt = 1 / 20
  let yaw = mind.state.yaw
  for (let i = 0; i < 20 * 600; i++) {
    const t = i * dt
    const c = t % 60
    const senses = {
      arrivals: c > 10 && c < 18 ? [{ id: 'rank1', x: 6, z: -30 + (c - 10) * 3.5 }] : [],
      passing: c > 30 && c < 45 ? [{ id: 'cab3', x: -2, z: -40 + (c - 30) * 1.5, lane: [-2, 0] }] : [],
      people: t > 300 && t < 304 ? [{ x: mind.state.x + 1, z: mind.state.z + 1 }] : [],
    }
    const x0 = mind.state.x,
      z0 = mind.state.z
    const s = mind.step(dt, senses)
    seen.add(s.action)
    if (s.action === 'flipflop') held ||= !!s.hold
    if (s.action === 'glitch' && Math.abs(Math.atan2(Math.sin(s.yaw - yaw), Math.cos(s.yaw - yaw))) > 1.2) snapped++
    // moving against its facing
    const mx = s.x - x0,
      mz = s.z - z0
    if (Math.hypot(mx, mz) > 1e-4 && mx * Math.sin(s.yaw) + mz * Math.cos(s.yaw) < 0) backwards++
    yaw = s.yaw
    for (const [k, v] of Object.entries(mind.pose(t))) assert.ok(Number.isFinite(v), k)
  }
  for (const a of ['refuse', 'beckon', 'flipflop', 'glitch', 'whack', 'patrol']) assert.ok(seen.has(a), 'did ' + a + ': ' + [...seen])
  for (const a of ['startle', 'waveIn']) assert.ok(!seen.has(a), 'a deranged unit never does ' + a)
  assert.ok(held, 'it holds traffic on a "stop"')
  assert.ok(snapped > 3, 'heading snaps ' + snapped)
  assert.ok(backwards > 50, 'frames walking backwards ' + backwards)
  const said = new Set(Array.from({ length: 40 }, () => mind.say()))
  const all = Object.values(DERANGED_LINES).flat()
  assert.ok([...said].some((l) => !all.includes(l)), 'some lines come out backwards')
  // the same unit turns cranky again in place
  const at = [mind.state.x, mind.state.z]
  mind.setTemper('cranky')
  assert.equal(mind.state.temper, 'cranky')
  assert.deepEqual([mind.state.x, mind.state.z], at)
  assert.throws(() => mind.setTemper('calm'))
})

test("Squibb's home of fire: Stromboli's height tiles, the opening and the cave under the ground", async () => {
  const { readFileSync } = await import('node:fs')
  const { tileAt, tileBounds, tileHeight, mergeWorldBases } = await import('../src/engine/terrain-dem.js')
  const p = byId('squibb-hearth')
  const base = JSON.parse(readFileSync(new URL('../public/terrain/stromboli/base.json', import.meta.url)))
  assert.equal(base.dem.grid, 35)
  assert.match(base.dem.credit, /Copernicus DEM GLO-90/)
  const read = (L, x, y) => {
    const b = readFileSync(new URL(`../public/terrain/stromboli/dem/${L}/${x}/${y}.bin`, import.meta.url))
    return new Int16Array(b.buffer, b.byteOffset, b.byteLength / 2)
  }
  const ground = (lon, lat) => {
    const [x, y] = tileAt(12, lon, lat)
    return tileHeight(read(12, x, y), tileBounds(12, x, y), lon, lat)
  }
  // The crater terrace is about 750 m up (90 m box means smooth it); the summit samples near 870 m.
  const g = ground(p.anchor.lon, p.anchor.lat)
  assert.ok(g > 700 && g < 800, 'terrace ' + g)
  assert.ok(base.highest_level_12_sample.h > 840 && base.highest_level_12_sample.h < 930)
  // The rock stays under the ground: its top is the ground plane UNDER m down (hearth.mjs SLOPE: local x north,
  // z east), and at each distance up to the rock's radius at the ground, all round, it is under the GLO-90 ground.
  const { GROUND, SLOPE, UNDER, ROCK_AT_GROUND, RAMPART, RAMPART_FEET } = await import('../scripts/fields/hearth.mjs')
  assert.equal(GROUND, p.opening.ground_alt_m - p.anchor.alt_m)
  assert.ok(Math.abs(g - p.opening.ground_alt_m) < 2, 'ground at the opening ' + g)
  assert.ok(ROCK_AT_GROUND > RAMPART_FEET[1] + 2, 'the rock reaches past the rampart')
  const groundAt = (north, east) => ground(p.anchor.lon + east / (111320 * Math.cos((p.anchor.lat * Math.PI) / 180)), p.anchor.lat + north / 110574)
  const plane = (north, east) => p.anchor.alt_m + GROUND + SLOPE.x * north + SLOPE.z * east
  for (let r = 0; r <= ROCK_AT_GROUND + 2; r += 4) {
    for (let a = 0; a < 24; a++) {
      const north = r * Math.cos((a / 24) * 2 * Math.PI),
        east = r * Math.sin((a / 24) * 2 * Math.PI)
      const here = groundAt(north, east)
      const top = plane(north, east) - UNDER
      assert.ok(top < here - 0.5, 'at ' + r + ' m, ' + Math.round((a / 24) * 360) + ' deg, the rock top ' + Math.round(top) + ' is not under the ground ' + Math.round(here))
    }
  }
  // The rampart stands out of the ground all round (its crest, at its ring, over the GLO-90 ground), and its feet
  // hold the terrain's hole: the inner foot inside the disc, the outer past the disc and one cell at fine_level
  // (where the hole's edge can fall: terrain.js openings).
  for (let a = 0; a < 24; a++) {
    const north = (RAMPART.major - 3) * Math.cos((a / 24) * 2 * Math.PI),
      east = (RAMPART.major - 3) * Math.sin((a / 24) * 2 * Math.PI)
    const crest = plane(north, east) - RAMPART.sunk + Math.sqrt(RAMPART.minor ** 2 - 9)
    assert.ok(crest > groundAt(north, east) + 2, 'the rampart is out of the ground at ' + Math.round((a / 24) * 360) + ' deg')
  }
  const cell = Math.hypot(180 / 2 ** p.opening.fine_level / 32 * 110574, (180 / 2 ** p.opening.fine_level / 32) * 111320 * Math.cos((p.anchor.lat * Math.PI) / 180))
  assert.ok(RAMPART_FEET[0] < p.opening.radius_m && RAMPART_FEET[1] > p.opening.radius_m + cell, RAMPART_FEET + ' and a cell of ' + cell)
  assert.ok(p.opening.radius_m < 60 && p.opening.min_level >= 12 && p.opening.fine_level >= p.opening.min_level)
  // Merged with another world base: its tiles are read from it, Stromboli's from here.
  const main = { manifest: { dem: { tiles: { 12: [1, 2] } } }, readTile: () => 'main' }
  const here = { manifest: base, readTile: () => 'stromboli' }
  const m = mergeWorldBases([main, here])
  assert.equal(m.readTile(12, 1, 2), 'main')
  const [x, y] = tileAt(12, p.anchor.lon, p.anchor.lat)
  assert.equal(m.readTile(12, x, y), 'stromboli')
  assert.ok(m.manifest.dem.tiles[12].length === 2 + base.dem.tiles[12].length)
})

test('Terrain openings: no triangle with a corner in the disc; the rest of the patch stays', async () => {
  const { patchGeometry } = await import('../src/engine/terrain.js')
  const { enuFrame } = await import('../src/engine/geo-frame.js')
  const frame = enuFrame(15.211, 38.7937)
  const s = 180 / 4096
  const bounds = [15.211 - s / 2, 38.7937 - s / 2, 15.211 + s / 2, 38.7937 + s / 2]
  const args = { bounds, seg: 32, frame, heightAt: () => 700, geoid: () => 40 }
  const whole = patchGeometry(args).index.length
  const opened = patchGeometry({ ...args, openings: [{ lon: 15.211, lat: 38.7937, radius_m: 45 }] }).index.length
  assert.ok(opened < whole && whole - opened <= 3 * 8 * 3, whole + ' -> ' + opened)
})
