import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { Group, Mesh, BufferGeometry, Float32BufferAttribute } from 'three'
import {
  DOCKLANDS,
  Y_UP_TO_Z_UP,
  apply4,
  cellBox,
  cellOf,
  geodeticToEcef,
  localFrame,
  mul4,
} from '../src/engine/geo-frame.js'
import { cellStreamer, tileRoot } from '../src/worlds/moglob-cells.js'
import { decodeRoads, roadGraph, roadKeys, walkingLoop } from '../src/worlds/moglob-roads.js'
import { roadRepo } from '../src/worlds/moglob.js'
import { loopRoute } from '../src/worlds/patrol-route.js'
import map from '../public/london/map.json' with { type: 'json' }
import index from '../public/moglob/cells.json' with { type: 'json' }

const frame = localFrame(DOCKLANDS)

// The London world's own projection of the same lon/lat (londat area.js fit).
function londonMetres(lon, lat) {
  const g = map.geo,
    u = lon - g.lon0,
    v = lat - g.lat0
  const f = (c) => c[0] + c[1] * u + c[2] * v + c[3] * u * v + c[4] * u * u + c[5] * v * v
  return [f(g.x), f(g.z)]
}

test('The Docklands model frame matches the London world metres to a decimetre', () => {
  const o = frame.toLocal(DOCKLANDS.origin.lon, DOCKLANDS.origin.lat)
  assert.ok(Math.hypot(...o) < 0.02)
  for (const [lon, lat] of [
    [-0.0286915, 51.5052001],
    [0, 51.49],
    [-0.04, 51.515],
    [-0.09, 51.476],
  ]) {
    const [x, , z] = frame.toLocal(lon, lat)
    const [lx, lz] = londonMetres(lon, lat)
    assert.ok(Math.hypot(x - lx, z - lz) < 0.1, `${lon},${lat}: ${x},${z} vs ${lx},${lz}`)
  }
  // The matrix form agrees with the point form, and up is +y.
  const p = geodeticToEcef(0.01, 51.52, 80)
  const a = apply4(frame.matrix(), p),
    b = frame.toLocal(0.01, 51.52, 80)
  assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-6)
  const up = frame.toLocal(DOCKLANDS.origin.lon, DOCKLANDS.origin.lat, DOCKLANDS.origin.h + 10)
  assert.ok(Math.abs(up[1] - 10) < 1e-6)
  // glTF +y (up) becomes tile +z (up).
  assert.deepEqual(apply4(Y_UP_TO_Z_UP, [0, 1, 0]).map(Math.round), [0, 0, 1])
  assert.deepEqual(apply4(mul4(Y_UP_TO_Z_UP, Y_UP_TO_Z_UP), [0, 1, 0]).map(Math.round), [0, -1, 0])
})

test('Quadtree keys follow Moglob: 180 / 2^z degrees, x from 180 W, y from 90 S', () => {
  assert.deepEqual(cellOf(8, -0.0195, 51.5049), [8, 255, 201])
  assert.deepEqual(cellOf(11, -0.0195, 51.5049), [11, 2047, 1610])
  assert.deepEqual(cellBox(8, 244, 205), [-8.4375, 54.140625, -7.734375, 54.84375])
  assert.equal(roadRepo('11-2047-1610', index), 'moglob-1.1')
  assert.equal(roadRepo('11-1952-1640', index), 'moglob-1.2')
  assert.deepEqual(roadKeys(-0.0195, 51.5049, 600).sort(), ['11-2047-1609', '11-2047-1610'])
})

test('A tile base may name the org root or one repository', () => {
  assert.equal(tileRoot('https://moglob.github.io/'), 'https://moglob.github.io/')
  assert.equal(tileRoot('https://moglob.github.io/moglob-1.2/'), 'https://moglob.github.io/')
  assert.equal(tileRoot('/moglob-1.2'), '/')
  assert.equal(tileRoot('/data/moglob'), '/data/moglob/')
})

