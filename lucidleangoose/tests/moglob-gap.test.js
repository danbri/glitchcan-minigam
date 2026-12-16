// The #moglob draw gap: every Docklands model building is drawn by exactly one
// of the London world (map.json, context.json), the gap mesh (gap.json) and
// the Moglob cells. docs/moglob-gap-20261214.md
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { DOCKLANDS, localFrame } from '../src/engine/geo-frame.js'
import { gapMesh, gapMinor, gapMode, gapRows, gapSamplePoints, ringArea } from '../src/worlds/moglob-gap.js'
import { LONDON_HOLE } from '../src/worlds/moglob.js'
import map from '../public/london/map.json' with { type: 'json' }
import context from '../public/london/context.json' with { type: 'json' }
import gap from '../public/london/gap.json' with { type: 'json' }

const cellsKg = JSON.parse(
  readFileSync(new URL('../public/kg/moglob-cells.jsonld', import.meta.url), 'utf8'),
)
const frame = localFrame(DOCKLANDS)
const AREA = (process.env.LONDAT_DIR || '/home/user/londat') + '/cwplans/docklands/data/area.js'
const B = DOCKLANDS.box

// Even-odd point in a decimetre ring.
function inRing(r, x, z) {
  let c = false
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const xi = r[i],
      zi = r[i + 1],
      xj = r[j],
      zj = r[j + 1]
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c
  }
  return c
}
// The cells' rule (londat build-cell-tiles.mjs --exclude docklands): a centroid 1 m or more inside the box is left out.
const cellsLeaveOut = (x, z) => x >= B.x0 + 1 && x <= B.x1 - 1 && z >= B.z0 + 1 && z <= B.z1 - 1

/** Which worlds draw a footprint over lon, lat: 'map', 'context', 'gap' rows (by height), and 'cells' by the rule. */
function drawnAt(lon, lat) {
  const [x, , z] = frame.toLocal(lon, lat)
  const X = x * 10,
    Z = z * 10
  const out = []
  map.buildings.forEach((b, j) => inRing(b[4], X, Z) && out.push('map:' + j))
  context.buildings.forEach((b, j) => inRing(b[2], X, Z) && out.push('context:' + j))
  gap.buildings.forEach((b, j) => inRing(b[3], X, Z) && out.push('gap:' + j))
  if (!cellsLeaveOut(x, z)) out.push('cells')
  return { x, z, out, worlds: new Set(out.map((k) => k.split(':')[0])) }
}

test('Gap: every model building is in exactly one of the London world, the gap and the box edge', () => {
  const london = new Set(gap.london)
  const rows = new Set(gap.buildings.map((b) => b[2]))
  const edge = new Set(gap.edge)
  for (const i of rows) assert.ok(!london.has(i) && !edge.has(i), 'row ' + i + ' drawn twice')
  for (const i of edge) assert.ok(!london.has(i), 'edge row ' + i + ' drawn by London')
  const covered = new Set([...london, ...rows, ...edge])
  assert.equal(covered.size, gap.count)
  for (let i = 0; i < gap.count; i++) assert.ok(covered.has(i), 'row ' + i + ' drawn by neither')
  // map.json and context.json are what London draws: their row counts (parts) are at least the buildings in gap.london.
  assert.ok(map.buildings.length + context.buildings.length >= london.size)
  assert.equal(gap.built, context.built)
})

test('Gap: every gap footprint lies in the model box (its source centroid is 1 m or more inside: extract.py)', () => {
  for (const [, , i, ring] of gap.buildings) {
    let cx = 0,
      cz = 0
    const n = ring.length / 2
    for (let k = 0; k < ring.length; k += 2) {
      cx += ring[k] / 10 / n
      cz += ring[k + 1] / 10 / n
    }
    // Vertex mean of the simplified ring: within a few metres of the source centroid.
    assert.ok(cx > B.x0 - 5 && cx < B.x1 + 5 && cz > B.z0 - 5 && cz < B.z1 + 5, 'row ' + i)
  }
})

test('Gap: no Moglob cell building lies inside the model box (the cells leave all of them out)', () => {
  let n = 0
  for (const f of cellsKg.feature) {
    if (f['@type'] !== 'Building' || f.lon == null) continue
    const [x, , z] = frame.toLocal(f.lon, f.lat)
    assert.ok(!cellsLeaveOut(x, z), f.name + ' is inside the box')
    n++
  }
  assert.ok(n > 5000, 'named cell buildings ' + n)
})

