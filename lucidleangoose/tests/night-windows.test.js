// Night windows from data (src/engine/night-windows.js; docs/night-windows-data-20261215.md):
// floor parsing, use mapping, occupancy curves, stable seeds, the per-building
// record, the night-use table and the facts the world tools report.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Group, Mesh, BoxGeometry, MeshStandardMaterial } from 'three'
import {
  DEFAULT_INSTANT,
  FLOOR_HEIGHT,
  PODIUM,
  SHARES,
  USE,
  decodeRecord,
  drawnNight,
  floorsOf,
  localClock,
  nightRecord,
  nightTable,
  parseLevels,
  seedOf,
  shareOf,
  sharesAt,
  useOfType,
  windowClock,
} from '../src/engine/night-windows.js'
import { gapMesh } from '../src/worlds/moglob-gap.js'
import { markNightWindows, modelNight } from '../src/engine/place-layers-scene.js'

test('floor counts: OSM building:levels values', () => {
  assert.equal(parseLevels('12'), 12)
  assert.equal(parseLevels(' 7 '), 7)
  assert.equal(parseLevels('3.5'), 3.5)
  assert.equal(parseLevels('12;14'), 14)
  assert.equal(parseLevels('4-6'), 6)
  assert.equal(parseLevels(9), 9)
  for (const bad of [null, undefined, '', 'yes', '0', '-2', 'many', 400, NaN]) assert.equal(parseLevels(bad), null, String(bad))
})

test('floors from data when the floor height is believable, else the use\'s typed floor height', () => {
  // One Canada Square: 235 m, 50 floors (Wikidata P1101) -> 4.7 m floors, data
  assert.deepEqual(floorsOf({ height: 235, levels: 50, use: USE.office }), { floors: 50, floorHeight: 4.7, from: 'data' })
  // a 10-storey block of 31 m
  const flats = floorsOf({ height: 31, levels: '10', use: USE.residential })
  assert.equal(flats.from, 'data')
  assert.equal(flats.floors, 10)
  // levels that give 1.5 m floors are not believed: typed default
  const odd = floorsOf({ height: 30, levels: 20, use: USE.residential })
  assert.equal(odd.from, 'typed')
  assert.equal(odd.floors, Math.round(30 / FLOOR_HEIGHT[USE.residential]))
  // no levels: an office tower of 265 m at 4 m floors
  const tower = floorsOf({ height: 265, use: USE.office })
  assert.deepEqual([tower.floors, tower.from], [66, 'typed'])
  assert.ok(Math.abs(tower.floorHeight - 265 / 66) < 1e-12)
  // never fewer than one floor
  assert.equal(floorsOf({ height: 0.5 }).floors, 1)
})

test('use from the OSM building tag', () => {
  assert.equal(useOfType('apartments'), USE.residential)
  assert.equal(useOfType('house'), USE.residential)
  assert.equal(useOfType('office'), USE.office)
  assert.equal(useOfType('commercial'), USE.office)
  assert.equal(useOfType('hotel'), USE.hotel)
  assert.equal(useOfType('retail'), USE.retail)
  assert.equal(useOfType('parking'), USE.parking)
  assert.equal(useOfType('garages'), USE.parking)
  assert.equal(useOfType('warehouse'), USE.industrial)
  assert.equal(useOfType('school'), USE.civic)
  assert.equal(useOfType('church'), USE.civic)
  assert.equal(useOfType('hospital'), USE.hospital)
  assert.equal(useOfType('roof'), USE.none)
  assert.equal(useOfType('part:apartments'), USE.residential)
  assert.equal(useOfType('Office'), USE.office)
  for (const u of ['yes', 'part:yes', null, '', 'something_new']) assert.equal(useOfType(u), USE.unknown, String(u))
})

