import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BufferGeometry, Float32BufferAttribute, Group, Mesh } from 'three'
import {
  TIERS,
  createGovernor,
  detectTier,
  deviceSignals,
  geometryBytes,
  governorOptions,
  tierBudgets,
} from '../src/engine/governor.js'
import { vertexBudget } from '../src/engine/vertex-budget.js'
import { DOCKLANDS, localFrame } from '../src/engine/geo-frame.js'
import { createTerrain } from '../src/engine/terrain.js'
import { geoidSampler, tileAt, tileBounds, worldBaseSource } from '../src/engine/terrain-dem.js'
import { cellStreamer } from '../src/worlds/moglob-cells.js'
import { moglobOptions } from '../src/worlds/moglob.js'

const MB = 1048576
const QUEST_UA =
  'Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/35.2.0.4.58 SamsungBrowser/4.0 Chrome/128.0.6613.137 VR Safari/537.36'
const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
const MAC_SAFARI_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15'
const ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'
const CHROME_UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
const sig = (userAgent, more = {}) =>
  deviceSignals({ userAgent, ...more.nav }, more.screen ?? { width: 1920, height: 1080 }, more.gpu ?? null)

test('Tier detection: Quest, iPhone, iPad as a touch Mac, phones, small computers, Safari, GPU limits', () => {
  assert.equal(detectTier(sig(QUEST_UA)).name, 'quest')
  assert.equal(detectTier(sig(IPHONE_UA, { screen: { width: 390, height: 844 } })).name, 'ios-phone')
  assert.equal(
    detectTier(sig(MAC_SAFARI_UA, { nav: { maxTouchPoints: 5 }, screen: { width: 1024, height: 1366 } })).name,
    'ios-tablet',
  )
  assert.equal(detectTier(sig(ANDROID_UA, { nav: { deviceMemory: 8 } })).name, 'phone')
  assert.equal(detectTier(sig(ANDROID_UA, { nav: { deviceMemory: 2 } })).name, 'phone-low')
  assert.equal(detectTier(sig(CHROME_UA, { nav: { deviceMemory: 4 } })).name, 'desktop-low')
  assert.equal(detectTier(sig(MAC_SAFARI_UA)).name, 'mac')
  assert.equal(detectTier(sig(CHROME_UA, { nav: { deviceMemory: 8 } })).name, 'desktop')
  assert.equal(detectTier(sig(CHROME_UA, { gpu: { maxBufferSize: 128 * MB, maxTextureDimension2D: 8192 } })).name, 'desktop-low')
  assert.equal(detectTier({}).name, 'desktop')
  // Overrides: ?tier= in the query or in the route hash (the hash wins), ?mem=.
  assert.deepEqual(governorOptions('?tier=quest', ''), { tier: 'quest', mem: null, triangles: null })
  assert.deepEqual(governorOptions('?offscreen', '#moglob?tier=ios&mem=200'), { tier: 'ios-phone', mem: 200, triangles: null })
  assert.deepEqual(governorOptions('?tier=nonsense&mem=full', ''), { tier: null, mem: Infinity, triangles: null })
  // ?tris=: the drawn-triangle budget per eye (off: none).
  assert.deepEqual(governorOptions('', '#moglob?tris=500000'), { tier: null, mem: null, triangles: 500000 })
  assert.equal(governorOptions('?tris=off', '').triangles, Infinity)
  assert.equal(createGovernor({ tier: 'quest' }).budgets.triangles, 600_000)
  assert.equal(createGovernor({ tier: 'desktop' }).budgets.triangles, Infinity)
  const g = createGovernor({ tier: 'quest', signals: sig(CHROME_UA) })
  assert.equal(g.tier, 'quest')
  assert.equal(g.why, 'override')
})

