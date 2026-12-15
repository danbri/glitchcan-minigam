// Drift's destinations, their landscapes, the lakes and the wild forest in #titancity (titan-sites.js,
// titan-wild.js, titan-terrain.js liquid). docs/titan-world-20261214.md, section 11.11.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createDriftGen } from '../src/engine/titan-gen.js'
import { anchorGen, createSiteLandscape, destination, pointNear, TITAN_DESTINATIONS, titanDistanceM } from '../src/worlds/titan-sites.js'
import { liquidColour, titanGlobe } from '../src/worlds/titan-terrain.js'
import { KINDS, TILE, wildTiles } from '../src/worlds/titan-wild.js'

test("Drift's twelve surface destinations, longitude east (east = 360 - west)", () => {
  assert.equal(TITAN_DESTINATIONS.length, 12)
  assert.deepEqual(
    TITAN_DESTINATIONS.map((d) => d.id),
    ['kraken', 'ligeia', 'punga', 'lakes', 'ontario', 'xanadu', 'shangrila', 'belet', 'huygens', 'selk', 'menrva', 'sotra'],
  )
  // given directly in Drift (lat, lon west): Xanadu -12, 100 W; Belet -5, 255 W
  assert.deepEqual([destination('xanadu').lat, destination('xanadu').lon], [-12, -100])
  assert.deepEqual([destination('belet').lat, destination('belet').lon], [-5, 105])
  // placed by pointNear: Selk's northern rim is its radius (45 km) north of its centre (7 N, 199 W = 161 E)
  const selk = destination('selk')
  assert.ok(Math.abs(titanDistanceM(selk, { lat: 7, lon: 161 }) - 45000) < 1)
  assert.ok(selk.lat > 7 && Math.abs(selk.lon - 161) < 1e-6)
  // a bearing of 90 goes east
  const [la, lo] = pointNear(0, 10, 100, 90)
  assert.ok(Math.abs(la) < 1e-9 && lo > 10)
  // Kraken Mare's shore is about 180 km from Drift City; Ontario Lacus is on the far side
  assert.ok(titanDistanceM(destination('kraken'), { lat: 58, lon: 42 }) < 2.5e5)
  assert.ok(titanDistanceM(destination('ontario'), { lat: 58, lon: 42 }) > 5e6)
})

test("A destination's generator is Drift's planet sampled from a new anchor, with no city", () => {
  const city = createDriftGen()
  const again = anchorGen(createDriftGen(), 58, 42)
  assert.equal(again.REG.city, 0)
  // the same anchor, outside the city's reach (14 km): the same ground and water
  for (const [x, z] of [[16000, 0], [-15000, 9000], [3000, -18000]]) assert.deepEqual(again.terrainAt(x, z), city.terrainAt(x, z))
  const kraken = anchorGen(createDriftGen(), destination('kraken').lat, destination('kraken').lon)
  // the shore of the sea: most of the 12 km round it is liquid
  let wet = 0
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
    const t = kraken.terrainAt(i * 1200, j * 1200)
    if (t[1] > t[0] + 0.01) wet++
  }
  assert.ok(wet > 60, 'wet ' + wet)
})

test("A destination's landscape in the city frame: the round trip, the arrival view, its lakes", () => {
  const globe = titanGlobe(0.1)
  const L = createSiteLandscape(destination('kraken'), { globe, forest: false })
  const p = L.toCity(120, -340, 30)
  const back = L.local(p)
  assert.ok(Math.abs(back.x - 120) < 1e-6 && Math.abs(back.z + 340) < 1e-6 && Math.abs(back.h - 30) < 1e-6)
  // the anchor is on the sphere at the destination's lon, lat
  const g = globe.geodetic(L.toCity(0, 0, 0))
  assert.ok(Math.abs(g.lat - destination('kraken').lat) < 1e-6 && Math.abs(g.lon - destination('kraken').lon) < 1e-6)
  // Drift's arrival: 250 m over the ground
  const v = L.view()
  const eye = L.update(v.eye, 800)
  assert.ok(Math.abs(eye.alt - 250) < 1e-3)
  assert.ok(L.terrain.stats.drawn > 10)
  // the sea is its own mesh (Drift's liquid: near-black glass) under the eye
  assert.ok(L.terrain.stats.liquid > 1000)
  const liquids = []
  L.group.traverse((o) => o.userData.liquid && liquids.push(o))
  assert.ok(liquids.length > 0 && liquids[0].material.roughness < 0.1)
  L.dispose()
})

test("Drift's liquid colour: brown shallows, near black at 14 m; teal oases in the deserts", () => {
  const gen = createDriftGen()
  const shallow = liquidColour(gen, [0, 0.2, 0.45, 0.5], [0, 0, 0]),
    deep = liquidColour(gen, [-20, 0, 0.45, 0.5], [0, 0, 0])
  assert.ok(shallow[0] > deep[0] * 5 && deep[0] < 0.01)
  const oasis = liquidColour(gen, [0, 0.5, 0.7, 0.5], [0, 0, 0])
  assert.ok(oasis[1] > oasis[0])
})

test("The wild forest: Drift's slots and kinds, none in the city, none in the water", () => {
  const gen = createDriftGen()
  const a = wildTiles(gen, 2, -18),
    b = wildTiles(gen, 2, -18)
  assert.deepEqual(a, b)
  assert.ok(a.length > 50)
  for (const t of a) {
    const tv = gen.terrainAt(t.x, t.z)
    assert.ok(tv[1] <= tv[0] - 0.3, 'a tree in the water')
    assert.ok(t.kind >= 0 && t.kind < KINDS.length)
    assert.ok(t.R >= KINDS[t.kind].R[0] && t.R <= KINDS[t.kind].R[1])
    assert.ok(t.x >= 2 * TILE && t.x < 3 * TILE)
  }
  // the city centre has no wild cells
  assert.equal(wildTiles(gen, 0, 0).length, 0)
  // a desert (Shangri-La's dune sea) grows Drift's glow stalks only
  const dunes = anchorGen(createDriftGen(), destination('shangrila').lat, destination('shangrila').lon)
  const kinds = new Set()
  for (let i = -2; i < 2; i++) for (let j = -2; j < 2; j++) for (const t of wildTiles(dunes, i, j)) kinds.add(t.kind)
  assert.deepEqual([...kinds], [3])
})