test('Road files decode and a block loop is found on the graph', () => {
  // A 3 x 3 grid of 100 m blocks around (0, 0), as lon/lat around the origin.
  const step = 100
  const toLonLat = (e, n) => [
    DOCKLANDS.origin.lon + e / (111320 * Math.cos(DOCKLANDS.origin.lat * (Math.PI / 180))),
    DOCKLANDS.origin.lat + n / 110574,
  ]
  const q = 100000,
    lines = []
  // Quantise the crossings once so both streets share each junction exactly.
  const grid = (i, j) => toLonLat(i * step - 150, j * step - 150).map((v) => Math.round(v * q))
  for (let i = 0; i <= 3; i++)
    for (const along of [
      [0, 1, 2, 3].map((j) => grid(i, j)),
      [0, 1, 2, 3].map((j) => grid(j, i)),
    ]) {
      const enc = [0, 0]
      let x = 0,
        y = 0
      for (const [X, Y] of along) {
        enc.push(X - x, Y - y)
        x = X
        y = Y
      }
      lines.push(enc)
    }
  const roads = decodeRoads({ format: 'cell-roads-1', q, classes: ['residential'], names: ['Test Street'], lines })
  assert.equal(roads.length, 8)
  assert.equal(roads[0].name, 'Test Street')
  const graph = roadGraph(roads, frame.toLocal)
  assert.equal(graph.size, 16)
  const loop = walkingLoop(graph, [0, 0], { minLength: 300, maxLength: 500 })
  assert.ok(loop, 'loop found')
  assert.equal(loop.points.length, 4)
  assert.ok(Math.abs(loop.length - 400) < 3, String(loop.length))
  const route = loopRoute(loop.points, 3.98)
  const p = route.getPointAt(0.25)
  assert.ok(Math.abs(p.y - 0.398) < 1e-9)
  assert.ok(Math.abs(route.getLength() * 10 - loop.length) < 12)
})

// A two-level synthetic tile set: one parent tile with four children.
function tileset() {
  const region = (w, s, e, n) => [w, s, e, n, 40, 120].map((v, i) => (i < 4 ? v * (Math.PI / 180) : v))
  const T = (lon, lat) => {
    const [x, y, z] = geodeticToEcef(lon, lat, 45)
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]
  }
  return {
    asset: { version: '1.1', extras: { credit: 'Test credit' } },
    root: {
      boundingVolume: { region: region(0.04, 51.5, 0.06, 51.52) },
      geometricError: 400,
      content: { uri: 'tiles/p.glb' },
      transform: T(0.05, 51.51),
      children: [0, 1, 2, 3].map((i) => ({
        boundingVolume: { region: region(0.04 + (i % 2) * 0.01, 51.5, 0.05 + (i % 2) * 0.01, 51.51) },
        geometricError: 0,
        content: { uri: `tiles/c${i}.glb` },
      })),
    },
  }
}

function fakeParse(vertices) {
  return async () => {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(new Float32Array(vertices * 3), 3))
    const group = new Group()
    group.add(new Mesh(g))
    return group
  }
}

const settle = () => new Promise((r) => setTimeout(r, 0))