test('Budgets: bytes per kind and in total; the Quest tier; moglob options follow the tier', () => {
  const q = tierBudgets('quest')
  assert.equal(q.total, TIERS.quest.total * MB)
  assert.equal(q.vertices, 400_000)
  assert.ok(q.kinds.geometry < q.total && q.kinds.height < q.kinds.geometry)
  const sum = Object.values(q.kinds).reduce((a, b) => a + b, 0)
  assert.ok(sum > q.total, 'the kinds compete: their shares add to more than the total')
  assert.equal(tierBudgets('desktop', Infinity).total, Infinity)
  const g = createGovernor({ tier: 'quest' })
  const o = moglobOptions('#moglob?tier=quest', g)
  assert.equal(o.maxSSE, 48)
  assert.equal(o.maxVertices, 400_000)
  assert.equal(o.terrainSSE, 6)
  const d = moglobOptions('#moglob', createGovernor({ tier: 'desktop' }))
  assert.deepEqual([d.maxSSE, d.maxVertices, d.terrainSSE], [24, 1_500_000, 3])
  assert.equal(moglobOptions('#moglob?lite', createGovernor({ tier: 'desktop' })).maxVertices, 400_000)
})

// A pool of fake items: { id, bytes, age, distance, visible }.
function fakePool(g, id, kind, items) {
  const freed = []
  const pool = g.pool(id, {
    kind,
    idle: () =>
      items
        .filter((it) => !it.gone)
        .map((it) => ({
          ...it,
          free: () => {
            it.gone = true
            freed.push(it.id)
            pool.report({ bytes: items.filter((x) => !x.gone).reduce((t, x) => t + x.bytes, 0) })
            return it.bytes
          },
        })),
  })
  pool.report({ bytes: items.reduce((t, x) => t + x.bytes, 0) })
  return { pool, freed }
}

test('Eviction order: never on screen or just drawn; oldest first, then farthest; down to the low mark', () => {
  const g = createGovernor({ tier: 'desktop', mem: 100 })
  const b = g.budget('geometry') // 50 MB
  const items = [
    { id: 'onscreen', bytes: 15 * MB, age: 500, distance: 9000, visible: true },
    { id: 'justDrawn', bytes: 10 * MB, age: 0, distance: 9000, visible: false },
    { id: 'old-near', bytes: 5 * MB, age: 300, distance: 10 },
    { id: 'old-far', bytes: 5 * MB, age: 290, distance: 8000 },
    { id: 'recent-far', bytes: 5 * MB, age: 3, distance: 20000 },
    { id: 'recent-near', bytes: 5 * MB, age: 2, distance: 5 },
    { id: 'mid', bytes: 5 * MB, age: 40, distance: 100 },
  ]
  const { pool, freed } = fakePool(g, 'tiles', 'geometry', items)
  assert.ok(pool.bytes > b * g.HIGH)
  g.enforce()
  // Ages 290 and 300 are in the same power-of-two band: the farther goes first.
  assert.deepEqual(freed.slice(0, 3), ['old-far', 'old-near', 'mid'])
  assert.ok(pool.bytes <= b * g.LOW, String(pool.bytes / MB))
  assert.ok(!freed.includes('onscreen') && !freed.includes('justDrawn'))
  // Only what is on screen left over budget: eviction cannot help, the level is 'over'.
  const h = createGovernor({ tier: 'desktop', mem: 10 })
  fakePool(h, 'big', 'geometry', [{ id: 'view', bytes: 8 * MB, age: 0, distance: 0, visible: true }])
  h.enforce()
  assert.equal(h.level, 'over')
})