test('occupancy: Moglob\'s nightClock shares at a weekday 22:00, and the curves\' shape', () => {
  // Moglob's default (londat docklands/materials.js U.nP): homes .36, offices .30, hotels .48, shops .45
  const s = sharesAt(22, 2)
  assert.deepEqual([s.home, s.office, s.hotel, s.shop], [0.36, 0.3, 0.48, 0.45])
  // offices lit in the working day and early evening, mostly dark after 22:00
  assert.ok(sharesAt(11, 2).office > 0.8)
  assert.ok(sharesAt(19, 2).office > 0.45)
  assert.ok(sharesAt(23.5, 2).office < 0.3)
  // homes: the evening peak, sparse in the small hours
  assert.ok(sharesAt(20.5, 2).home > 0.4)
  assert.ok(sharesAt(3, 2).home < 0.08)
  // hotels: more rooms lit than offices in the evening and late
  for (const h of [20, 22, 23.5]) assert.ok(sharesAt(h, 2).hotel > sharesAt(h, 2).office, String(h))
  // shops lit in shop hours
  assert.ok(sharesAt(13, 2).shop > 0.9 && sharesAt(2, 2).shop < 0.25)
  // weekends: offices darker; Saturday night homes later
  assert.ok(sharesAt(11, 5).office < sharesAt(11, 2).office)
  assert.ok(sharesAt(23, 5).home > sharesAt(23, 2).home)
  // the small hours belong to the evening before (Friday night, read on Saturday 01:00)
  assert.ok(sharesAt(1, 5).home > sharesAt(1, 1).home)
  // linear between hours
  assert.ok(Math.abs(sharesAt(22.5, 2).home - (SHARES.home[22] + SHARES.home[23]) / 2) < 1e-12)
  // every share in 0..1
  for (let h = 0; h < 24; h += 0.25)
    for (let d = 0; d < 7; d++) for (const [k, v] of Object.entries(sharesAt(h, d))) if (typeof v === 'number' && k !== 'hour' && k !== 'dow') assert.ok(v >= 0 && v <= 1, k + ' ' + h + ' ' + d)
})

test('shares by use code; unknown buildings mix homes and offices by height', () => {
  const s = sharesAt(21, 2)
  assert.equal(shareOf(USE.office, s), s.office)
  assert.equal(shareOf(USE.residential, s), s.home)
  assert.equal(shareOf(USE.none, s), 0)
  assert.equal(shareOf(USE.parking, s), s.parking)
  assert.equal(shareOf(USE.unknown, s, 10), s.home)
  assert.equal(shareOf(USE.unknown, s, 200), s.office)
  const mid = shareOf(USE.unknown, s, 45)
  assert.ok(mid > Math.min(s.home, s.office) && mid < Math.max(s.home, s.office))
})

test('the local clock of an instant (London: GMT in December, BST in July)', () => {
  assert.deepEqual(localClock(Date.parse('2026-12-15T19:00Z')), { hour: 19, dow: 1 })
  assert.deepEqual(localClock(Date.parse('2026-07-15T19:00Z')), { hour: 20, dow: 2 })
  assert.deepEqual(localClock(Date.parse('2026-12-15T19:00Z'), 'Australia/Sydney'), { hour: 6, dow: 2 })
  // the default instant is a Wednesday at 22:00 London
  assert.deepEqual(localClock(DEFAULT_INSTANT), { hour: 22, dow: 2 })
})

test('the window clock for the shaders: the world\'s instant, else the default', () => {
  const c = windowClock({ sunInstant: Date.parse('2026-12-15T23:30Z') })
  assert.equal(c.gpu.length, 6)
  assert.ok(Math.abs(c.gpu[5] - sharesAt(23.5, 1).shop) < 1e-6)
  assert.ok(Math.abs(c.gpu[1] - sharesAt(23.5, 1).office) < 1e-6)
  const d = windowClock({})
  assert.ok(Math.abs(d.gpu[0] - 0.36) < 1e-6)
  assert.ok(Math.abs(d.gpu[1] - 0.3) < 1e-6)
  assert.equal(windowClock({}), d, 'cached per minute')
})

test('stable seeds: the same key gives the same seed, and seeds spread', () => {
  assert.equal(seedOf(4711), seedOf('4711'))
  assert.equal(seedOf('riverside-south'), seedOf('riverside-south'))
  const seen = new Set()
  for (let i = 0; i < 2000; i++) {
    const s = seedOf(i)
    assert.ok(s >= 0 && s < 1024 && Number.isInteger(s))
    seen.add(s)
  }
  assert.ok(seen.size > 800, String(seen.size))
})