test('Cells refine by screen-space error, replace parents and keep to the vertex budget', async () => {
  const fetched = []
  let changes = 0
  const make = (maxVertices) =>
    cellStreamer({
      base: '/tiles/',
      cells: [{ key: '8-256-201', repo: 'moglob-1.1' }],
      frame,
      maxSSE: 16,
      maxVertices,
      fetchJSON: async (url) => {
        fetched.push(url)
        return tileset()
      },
      fetchBuffer: async (url) => {
        fetched.push(url)
        return new ArrayBuffer(8)
      },
      parse: fakeParse(100),
      onChange: () => changes++,
    })
  const s = make(1e6)
  const near = frame.toLocal(0.045, 51.505, 45 + 50)
  const far = frame.toLocal(0.05, 51.51, 45 + 400000)
  s.update(far, 800)
  await settle()
  assert.equal(fetched[0], '/tiles/moglob-1.1/data/cells/8-256-201/tileset.json')
  assert.deepEqual(s.credits(), ['Test credit'])
  // From far away only the parent loads and draws.
  s.update(far, 800)
  await settle()
  s.update(far, 800)
  assert.equal(s.stats.drawn, 1)
  assert.ok(fetched.includes('/tiles/moglob-1.1/data/cells/8-256-201/tiles/p.glb'))
  assert.ok(!fetched.some((u) => u.endsWith('c0.glb')))
  // Close in: the parent stays drawn until all four children are ready.
  s.update(near, 800)
  assert.equal(s.stats.drawn, 1)
  for (let i = 0; i < 3; i++) {
    await settle()
    s.update(near, 800)
  }
  assert.equal(s.stats.drawn, 4)
  const parent = s.sets[0].root
  assert.equal(parent.object.visible, false)
  assert.ok(parent.kids.every((k) => k.object.visible))
  // The local matrix puts content near its tile, in metres from the origin.
  const [x, , z] = parent.M.slice(12, 15)
  const expect = frame.toLocal(0.05, 51.51)
  assert.ok(Math.hypot(x - expect[0], z - expect[2]) < 1)
  assert.ok(changes > 0)
  s.dispose()
  assert.equal(s.stats.vertices, 0)

  // A budget of 250 vertices: the four children (400) never all load at once;
  // the parent stays in place instead of a half-refined hole.
  const tight = make(250)
  for (let i = 0; i < 4; i++) {
    tight.update(near, 800)
    await settle()
  }
  for (let i = 0; i < 6; i++) {
    tight.update(near, 800)
    await settle()
  }
  assert.ok(tight.stats.vertices <= 400)
  assert.ok(tight.sets[0].root.object?.visible || tight.stats.drawn === 4)
  tight.dispose()
})

test('Failed tiles do not stall refinement', async () => {
  const s = cellStreamer({
    base: '/t/',
    cells: [{ key: '8-256-201', repo: 'moglob-1.1' }],
    frame,
    fetchJSON: async () => tileset(),
    fetchBuffer: async (url) => {
      if (url.endsWith('c2.glb')) throw Error('404')
      return new ArrayBuffer(8)
    },
    parse: fakeParse(10),
  })
  const warn = console.warn
  console.warn = () => {}
  try {
    const near = frame.toLocal(0.045, 51.505, 95)
    for (let i = 0; i < 8; i++) {
      s.update(near, 800)
      await settle()
    }
    assert.equal(s.stats.failed, 1)
    assert.equal(s.stats.drawn, 3)
  } finally {
    console.warn = warn
    s.dispose()
  }
})

const local = (process.env.MOGLOB_DIR || '/home/user/moglob') + '/moglob-1.1/data'
test('Real Moglob data near Canary Wharf: a loop on the roads and a tile in the frame', { skip: !existsSync(local) }, async () => {
  const roads = roadKeys(-0.0195, 51.5049, 900).flatMap((k) =>
    existsSync(`${local}/roads/${k}.json`) ? decodeRoads(JSON.parse(readFileSync(`${local}/roads/${k}.json`))) : [],
  )
  const graph = roadGraph(roads, frame.toLocal, { near: [0, 0], radius: 900 })
  const loop = walkingLoop(graph, [0, 0])
  assert.ok(loop && loop.length > 250 && loop.length < 1600)
  // Every loop point is a road vertex within 400 m of One Canada Square.
  assert.ok(loop.points.every(([x, z]) => Math.hypot(x, z) < 400))
  const set = JSON.parse(readFileSync(`${local}/cells/8-255-201/tileset.json`))
  assert.equal(set.asset.version, '1.1')
  assert.match(set.asset.extras.credit, /OpenStreetMap/)
})