test('Gap: sample points are drawn by exactly one world', () => {
  const cases = [
    // [name, lon, lat, world]
    ['30 St Mary Axe', -0.080338, 51.514487, 'gap'],
    ['One Canada Square', -0.019497988, 51.504902222, 'map'],
    ['The O2', 0.002129, 51.502107, 'context'],
    ['The Shard', -0.0865, 51.5045, 'gap'],
    ['White Tower', -0.0759, 51.5081, 'gap'],
    ["St Paul's Cathedral (outside the box)", -0.098351, 51.513845, 'cells'],
  ]
  for (const [name, lon, lat, want] of cases) {
    const { out, worlds } = drawnAt(lon, lat)
    assert.deepEqual([...worlds], [want], name + ': ' + out.join(' '))
  }
  // 30 St Mary Axe is six parts of one tower in the model (stacked rings, 8 to 180 m); the tallest is 180 m.
  const parts = drawnAt(-0.080338, 51.514487).out.map((k) => gap.buildings[+k.split(':')[1]][0])
  assert.equal(Math.max(...parts), 180)
})

test('Gap: the London world stops at 3.5 km; the gap holds the box beyond it and the small buildings within', () => {
  let outer = 0,
    inner = 0
  for (const [, , , ring] of gap.buildings) {
    const r = Math.hypot(ring[0], ring[1]) / 10
    if (r > 3500) outer++
    else inner++
  }
  for (const b of context.buildings) assert.ok(Math.hypot(b[2][0], b[2][1]) / 10 < 3560)
  assert.ok(outer > 14000 && inner > 15000, JSON.stringify({ outer, inner }))
})

test('Gap mesh: one merged mesh, two vertices a corner, roofs at ground + height', () => {
  const rows = [
    [20, 0, 1, [0, 0, 100, 0, 100, 100, 0, 100]],
    [10, 4, 2, [200, 0, 300, 0, 250, 80]],
  ]
  const ground = (x, z) => 5 + 0.1 * x + 0 * z
  const layer = gapMesh(rows, ground)
  assert.equal(layer.vertices, 2 * 7)
  assert.equal(layer.triangles, 2 + 8 + 1 + 6)
  const p = layer.mesh.geometry.attributes.position.array
  // building 1: centre (5, 5): ground 5.5; roof 25.5; foot under the lowest corner (x 0: 5) - 0.4
  assert.ok(Math.abs(p[1] - 25.5) < 1e-5)
  assert.ok(Math.abs(p[3 * 4 + 1] - 4.6) < 1e-5)
  // building 2 has a min height: foot at ground + 4
  const g2 = ground((20 + 30 + 25) / 3, 0)
  assert.ok(Math.abs(p[3 * 8 + 1] - (g2 + 10)) < 1e-4)
  assert.ok(Math.abs(p[3 * 11 + 1] - (g2 + 4)) < 1e-4)
  // reground moves every vertex with the ground
  layer.reground((x, z) => ground(x, z) + 2)
  assert.ok(Math.abs(p[1] - 27.5) < 1e-5)
  assert.ok(layer.mesh.material.isMeshStandardMaterial)
  assert.equal(ringArea([0, 0, 100, 0, 100, 100, 0, 100]), 10000)
})

test('Gap mesh: minor buildings after the others, one flagged range a square, same triangles', () => {
  const pick = gapRows(gap, { major: true }).slice(0, 4000)
  const rows = pick.map((j) => gap.buildings[j])
  const flat = () => 0
  const plain = gapMesh(rows, flat)
  const split = gapMesh(rows, flat, null, { minor: gapMinor('major') })
  assert.equal(split.triangles, plain.triangles)
  const ranges = split.mesh.geometry.userData.ranges
  const first = ranges.findIndex((r) => r.minor)
  assert.ok(first > 0 && ranges.slice(first).every((r) => r.minor), 'all minor ranges last')
  for (let i = 1; i < ranges.length; i++) assert.equal(ranges[i].start, ranges[i - 1].start + ranges[i - 1].count)
  // Every minor building is small; every other building passes one of the marks.
  const small = gapMinor('major')
  const minorTriangles = ranges.filter((r) => r.minor).reduce((t, r) => t + r.count / 3, 0)
  assert.ok(minorTriangles > 0 && minorTriangles < split.triangles)
  assert.ok(rows.some(small) && rows.some((r) => !small(r)))
  assert.ok(gapMinor('all')([5, 0, 0, [0, 0, 100, 0, 100, 100, 0, 100]]))
  assert.ok(!gapMinor('all')([15, 0, 0, [0, 0, 100, 0, 100, 100, 0, 100]]))
})

