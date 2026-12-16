import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { Group } from 'three'
import { DOCKLANDS, geodeticToEcef, localFrame } from '../src/engine/geo-frame.js'
import {
  geoidSampler,
  tileAt,
  tileBounds,
  tileHeight,
  worldBaseSource,
} from '../src/engine/terrain-dem.js'
import { createTerrain, ecefToGeodetic, localToGeodetic, patchGeometry } from '../src/engine/terrain.js'
import { vertexBudget } from '../src/engine/vertex-budget.js'
import { cellStreamer } from '../src/worlds/moglob-cells.js'
import { decodeCompact, heightOf } from '../src/worlds/moglob-compact.js'
import { loopRoute } from '../src/worlds/patrol-route.js'

const frame = localFrame(DOCKLANDS)
const geoidBytes = readFileSync(new URL('../public/terrain/geoid-egm96-1deg.bin', import.meta.url))
const geoid = geoidSampler(geoidBytes)
const K = 800 / (2 * Math.tan((22.5 * Math.PI) / 180))
const DEM = (process.env.LONDAT_DIR || '/home/user/londat') + '/cwplans/docklands/data/world-base'
const TILES = process.env.MOGLOB_DIR || '/home/user/moglob'

// A synthetic world base: a hill of 60 m at (0.05 E, 51.52 N) on a plain at 5 m, levels 7-12 near London.
function hill(lon, lat) {
  const dx = (lon - 0.05) * 69.4,
    dy = (lat - 51.52) * 111.2
  // A ripple of about 220 m: drawn by level 12 (100-150 m samples), not by level 11.
  return 5 + 60 * Math.exp(-(dx * dx + dy * dy) / 8) + 4 * Math.sin(lon * 2000) * Math.cos(lat * 3000)
}
function syntheticSource({ maxTiles, height = hill, levels = [7, 8, 9, 10, 11, 12], delay = 0 } = {}) {
  const tiles = {}
  for (const L of levels) {
    const [x0, y0] = tileAt(L, -0.4, 51.75),
      [x1, y1] = tileAt(L, 0.4, 51.25)
    const a = []
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) a.push(x, y)
    tiles[L] = a
  }
  let reads = 0
  const readTile = async (L, x, y) => {
    reads++
    if (delay) await new Promise((r) => setTimeout(r, delay))
    const [w, , , n] = tileBounds(L, x, y),
      d = 180 / 2 ** L / 32
    const h = new Int16Array(35 * 35)
    for (let j = 0; j < 35; j++)
      for (let i = 0; i < 35; i++) h[j * 35 + i] = Math.round(height(w + (i - 1) * d, n - (j - 1) * d))
    return h
  }
  const source = worldBaseSource({ manifest: { dem: { tiles } }, readTile, maxTiles })
  return { source, reads: () => reads }
}
const settle = async (terrain, eye, frames = 60) => {
  for (let i = 0; i < frames; i++) {
    terrain.update(eye, K)
    await new Promise((r) => setTimeout(r, 0))
  }
  return terrain.update(eye, K)
}

test('Geodetic inverse: ECEF and frame points round-trip to a millimetre', () => {
  for (const [lon, lat, h] of [
    [-0.0195, 51.5049, 45],
    [0.3, 51.9, 300],
    [-3.2, 55.95, 120],
    [151.2, -33.9, 10],
  ]) {
    const [lo, la, hh] = ecefToGeodetic(geodeticToEcef(lon, lat, h))
    assert.ok(Math.abs(lo - lon) < 1e-9 && Math.abs(la - lat) < 1e-9 && Math.abs(hh - h) < 1e-3)
    const [lo2, la2, h2] = localToGeodetic(frame, frame.toLocal(lon, lat, h))
    assert.ok(Math.abs(lo2 - lon) < 1e-9 && Math.abs(la2 - lat) < 1e-9 && Math.abs(h2 - h) < 1e-3)
  }
})

test('Geoid grid: EGM96 at London is 45-46 m, as the Docklands frame origin (45.45 m at ODN 0)', () => {
  assert.equal(geoidBytes.length, 361 * 181)
  const N = geoid(DOCKLANDS.origin.lon, DOCKLANDS.origin.lat)
  assert.ok(Math.abs(N - DOCKLANDS.origin.h) < 0.6, String(N))
})

test('Tile heights: the 35 x 35 layout puts sample (1, 1) on the north-west corner', () => {
  const b = tileBounds(12, 4094, 1037)
  const h = new Int16Array(35 * 35).map((_, k) => k)
  assert.equal(tileHeight(h, b, b[0], b[3]), 36)
  assert.equal(tileHeight(h, b, b[2], b[1]), 33 * 35 + 33)
  assert.deepEqual(tileAt(12, b[0] + 1e-9, b[3] - 1e-9), [4094, 1037])
})