test('the per-building record fits four Uint16 values and decodes', () => {
  const r = nightRecord({ floors: 50, floorHeight: 4.7, base: 3.8, use: USE.office, podium: true, seed: 1000 })
  assert.ok(r.every((v) => Number.isInteger(v) && v >= 0 && v <= 65535))
  const d = decodeRecord(r)
  assert.equal(d.floors, 50)
  assert.equal(d.floorHeight, 4.7)
  assert.ok(Math.abs(d.base - 3.8) < 0.05)
  assert.equal(d.use, USE.office)
  assert.equal(d.podium, true)
  assert.equal(d.seed, 1000)
  // below the datum (a basement foot) still fits
  assert.ok(Math.abs(decodeRecord(nightRecord({ floors: 1, floorHeight: 3, base: -12 })).base + 12) < 0.05)
  // the shader's flags: code in the low 5 bits, 16 the shop ground floor
  assert.equal(r[3] & 15, USE.office)
  assert.equal(r[3] & PODIUM, PODIUM)
})

test('the night-use table: use, floors and their source per Docklands model building', () => {
  const doc = JSON.parse(readFileSync(new URL('../public/london/night-use.json', import.meta.url), 'utf8'))
  const T = nightTable(doc)
  assert.equal(T.count, doc.counts.rows)
  assert.equal(doc.use.length, T.count)
  assert.equal(doc.levels.length, 2 * T.count)
  // every map.json row is joined to an area.js row
  const map = JSON.parse(readFileSync(new URL('../public/london/map.json', import.meta.url), 'utf8'))
  assert.equal(doc.map.length, map.buildings.length)
  assert.ok(doc.map.every((i) => i >= 0 && i < T.count))
  // the joined row has the drawn building's height
  // (area.js heights are not in night-use.json; map.json's own floor count, when there, equals the table's)
  let agree = 0,
    both = 0
  map.buildings.forEach(([, , fl], j) => {
    const r = T.map(j)
    if (fl > 0 && r.levels) {
      both++
      if (r.levels === fl) agree++
    }
  })
  assert.ok(both > 100 && agree / both > 0.95, agree + '/' + both)
  // use digits decode to known uses
  for (let i = 0; i < T.count; i += 97) {
    const r = T.at(i)
    assert.ok(r.use >= 0 && r.use <= USE.none)
  }
  // coverage near Canary Wharf is recorded and most buildings within 1 km have a use from OSM
  const near = doc.counts.within_1000_m
  assert.ok(near.use / near.buildings > 0.8)
  // no registry or other non-open input
  assert.ok(!doc.inputs.join(' ').includes('registry'))
  assert.equal(doc.licence, 'https://opendatacommons.org/licenses/odbl/1-0/')
})

test('gap buildings carry their record on every vertex (8 bytes a vertex)', () => {
  const rows = [
    [31, 0, 7, [0, 0, 200, 0, 200, 200, 0, 200]],
    [12, 3, 8, [500, 0, 700, 0, 700, 200, 500, 200]],
  ]
  const facts = { 7: { use: USE.residential, podium: true, levels: 10, seed: 5 }, 8: { use: USE.office, podium: false, levels: null, seed: 9 } }
  const layer = gapMesh(rows, () => 4, (r) => facts[r[2]])
  const panel = layer.mesh.geometry.attributes.panel
  assert.ok(panel.array instanceof Uint16Array)
  assert.equal(panel.count, layer.vertices)
  const a = decodeRecord(Array.from(panel.array.slice(0, 4)))
  assert.equal(a.floors, 10)
  assert.equal(a.use, USE.residential)
  assert.equal(a.podium, true)
  assert.ok(Math.abs(a.base - 4) < 0.05)
  assert.ok(Math.abs(a.floorHeight - 3.1) < 0.01)
  // the second building: no levels, an office over 9 m of walls (from its min height 3) -> typed
  const b = decodeRecord(Array.from(panel.array.slice(4 * 8, 4 * 8 + 4)))
  assert.equal(b.use, USE.office)
  assert.equal(b.floors, Math.round(9 / FLOOR_HEIGHT[USE.office]))
  assert.ok(Math.abs(b.base - 7) < 0.05)
  assert.equal(layer.mesh.material.userData.nightWindows, 1)
  // without records: no attribute
  assert.equal(gapMesh(rows, () => 4).mesh.geometry.attributes.panel, undefined)
})