test('Gap: mode from the hash and the vertex cap; sample points miss the London hole', () => {
  assert.equal(gapMode('#moglob', 1_500_000), 'all')
  assert.equal(gapMode('#moglob', 400_000), 'major')
  assert.equal(gapMode('#moglob?gap=all', 400_000), 'all')
  assert.equal(gapMode('#moglob?gap=0', 1_500_000), 'off')
  const major = gapRows(gap, { major: true })
  assert.ok(major.length < gap.buildings.length / 2 && major.some((j) => gap.buildings[j][0] === 180))
  const pts = gapSamplePoints(B, LONDON_HOLE)
  for (const [x, z] of pts) {
    assert.ok(x >= B.x0 && x <= B.x1 && z >= B.z0 && z <= B.z1)
    assert.ok(!(x > LONDON_HOLE.x0 && x < LONDON_HOLE.x1 && z > LONDON_HOLE.z0 && z < LONDON_HOLE.z1))
  }
  assert.ok(
    pts.some(([x, z]) => x === B.x0 && z === B.z0) && pts.some(([x, z]) => x === B.x1 && z === B.z1),
  )
})

test('Gap: the #moglob sources name the Environment Agency LiDAR heights (OGL v3.0)', async () => {
  const src = readFileSync(new URL('../src/worlds/moglob.js', import.meta.url), 'utf8')
  const { SOURCES, WORLD_SOURCES } = await import('../src/engine/sources.js')
  assert.ok(WORLD_SOURCES.moglob.includes('ea-lidar'))
  assert.equal(SOURCES['ea-lidar'].name, 'Environment Agency LiDAR Composite DTM and First Return DSM, 1 m')
  assert.equal(SOURCES['ea-lidar'].licence.name, 'Open Government Licence v3.0')
  assert.match(src, /gapRows\(gap, \{ major: gapPick === 'major' \}\)/)
})

test('Gap: gap.json is the current londat area.js', { skip: !existsSync(AREA) }, () => {
  const A = JSON.parse(
    readFileSync(AREA, 'utf8').split('globalThis.DOCKLANDS_AREA = ')[1].trim().replace(/;\s*$/, ''),
  )
  assert.equal(A.buildings.length, gap.count)
  assert.equal(A.meta.built, gap.built)
  assert.deepEqual(A.meta.extent, B)
  // gap rows carry the source heights
  for (const [h, floor, i] of gap.buildings.slice(0, 500)) {
    assert.equal(h, Math.round(A.buildings[i].h * 10) / 10)
    assert.equal(floor, Math.round((A.buildings[i].mh ?? 0) * 10) / 10)
  }
})

test('Gap: features_at reads the gap footprints with their own ground, also when they arrive later', async () => {
  const { worldGraph } = await import('../src/engine/kg-world.js')
  const world = { londonMap: { data: { buildings: [] }, context: { buildings: [] } } }
  const g = worldGraph(world, { worldId: 'moglob', toLocal: () => [0, 0, 0] })
  assert.equal(g.drawnAt(5, 5), null)
  world.londonMap.gap = [
    { key: 'london-gap:7', h: 180, floor: 70, ring: [0, 0, 100, 0, 100, 100, 0, 100], ground: 26.7 },
  ]
  const d = g.drawnAt(5, 5)
  assert.equal(d.key, 'london-gap:7')
  assert.equal(d.ground_m, 26.7)
  assert.ok(Math.abs(d.top_m - 206.7) < 1e-9)
})

test('Gap: the gap graph file (#moglob only) is @vocab-only JSON-LD, named buildings linked to gap.json rows', async () => {
  const doc = JSON.parse(
    readFileSync(new URL('../public/kg/london-gap.jsonld', import.meta.url), 'utf8'),
  )
  assert.deepEqual(Object.keys(doc['@context']), ['@vocab'])
  const { KG_FILES } = await import('../src/engine/knowledge-graph.js')
  assert.ok(
    KG_FILES.moglob.includes('kg/london-gap.jsonld') &&
      !KG_FILES.london.includes('kg/london-gap.jsonld'),
  )
  const rows = new Set()
  for (const f of doc.feature) {
    assert.equal(f['@type'], 'Building')
    assert.ok(f.name)
    for (const k of ['address', 'postcode', 'occupants', 'owners']) assert.ok(!(k in f), k)
    for (const d of f.drawn) {
      const j = +d.match(/^london-gap:(\d+)$/)[1]
      assert.ok(gap.buildings[j][0] <= f.height_m + 1e-9)
      assert.ok(!rows.has(j))
      rows.add(j)
    }
  }
  const gherkin = doc.feature.filter((f) => f.wikidata === 'Q191161')
  assert.equal(Math.max(...gherkin.map((f) => f.height_m)), 180)
})