test('Curvature: flat ground at the geoid drops by d^2 / 2R in the Docklands frame', () => {
  const { source } = syntheticSource({ height: () => 0 })
  const terrain = createTerrain({ frame, source, geoid })
  for (const d of [2100, 10000]) {
    // Along the frame's x axis (grid east) at ground level.
    const y = terrain.groundAt(d, 0)
    const [lon, lat] = localToGeodetic(frame, [d, 0, 0])
    const expected = -(d * d) / (2 * 6371000) + (geoid(lon, lat) - DOCKLANDS.origin.h)
    assert.ok(Math.abs(y - expected) < 0.05, `${d}: ${y} vs ${expected}`)
  }
  assert.ok(Math.abs(-(10000 ** 2) / (2 * 6371000) + 7.85) < 0.01)
})

test('Patch geometry: skirts, normals up, centre offsets, hole', () => {
  const b = tileBounds(12, 4095, 1037)
  const g = patchGeometry({ bounds: b, seg: 8, frame, heightAt: () => 10, geoid, skirt: 5 })
  assert.equal(g.vertices, 9 * 9 + 4 * 9)
  assert.equal(g.index.length, (8 * 8 * 2 + 4 * 8 * 4) * 3)
  for (let k = 0; k < 81; k++) assert.ok(g.normal[3 * k + 1] > 0.99)
  // Skirt rows sit `skirt` metres under their edge.
  assert.ok(Math.abs(g.position[3 * 81 + 1] - (g.position[1] - 5)) < 1e-3)
  // Every vertex is within the patch's size of its centre (float32 offsets stay small).
  for (let k = 0; k < g.vertices; k++) assert.ok(Math.abs(g.position[3 * k]) < 4000)
  const hole = { x0: -1e6, x1: 1e6, z0: -1e6, z1: 1e6, y: -2 }
  const none = patchGeometry({ bounds: b, seg: 8, frame, heightAt: () => 10, geoid, hole })
  assert.equal(none.index.length, 0)
})

test('Selection: finer near the eye, a disjoint cover (no patch drawn with its replacement)', async () => {
  const { source } = syntheticSource()
  const terrain = createTerrain({ frame, source, geoid, maxSSE: 2, radius: 20000 })
  const eye = frame.toLocal(0.05, 51.52, 120)
  const drawn = await settle(terrain, eye)
  assert.ok(drawn.length > 8)
  const keys = new Set(drawn.map((n) => n.k))
  for (const n of drawn) {
    // No ancestor of a drawn node is drawn.
    for (let L = n.L - 1, x = n.x >> 1, y = n.y >> 1; L >= 7; L--, x >>= 1, y >>= 1)
      assert.ok(!keys.has(L + '/' + x + '/' + y), n.k)
  }
  const near = drawn.find((n) => n.b[0] <= 0.05 && n.b[2] > 0.05 && n.b[1] <= 51.52 && n.b[3] > 51.52)
  assert.equal(near.L, 12)
  assert.ok(Math.min(...drawn.map((n) => n.L)) < 11)
  // The drawn ground and groundAt agree under the eye (finest data, same bilinear rule).
  for (const [dx, dz] of [
    [0, 0],
    [150, -90],
    [-300, 220],
  ]) {
    const g = terrain.groundAt(eye[0] + dx, eye[2] + dz),
      s = terrain.drawnAt(eye[0] + dx, eye[2] + dz)
    assert.ok(Math.abs(g - s) < 1.5, `${g} vs ${s}`)
  }
  // The hill is there: 60 m above the plain, less the geoid offset.
  assert.ok(terrain.groundAt(eye[0], eye[2]) > 55)
})

test('Selection waits for children: the parent stays drawn until all four can draw', async () => {
  const { source } = syntheticSource({ delay: 5 })
  const terrain = createTerrain({ frame, source, geoid, maxSSE: 2, radius: 20000 })
  const eye = frame.toLocal(0.05, 51.52, 120)
  let maxLevelSeen = 0
  for (let i = 0; i < 400 && maxLevelSeen < 12; i++) {
    const drawn = terrain.update(eye, K)
    const keys = new Set(drawn.map((n) => n.k))
    for (const n of drawn) {
      maxLevelSeen = Math.max(maxLevelSeen, n.L)
      for (let L = n.L - 1, x = n.x >> 1, y = n.y >> 1; L >= 7; L--, x >>= 1, y >>= 1)
        assert.ok(!keys.has(L + '/' + x + '/' + y))
    }
    await new Promise((r) => setTimeout(r, 2))
  }
  assert.equal(maxLevelSeen, 12)
})

