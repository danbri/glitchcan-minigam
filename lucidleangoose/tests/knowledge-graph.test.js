// The knowledge graph: the reader (knowledge-graph.js), the committed files
// (public/kg/*.jsonld) read by the page reader and by @factoidal/core, the
// occlusion grid (kg-occlusion.js) and the world tools that use them
// (describe_view, find_places, features_at, go_to place). docs/knowledge-graph-20261214.md
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PerspectiveCamera, Vector3 } from 'three'
import {
  FORBIDDEN_FIELD,
  KG_VOCAB,
  createGraphIndex,
  readGraph,
  readWkt,
} from '../src/engine/knowledge-graph.js'
import { parseGraph, checkGraphRdf, sparqlSearch, sparqlTallest } from '../src/engine/kg-rdf.js'
import { heightGrid } from '../src/engine/kg-occlusion.js'
import { worldTools, docklandsFrame } from '../src/engine/webmcp-world.js'
import { DOCKLANDS } from '../src/engine/geo-frame.js'

const file = (name) => new URL('../public/kg/' + name, import.meta.url)
const toLocal = (lon, lat) => docklandsFrame().toLocal(lon, lat, DOCKLANDS.origin.h)
const lonLat = (x, z) => {
  const g = docklandsFrame().toGeodetic([x, 0, z])
  return [Math.round(g.lon * 1e7) / 1e7, Math.round(g.lat * 1e7) / 1e7]
}
const ctx = { '@vocab': KG_VOCAB }
const doc = (feature, extra = {}) => ({
  '@context': ctx,
  '@id': 'https://example.org/kg/test',
  '@type': 'KnowledgeGraph',
  format: 'lucid-goose-kg-1',
  source: [
    {
      '@type': 'Source',
      key: 'osm',
      credit: '© OpenStreetMap contributors (ODbL 1.0)',
      licence: 'ODbL 1.0',
    },
    { '@type': 'Source', key: 'wikidata', credit: 'Wikidata (CC0)', licence: 'CC0 1.0' },
  ],
  type_source: [
    { '@type': 'TypeSource', for_type: 'Building', source_key: ['osm'] },
    { '@type': 'TypeSource', for_type: 'Road', source_key: ['osm'] },
  ],
  ...extra,
  feature,
})

test('readGraph: inline @vocab only; the allowlist and the ethics check drop other fields', () => {
  const remote = { ...doc([]), '@context': 'https://schema.org/' }
  assert.throws(() => readGraph(remote), /@context must be/)
  assert.throws(
    () => readGraph({ ...doc([]), '@context': { '@vocab': KG_VOCAB, name: 'x' } }),
    /@context must be/,
  )
  assert.throws(
    () => readGraph({ ...doc([]), '@context': { '@vocab': 'https://other.example/' } }),
    /unknown vocabulary/,
  )
  const [lon, lat] = lonLat(0, 0)
  const g = readGraph(
    doc([
      {
        '@id': 'https://www.openstreetmap.org/way/1',
        '@type': 'Building',
        name: 'A',
        osm: 'w1',
        lon,
        lat,
        height_m: 20,
        ground_m: 4,
        address: '1 High Street',
        sponsor: 'X',
        occupant_names: ['Y'],
        memorial_text: 'Z',
        drawn: ['london-map:0'],
      },
      {
        '@type': 'Road',
        name: 'R',
        lon,
        lat,
        wkt: 'MULTILINESTRING((-0.02 51.5, -0.021 51.5), (-0.03 51.5, -0.031 51.501))',
      },
      { '@type': 'Unknown', name: 'skipped', lon, lat },
    ]),
  )
  assert.equal(g.features.length, 2)
  const b = g.features[0]
  for (const k of ['address', 'sponsor', 'occupant_names', 'memorial_text'])
    assert.equal(b[k], undefined, k)
  assert.equal(b.top_m, 24)
  assert.deepEqual(b.sources, ['osm'])
  assert.deepEqual(b.drawn, ['london-map:0'])
  assert.equal(g.features[1].path.length, 2)
  assert.deepEqual(readWkt('LINESTRING(1 2, 3 4)'), [
    [
      [1, 2],
      [3, 4],
    ],
  ])
  for (const k of [
    'address',
    'addr:street',
    'postcode',
    'housename',
    'occupants',
    'companies',
    'homes',
    'owners',
    'sponsorship',
  ])
    assert.ok(FORBIDDEN_FIELD.test(k), k)
})