test('Pools of different kinds keep their own budgets; the total binds them all; room() frees first', () => {
  const g = createGovernor({ tier: 'desktop', mem: 100 })
  const geo = fakePool(g, 'geo', 'geometry', [
    { id: 'g1', bytes: 30 * MB, age: 50 },
    { id: 'g2', bytes: 10 * MB, age: 0, visible: true },
  ])
  const dem = fakePool(g, 'dem', 'height', [{ id: 'h1', bytes: 1 * MB, age: 9 }])
  // Height budget is 2 MB: 1 MB fits, so nothing goes there.
  g.enforce()
  assert.deepEqual(dem.freed, [])
  assert.equal(geo.freed.length, 0, '40 of 50 MB is under the high mark')
  // Asking for 8 MB more passes 0.85 x 50 MB: the idle g1 goes, then it fits.
  assert.equal(geo.pool.room(8 * MB), true)
  assert.deepEqual(geo.freed, ['g1'])
  // A request larger than the budget never fits.
  assert.equal(geo.pool.room(60 * MB), false)
  // The total: three kinds near their own budgets pass the total, and the total frees across kinds.
  const t = createGovernor({ tier: 'desktop', mem: 80 }) // texture 28, splat 24, field 16, geometry 40 MB
  const a = fakePool(t, 'tex', 'texture', [{ id: 't', bytes: 22 * MB, age: 100 }])
  const s = fakePool(t, 'spl', 'splat', [{ id: 's', bytes: 20 * MB, age: 4 }])
  const f = fakePool(t, 'fld', 'field', [{ id: 'f', bytes: 13 * MB, age: 1000, visible: true }])
  const m = fakePool(t, 'geo', 'geometry', [{ id: 'm', bytes: 18 * MB, age: 2 }])
  t.enforce() // each kind under its high mark; 73 MB passes 0.85 x 80
  assert.deepEqual([...a.freed, ...s.freed, ...f.freed, ...m.freed], ['t'], 'the oldest idle item of any kind first')
  assert.ok(t.used() <= 80 * MB * t.LOW)
  const st = t.stats()
  assert.equal(st.evictions.items, 1)
  assert.equal(st.evictions.byKind.texture, 22 * MB)
})

test('Pressure events and quality steps: 5 s over for step 1, 10 s more for step 2, 20 s under 0.88 to step back', () => {
  let now = 0
  const g = createGovernor({ tier: 'quest', mem: 10, clock: () => now })
  const events = []
  g.on((e) => events.push(e))
  const big = g.pool('view', { kind: 'geometry' })
  big.report({ bytes: 4.6 * MB }) // geometry budget 5 MB: 0.92, 'high'
  g.enforce()
  assert.equal(g.level, 'high')
  assert.equal(events.at(-1).type, 'pressure')
  big.report({ bytes: 6 * MB }) // over, all on screen
  for (; now <= 5000; now += 1000) g.enforce()
  assert.equal(g.level, 'over')
  assert.equal(g.quality, 1)
  assert.equal(g.sseScale(), 2 * 1.5)
  assert.equal(g.qualityScale(), 1.5)
  for (; now <= 16000; now += 1000) g.enforce()
  assert.equal(g.quality, 2)
  for (; now <= 60000; now += 1000) g.enforce()
  assert.equal(g.quality, 2, 'no step above 2')
  big.report({ bytes: 1 * MB })
  g.enforce()
  assert.equal(g.level, 'ok')
  const t0 = now
  for (; now - t0 < 19000; now += 1000) g.enforce()
  assert.equal(g.quality, 2)
  for (; now - t0 <= 21000; now += 1000) g.enforce()
  assert.equal(g.quality, 1)
  assert.ok(events.some((e) => e.type === 'quality' && e.quality === 2))
  assert.ok(events.some((e) => e.type === 'pressure' && e.level === 'ok'))
})

test('vertexBudget is a view on a governor: named pools, total, report; terrain and cells take either', () => {
  const vb = vertexBudget(1000)
  vb.pool('a').set(300)
  vb.pool('b').set(500)
  assert.equal(vb.total(), 800)
  assert.equal(vb.max, 1000)
  assert.deepEqual(vb.report(), { a: 300, b: 500 })
  assert.equal(vb.governor.vertices(), 800)
  assert.equal(vb.governor.budgets.total, Infinity)
})

test('geometryBytes counts attributes, index and instance arrays', () => {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(new Float32Array(30), 3))
  g.setIndex([0, 1, 2])
  const group = new Group()
  group.add(new Mesh(g))
  assert.equal(geometryBytes(group), 120 + g.index.array.byteLength)
})