test('Budget: terrain and cells share one vertex budget; idle patches go first', async () => {
  const budget = vertexBudget(60000)
  const cells = budget.pool('cells')
  cells.set(20000)
  const { source } = syntheticSource()
  const terrain = createTerrain({ frame, source, geoid, maxSSE: 1, radius: 30000, budget })
  const a = frame.toLocal(0.05, 51.52, 80)
  await settle(terrain, a)
  assert.ok(budget.total() <= 60000 * 1.05 + 1221 * 4, String(budget.total()))
  assert.equal(budget.report().terrain, terrain.stats.vertices)
  // Move 20 km west: patches near the old eye are evicted to stay in budget.
  const b = frame.toLocal(-0.25, 51.52, 80)
  await settle(terrain, b)
  assert.ok(terrain.stats.evicted > 0)
  assert.ok(budget.total() <= 60000 * 1.05 + 1221 * 4)
  // A cell streamer with the same budget sees the terrain's share.
  const s = cellStreamer({ cells: [], budget, maxVertices: 1 })
  s.update([0, 0, 0], K)
  assert.equal(budget.report().cells, 0)
})

test('Height source: least recently used tiles go above maxTiles; missing tiles read as none', async () => {
  const { source, reads } = syntheticSource({ maxTiles: 4 })
  const [x0, y0] = tileAt(12, 0, 51.5)
  for (let x = 0; x < 6; x++) {
    source.frame()
    source.tile(12, x0 + x, y0)
    await new Promise((r) => setTimeout(r, 0))
  }
  assert.ok(source.stats.evicted >= 2)
  assert.equal(reads(), 6)
  assert.equal(source.state(12, 0, 0), 'none')
  assert.equal(source.levelAt(0.05, 51.52), 12)
  assert.equal(source.levelAt(10, 40), -1)
})

test('Routes take heights from a ground function', () => {
  const route = loopRoute(
    [
      [0, 0],
      [100, 0],
      [100, 100],
    ],
    (x, z) => 5 + x / 10,
  )
  const ys = route.controls.map((p) => p.y)
  assert.ok(Math.min(...ys) >= 0.5 - 1e-6 && Math.max(...ys) <= 1.5 + 1e-6)
})

test('Compact boxes decode: positions, heights, the ground grid', () => {
  const box = new DataView(new ArrayBuffer(8))
  box.setInt16(0, 100, true)
  box.setInt16(2, -50, true)
  box.setUint8(4, 70) // 2^7 = 128 m2
  box.setUint8(5, 40) // 10 m
  box.setUint8(6, 64) // 45 degrees
  box.setUint8(7, 0) // aspect 1
  const grid = new DataView(new ArrayBuffer(2 * 2 * 2))
  for (let i = 0; i < 4; i++) grid.setInt16(2 * i, 100 + 10 * i, true)
  const meta = {
    count: 1,
    q: 0.5,
    drop_m: 3,
    grid: { n: 2, e0: 0, n0: -50, de: 100, dn: 50, unit_m: 0.1 },
  }
  const d = decodeCompact(meta, box.buffer, grid.buffer)
  const b = d.boxes[0]
  assert.equal(b.E, 50)
  assert.equal(b.N, -25)
  assert.equal(b.h, 10)
  assert.ok(Math.abs(b.long - Math.sqrt(128)) < 1e-9)
  assert.ok(Math.abs(b.angle - Math.PI / 4) < 1e-9)
  assert.ok(Math.abs(b.ground - 11.5) < 1e-6)
  assert.equal(heightOf(210), 100)
})

test(
  'Real data: the terrain agrees with the cells’ own ground within a few metres',
  { skip: !existsSync(DEM) || !existsSync(TILES) },
  async () => {
    const { agreement, summary } = await import('../scripts/terrain-agreement.mjs')
    const { samples } = await agreement({ dem: DEM, tiles: TILES, km: 25, max: 60, levels: [12, 13] })
    const s = summary(samples)
    assert.ok(s.n > 500, JSON.stringify(s))
    assert.ok(Math.abs(s.mean) < 0.3, JSON.stringify(s))
    assert.ok(s.p95abs < 1.5, JSON.stringify(s))
    assert.ok(s.maxAbs < 4, JSON.stringify(s))
  },
)

test(
  'Real data: Docklands street view settles under 150,000 terrain vertices',
  { skip: !existsSync(DEM) },
  async () => {
    const { localTerrain } = await import('../scripts/terrain-agreement.mjs')
    const { source, geoid: g } = await localTerrain(DEM)
    const terrain = createTerrain({
      frame,
      source,
      geoid: g,
      maxSSE: 3,
      hole: { x0: -3000, x1: 2350, z0: -2000, z1: 2700, y: -2, ground: 3.8 },
    })
    const root = new Group()
    root.add(terrain.root)
    await settle(terrain, [-4200, 6, 520], 200)
    assert.ok(terrain.stats.vertices < 150000, JSON.stringify(terrain.stats))
    assert.equal(terrain.stats.maxLevel, 12)
    // Inside the London extract the London world's ground answers.
    assert.equal(terrain.groundAt(0, 0), 3.8)
    // 10 km east the Earth's curvature (7.8 m) takes low ground under ODN 0.
    assert.ok(terrain.groundAt(10000, 0) < 0)
  },
)