// every key anywhere in a JSON value
function keys(v, out = new Set()) {
  if (Array.isArray(v)) v.forEach((x) => keys(x, out))
  else if (v && typeof v === 'object')
    for (const [k, x] of Object.entries(v)) {
      out.add(k)
      keys(x, out)
    }
  return out
}

test('the committed graph files: @vocab only, no address or personal fields, every drawn London building linked', () => {
  const london = JSON.parse(readFileSync(file('london.jsonld'), 'utf8'))
  const cells = JSON.parse(readFileSync(file('moglob-cells.jsonld'), 'utf8'))
  for (const d of [london, cells]) {
    assert.deepEqual(d['@context'], ctx)
    const fieldKeys = [...keys(d.feature)]
    assert.deepEqual(
      fieldKeys.filter((k) => FORBIDDEN_FIELD.test(k)),
      [],
    )
    assert.ok(d.dropped.length >= 3)
  }
  // the London world's drawn footprints: map.json and context.json rows, each linked once
  const map = JSON.parse(readFileSync(new URL('../public/london/map.json', import.meta.url)))
  const context = JSON.parse(readFileSync(new URL('../public/london/context.json', import.meta.url)))
  const drawn = london.feature.flatMap((f) => f.drawn ?? [])
  assert.equal(new Set(drawn).size, drawn.length)
  assert.equal(drawn.length, map.buildings.length + context.buildings.length)
  const g = readGraph(london)
  const ix = createGraphIndex([g], toLocal)
  const ocs = ix.search('one canada square', 3)
  assert.ok(ocs.length)
  // One Canada Square: OSM building parts of one parent, the tallest drawn as the spire
  const parts = ix.features.filter((f) => f.type === 'Building' && f.wikidata === 'Q503477')
  assert.ok(parts.length >= 2, 'One Canada Square as buildings with its Wikidata id')
  const tower = parts.reduce((a, b) => (b.height_m > a.height_m ? b : a))
  assert.equal(tower.height_m, 235)
  assert.ok(parts.every((p) => p.part_of === 'https://www.openstreetmap.org/way/5986754'))
  assert.ok(tower.drawn.some((d) => d.startsWith('london-map:')))
  assert.ok(Math.hypot(tower.x, tower.z) < 40, 'the tower stands at the scene origin')
  assert.ok(ix.search('westferry', 5).some((f) => f.type === 'Road'))
  // the cells: rows of features.json, linked to a tile and a _FEATURE_ID_0 row
  const c = readGraph(cells)
  assert.ok(c.features.length > 5000)
  for (const f of c.features.slice(0, 200)) {
    assert.match(f.drawn[0], /^cell:8-\d+-\d+#\d+$/)
    assert.match(f.tile, /^1[0-3]-\d+-\d+$/)
  }
})

test('Factoidal reads the same graph: counts, find_places and the tallest buildings agree with the page reader', async () => {
  const text = readFileSync(file('london.jsonld'), 'utf8')
  const r = await checkGraphRdf(text)
  const g = readGraph(JSON.parse(text))
  const ix = createGraphIndex([g], toLocal)
  assert.deepEqual(r.types, ix.counts())
  const chunks = await parseGraph(text)
  for (const q of ['canada', 'dock', 'church']) {
    const a = (await sparqlSearch(chunks, q, 8)).map((x) => x.name)
    const b = ix.search(q, 8).map((f) => f.name)
    assert.deepEqual(a, b, q)
  }
  const tall = await sparqlTallest(chunks, 3)
  assert.equal(tall[0].wikidata, 'Q503477')
})

test('occlusion grid: a tower hides a house behind it; the start cells are skipped; the ground blocks', () => {
  const G = heightGrid({ cx: 0, cz: 0, half: 1000, cell: 4, groundAt: (x) => (x > 500 ? 60 : 4) })
  const sq = (x, z, r) => [x - r, z - r, x + r, z - r, x + r, z + r, x - r, z + r]
  G.addPolygon(sq(0, 0, 20), 204)
  G.addPolygon(sq(0, -150, 10), 14)
  G.seal()
  const eye = [0, 300, 600]
  assert.equal(G.blocked([0, 203, 0], eye), null, 'roof of the tower, inside its own cells')
  const b = G.blocked([0, 13, -150], eye)
  assert.equal(b.by, 'building')
  assert.ok(Math.abs(b.z) <= 22)
  assert.equal(G.blocked([0, 13, -150], [0, 900, -150]), null, 'seen from above')
  assert.equal(G.blocked([700, 61, 0], [0, 10, 0]).by, 'ground')
  // a roof triangle
  G.addTriangle(100, 50, 100, 140, 50, 100, 100, 50, 140)
  assert.ok(G.at(105, 105) >= 50)
})

// ---------- the tools over a stub world with a small graph and London footprints
function stubLondon() {
  const dm = (x, z, r) => [x - r, z - r, x + r, z - r, x + r, z + r, x - r, z + r].map((v) => v * 10)
  const world = {
    pins: [],
    objects: new Map(),
    layers: new Map(),
    preset: { night: false },
    setNight() {},
    londonMap: {
      data: {
        buildings: [
          [200, 0, 50, 'facade', dm(0, 0, 20)],
          [10, 0, 3, 'facade', dm(0, -150, 10)],
        ],
        land: [[dm(0, 0, 2000)], [dm(5000, 0, 500)]],
        parks: [[dm(300, 300, 50)]],
      },
      context: { buildings: [] },
    },
  }
  const [lon0, lat0] = lonLat(0, 0)
  const [lon1, lat1] = lonLat(0, -150)
  const [rl0, rt0] = lonLat(-100, 100),
    [rl1, rt1] = lonLat(100, 100)
  const [pl, pt] = lonLat(300, 300)
  const graph = doc([
    {
      '@id': 'https://www.openstreetmap.org/way/10',
      '@type': 'Building',
      name: 'Front Tower',
      kind: 'office',
      osm: 'w10',
      wikidata: 'Q1',
      height_m: 200,
      ground_m: 4,
      lon: lon0,
      lat: lat0,
      drawn: ['london-map:0'],
    },
    {
      '@id': 'https://www.openstreetmap.org/way/11',
      '@type': 'Building',
      name: 'Hidden House',
      osm: 'w11',
      height_m: 10,
      lon: lon1,
      lat: lat1,
      drawn: ['london-map:1'],
    },
    {
      '@type': 'Road',
      name: 'Test Road',
      kind: 'residential',
      lon: lonLat(0, 100)[0],
      lat: lonLat(0, 100)[1],
      wkt: `MULTILINESTRING((${rl0} ${rt0}, ${rl1} ${rt1}))`,
    },
    {
      '@id': 'http://www.wikidata.org/entity/Q2',
      '@type': 'Place',
      name: 'Little Park',
      kind: 'park',
      lon: pl,
      lat: pt,
    },
  ])
  const camera = new PerspectiveCamera(45, 1.5, 0.1, 9000)
  camera.position.set(0, 30, 60)
  const target = new Vector3(0, 0, 0)
  camera.lookAt(target)
  camera.updateMatrixWorld()
  const controls = { target, minDistance: 1, maxDistance: 2000, update: () => camera.lookAt(target) }
  const player = { camera, controls, world, view: { label: 'Aerial', viewpoints: [] }, home() {} }
  const loads = []
  const host = {
    player,
    worlds: [
      { id: 'london', name: 'Docklands', place: 'London' },
      { id: 'dragon', name: 'Squibb', place: 'Guarding' },
    ],
    current: () => ({ id: 'london' }),
    navigate() {},
    ready: () => true,
    now: () => 0,
    frame: () => {},
    sleep: async () => {},
    reducedMotion: () => true,
    kgBase: '/',
    fetchJSON: async (url) => {
      loads.push(url)
      return graph
    },
  }
  return { host, world, loads }
}

test('describe_view names the buildings and roads in view, hidden ones counted, with credits', async () => {
  const { host, loads } = stubLondon()
  const api = worldTools(host)
  const d = await api.call('describe_view', { maxItems: 5 })
  assert.ok(d.knowledge.loaded)
  assert.deepEqual(
    d.knowledge.buildings.map((b) => b.name),
    ['Front Tower'],
  )
  assert.equal(d.knowledge.buildings[0].osm, 'w10')
  assert.equal(d.knowledge.buildings[0].wikidata, 'Q1')
  assert.ok(d.knowledge.roads.some((r) => r.name === 'Test Road'))
  assert.deepEqual(
    d.knowledge.hidden.map((h) => h.name),
    ['Hidden House'],
  )
  assert.match(d.text, /Buildings in view: Front Tower \(200 m tall\) ahead/)
  assert.match(d.text, /Roads in view: Test Road/)
  assert.match(d.text, /hidden behind buildings or the ground \(for example Hidden House\)/)
  assert.ok(d.knowledge.credits.some((c) => /OpenStreetMap/.test(c)))
  // loaded once, on the first call, from the app's own path
  await api.call('describe_view')
  assert.equal(loads.length, 1)
  assert.match(loads[0], /\/kg\/london\.jsonld$/)
})

test('features_at: the drawn building at a point in WGS 84, British National Grid, the scene frame or the view centre', async () => {
  const { host } = stubLondon()
  const api = worldTools(host)
  const [lon, lat] = lonLat(2, 3)
  const a = await api.call('features_at', { lon, lat })
  assert.equal(a.building.name, 'Front Tower')
  assert.equal(a.building.osm, 'w10')
  assert.equal(a.building.drawn_as, 'london-map:0')
  assert.equal(a.building.top_m, 203.8)
  assert.equal(a.crs, 'EPSG:4326')
  assert.match(a.text, /Front Tower \(office\), 200 m tall/)
  const b = await api.call('features_at', { easting: 537550, northing: 180300 + 150, crs: 'bng' })
  assert.equal(b.building.name, 'Hidden House')
  assert.equal(b.point.easting, 537550)
  const c = await api.call('features_at', { point: [0, 0, 100] })
  assert.equal(c.building, null)
  assert.equal(c.road.name, 'Test Road')
  const p = await api.call('features_at', { point: [300, 0, 300] })
  assert.equal(p.park.name, 'Little Park')
  const w = await api.call('features_at', { point: [3000, 0, 0] })
  assert.equal(w.water.name, null)
  const centre = await api.call('features_at', {})
  assert.equal(centre.point_from, 'centre of the view')
  assert.equal(centre.building.name, 'Front Tower')
  await assert.rejects(api.call('features_at', { lon: 1 }), /both lon and lat/)
  await assert.rejects(api.call('features_at', { lon: 2, lat: 48 }), /km from Canary Wharf/)
})

test('find_places searches the graph; go_to takes a building name', async () => {
  const { host, world } = stubLondon()
  const api = worldTools(host)
  const f = await api.call('find_places', { query: 'test r' })
  assert.equal(f.places[0].name, 'Test Road')
  assert.equal(f.places[0].type, 'Road')
  assert.ok(f.knowledge.loaded)
  const g = await api.call('go_to', {
    place: 'hidden house',
    range_m: 100,
    pitch_deg: 30,
    heading_deg: 0,
  })
  assert.equal(g.destination, 'Hidden House')
  const t = host.player.controls.target.toArray().map((v) => v * 10)
  assert.ok(Math.abs(t[2] + 150) < 1 && Math.abs(t[1] - 13.8) < 0.5, String(t))
  void world
})

test('features_at refuses a world with no geo reference', async () => {
  const { host } = stubLondon()
  host.current = () => ({ id: 'dragon' })
  const api = worldTools(host)
  await assert.rejects(api.call('features_at', {}), /geo-referenced world/)
})