// One governor at the Quest tier with terrain, height tiles and cells: every
// pool reports bytes, the geometry stays inside its budget, idle tiles go first.
const frame = localFrame(DOCKLANDS)
const geoid = geoidSampler(readFileSync(new URL('../public/terrain/geoid-egm96-1deg.bin', import.meta.url)))
const K = 800 / (2 * Math.tan((22.5 * Math.PI) / 180))
function source(governor) {
  const tiles = {}
  for (const L of [7, 8, 9, 10, 11, 12]) {
    const [x0, y0] = tileAt(L, -0.4, 51.75),
      [x1, y1] = tileAt(L, 0.4, 51.25)
    const a = []
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) a.push(x, y)
    tiles[L] = a
  }
  const readTile = async (L, x, y) => {
    const [w, , , n] = tileBounds(L, x, y),
      d = 180 / 2 ** L / 32
    const h = new Int16Array(35 * 35)
    for (let j = 0; j < 35; j++)
      for (let i = 0; i < 35; i++) h[j * 35 + i] = Math.round(20 + 15 * Math.sin((w + i * d) * 900) * Math.cos((n - j * d) * 700))
    return h
  }
  return worldBaseSource({ manifest: { dem: { tiles } }, readTile, governor })
}

test('Terrain, height tiles and cells on one Quest governor stay inside their budgets', async () => {
  const g = createGovernor({ tier: 'quest', mem: 24 }) // geometry 12 MB, height 0.48 MB
  const src = source(g)
  const terrain = createTerrain({ frame, source: src, geoid, maxSSE: 1, radius: 30000, governor: g })
  const cells = cellStreamer({ cells: [], governor: g })
  let eye = frame.toLocal(0.05, 51.52, 80)
  let peakGeo = 0
  for (let i = 0; i < 80; i++) {
    if (i === 40) eye = frame.toLocal(-0.25, 51.52, 80)
    terrain.update(eye, K)
    cells.update(eye, K)
    peakGeo = Math.max(peakGeo, g.used('geometry'))
    await new Promise((r) => setTimeout(r, 0))
  }
  const s = g.stats()
  assert.equal(s.pools.terrain.vertices, terrain.stats.vertices)
  assert.ok(s.pools.terrain.bytes > 0)
  assert.ok(s.pools.dem.bytes > 0 && s.pools.dem.tiles > 0)
  assert.ok(s.pools['cell-index'])
  // One refinement step (four patches) may pass the budget before eviction.
  const patch = s.pools.terrain.bytes / Math.max(1, terrain.stats.meshes)
  assert.ok(peakGeo <= g.budget('geometry') + 4 * patch, (peakGeo / MB).toFixed(2))
  assert.ok(g.used('height') <= g.budget('height') + 35 * 35 * 2 * 6, String(g.used('height')))
  assert.ok(terrain.stats.evicted > 0 || src.stats.evicted > 0)
  assert.equal(s.tier, 'quest')
  const lines = g.lines()
  assert.match(lines[0], /^Memory · tier quest/)
  assert.match(lines[1], /geometry .* \(terrain/)
  terrain.dispose()
  cells.dispose()
  assert.deepEqual(Object.keys(g.stats().pools), [])
})

test('A reserve keeps part of the vertex cap for one pool; the cap may pass by one step before "over"', () => {
  const g = createGovernor({ tier: 'quest', vertices: 1000 })
  const terrain = g.pool('terrain', { kind: 'geometry', reserve: () => 200 })
  const cells = g.pool('cells', { kind: 'geometry' })
  cells.report({ vertices: 790 })
  assert.equal(cells.room(), true, '790 + 200 kept < 1000')
  cells.report({ vertices: 800 })
  assert.equal(cells.room(), false, 'the terrain keeps its 200')
  assert.equal(terrain.room(), true)
  terrain.report({ vertices: 240 }) // 1040: 4 % over the cap, no idle items
  g.enforce()
  assert.equal(g.level, 'high')
  terrain.report({ vertices: 300 }) // 1100
  g.enforce()
  assert.equal(g.level, 'over')
})

test('A pool inside its reserve may add vertices even when others passed the cap', () => {
  const g = createGovernor({ tier: 'quest', vertices: 1000 })
  const terrain = g.pool('terrain', { kind: 'geometry', reserve: 200 })
  g.pool('cells', { kind: 'geometry' }).report({ vertices: 1100 })
  terrain.report({ vertices: 150 })
  assert.equal(terrain.room(0, 40), true)
  assert.equal(terrain.room(0, 60), false)
})