test('a hosted model with no scheme data: an office tower\'s typed default, said so', () => {
  const it = { id: 'riverside-south', height_m: 265 }
  const n = modelNight(it, null)
  assert.equal(n.use, USE.office)
  assert.equal(n.floors, 66)
  assert.equal(n.from, 'typed')
  assert.match(n.floors_from, /typed default/)
  assert.match(n.use_from, /typed default/)
  // a manifest that gives floors and a use
  const m = modelNight({ id: 'x', height_m: 100, floors: 25, use: 'residential' }, null)
  assert.deepEqual([m.floors, m.use, m.from], [25, USE.residential, 'data'])
  assert.match(m.floors_from, /manifest/)
  // the record goes on every vertex of the model's meshes
  const root = new Group()
  root.add(new Mesh(new BoxGeometry(), new MeshStandardMaterial()))
  markNightWindows(root, 1, nightRecord(n))
  const p = root.children[0].geometry.attributes.panel
  assert.equal(p.count, root.children[0].geometry.attributes.position.count)
  assert.equal(decodeRecord(Array.from(p.array.slice(0, 4))).floors, 66)
})

test('features_at facts: London rows, gap rows and cell boxes', () => {
  const night = {
    drawn: [{ floors: 50, floorHeight: 4.7, use: USE.office, podium: false, type: 'office', floorsFrom: 'OSM building:levels' }],
    at: (i) => (i === 3 ? { use: USE.residential, podium: false, levels: 8, levelsFrom: 'OSM building:levels via londat building-keys.json', type: 'apartments' } : null),
  }
  const world = { londonMap: { night, gap: [{ key: 'london-gap:0', h: 25, floor: 0, row: 3 }] } }
  const a = drawnNight(world, { key: 'london-map:0' }, 3.8)
  assert.deepEqual([a.floors, a.use, a.floor_height_m], [50, 'office', 4.7])
  assert.match(a.use_from, /building=office/)
  const g = drawnNight(world, { key: 'london-gap:0' }, 3.8)
  assert.deepEqual([g.floors, g.use], [8, 'residential'])
  assert.match(g.floors_from, /building:levels/)
  const c = drawnNight(world, { key: null, source: 'cell', top_m: 34, unnamed: 'a compact block box (unnamed building)' }, 4)
  assert.equal(c.floors, 10)
  assert.equal(c.use, 'unknown')
  assert.match(c.use_from, /typed default/)
  assert.equal(drawnNight(world, { key: 'other' }, 0), null)
})

test('the mesh shader reads the record and the clock the CPU writes', () => {
  const mesh = readFileSync(new URL('../src/engine/gpu-mesh.js', import.meta.url), 'utf8')
  // record: floors, floor height cm, (base + 100) dm, code + 32 seed (nightRecord)
  assert.match(mesh, /o\.wall=vec4f\(i\.pos\.x,i\.pos\.y-\(\.1\*i\.panel\.z-100\.\),i\.pos\.z,1\.\);/)
  assert.match(mesh, /let fh=select\(3\.75,max\(rec\.y\*\.01,1\.\),has\);/)
  assert.match(mesh, /let usage=select\(0u,w&15u,has\);/)
  assert.match(mesh, /f32\(w>>5u\)/)
  assert.match(mesh, /\(w&16u\)!=0u/)
  // the compact boxes: the cells' 3 m storey and 3 m drop
  assert.match(mesh, /let H=max\(hgt-3\.,1\.\);\n\s+let fl=max\(1\.,round\(H\/3\.\)\);/)
  const facade = readFileSync(new URL('../src/engine/gpu-facade.js', import.meta.url), 'utf8')
  assert.match(facade, /let coded=round\(fract\(info\.w\)\*64\.\);/)
  const london = readFileSync(new URL('../src/worlds/london.js', import.meta.url), 'utf8')
  assert.match(london, /\(1 \+ record\.use \+ \(record\.podium \? PODIUM : 0\)\) \/ 64/)
  // the largest code + 1 stays under half a unit, so round(info.w) is still the wall seed
  assert.ok((1 + USE.none + PODIUM) / 64 < 0.5)
})
