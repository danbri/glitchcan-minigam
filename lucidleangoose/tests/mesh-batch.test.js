// Draw-call batching (src/engine/mesh-batch.js): batched layers keep every
// visible item's geometry, keep the layer's replacement rule, and free memory
// when items go. docs/draw-calls-20261214.md
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BoxGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Vector3,
} from 'three'
import { createMeshBatcher, materialKey, mergeMeshes } from '../src/engine/mesh-batch.js'
import { DOCKLANDS, geodeticToEcef, localFrame } from '../src/engine/geo-frame.js'
import { cellStreamer } from '../src/worlds/moglob-cells.js'
import { createGovernor } from '../src/engine/governor.js'

// A pseudo-random sequence, the same on every run.
function rng(seed) {
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32)
}

function triangleSoup(n, rand, offset = [0, 0, 0]) {
  const p = new Float32Array(n * 3)
  for (let i = 0; i < p.length; i++) p[i] = offset[i % 3] + rand() * 50
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  return g
}

// Source-space positions of a plain mesh, or of every instance's vertices.
function positionsOf(mesh, toSource) {
  const out = []
  const g = mesh.geometry,
    p = g.attributes.position
  const idx = g.index ? Array.from(g.index.array) : [...Array(p.count).keys()]
  const each = (m) => {
    for (const i of idx) out.push(new Vector3(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(m))
  }
  if (mesh.isInstancedMesh) {
    const im = new Matrix4()
    for (let k = 0; k < mesh.count; k++) {
      mesh.getMatrixAt(k, im)
      each(im.clone().premultiply(toSource))
    }
  } else each(toSource)
  return out
}

function worldOf(o, stop) {
  const m = new Matrix4()
  for (let p = o; p && p !== stop; p = p.parent) {
    if (p.matrixAutoUpdate) p.updateMatrix()
    m.premultiply(p.matrix)
  }
  return m
}

// Every expected point matched once by a got point within tol metres.
function sameMultiset(got, expected, tol = 0.01) {
  const cell = (v) => [v.x, v.y, v.z].map((c) => Math.floor(c))
  const grid = new Map()
  for (const v of got) {
    const k = cell(v).join(',')
    if (!grid.has(k)) grid.set(k, [])
    grid.get(k).push(v)
  }
  for (const e of expected) {
    const [x, y, z] = cell(e)
    let hit = false
    for (let dx = -1; dx <= 1 && !hit; dx++)
      for (let dy = -1; dy <= 1 && !hit; dy++)
        for (let dz = -1; dz <= 1 && !hit; dz++) {
          const list = grid.get([x + dx, y + dy, z + dz].join(','))
          const i = list?.findIndex((v) => v.distanceTo(e) < tol) ?? -1
          if (i >= 0) {
            list.splice(i, 1)
            hit = true
          }
        }
    if (!hit) return false
  }
  return true
}

test('Batching keeps every visible item\'s geometry, once, and nothing else', () => {
  const rand = rng(7)
  const source = new Group()
  const box = new BoxGeometry(1, 1, 1)
  const items = []
  for (let i = 0; i < 40; i++) {
    const item = new Group()
    item.matrixAutoUpdate = false
    item.matrix.makeTranslation(rand() * 20000 - 10000, rand() * 50, rand() * 20000 - 10000)
    // Two plain meshes with equal material settings but separate objects (as GLTFLoader gives).
    const a = new Mesh(triangleSoup(30 + i, rand), new MeshStandardMaterial({ color: '#aa9977', roughness: 1 }))
    const b = new Mesh(triangleSoup(12, rand), new MeshStandardMaterial({ color: '#ffffff', vertexColors: true }))
    b.geometry.setAttribute('color', new Float32BufferAttribute(new Float32Array(36).fill(0.5), 3))
    b.position.set(3, 0, -2)
    b.rotation.y = rand()
    // An instanced box per item, each with its own geometry object of the same content.
    const inst = new InstancedMesh(box.clone(), new MeshStandardMaterial({ color: '#d6cbb6' }), 5)
    const o = new Object3D()
    for (let k = 0; k < 5; k++) {
      o.position.set(rand() * 100, 0, rand() * 100)
      o.scale.set(1 + rand(), 2 + rand() * 10, 1 + rand())
      o.updateMatrix()
      inst.setMatrixAt(k, o.matrix)
    }
    item.add(a, b, inst)
    source.add(item)
    items.push(item)
  }
  const batch = createMeshBatcher({ source, name: 'Test', grid: 2000 })
  for (let step = 0; step < 12; step++) {
    for (const it of items) it.visible = rand() < 0.5
    batch.update()
    const visible = items.filter((it) => it.visible)
    assert.deepEqual(new Set(batch.members()), new Set(visible), 'members are the visible items')
    // Merged content equals the visible items' content (as a multiset of source-space vertices).
    const expected = visible.flatMap((it) => it.children.flatMap((m) => positionsOf(m, worldOf(m, source))))
    const got = batch.root.children.flatMap((m) => positionsOf(m, worldOf(m, batch.root)))
    assert.equal(got.length, expected.length)
    assert.ok(sameMultiset(got, expected), 'merged vertices match the visible items')
    // Equal materials merge: at most three meshes per group (two plain, one instanced).
    assert.ok(batch.stats.meshes <= 3 * batch.stats.groups, JSON.stringify(batch.stats))
    assert.equal(source.visible, false)
  }
  assert.ok(batch.stats.groups < 30)
  batch.dispose()
  assert.equal(batch.root.children.length, 0)
  assert.equal(source.visible, true)
})

test('mergeMeshes transforms normals and keeps colours', () => {
  const g = new BoxGeometry(2, 2, 2)
  const mesh = new Mesh(g, new MeshStandardMaterial())
  const m = new Matrix4().makeRotationY(Math.PI / 2)
  const merged = mergeMeshes([{ mesh, matrix: m }])
  const n = merged.attributes.normal
  const src = new Vector3(g.attributes.normal.getX(0), g.attributes.normal.getY(0), g.attributes.normal.getZ(0))
  src.applyMatrix4(m)
  assert.ok(Math.abs(n.getX(0) - src.x) < 1e-6 && Math.abs(n.getZ(0) - src.z) < 1e-6)
  assert.equal(merged.index.count, g.index.count)
  assert.equal(
    materialKey(new MeshStandardMaterial({ color: '#123456' })),
    materialKey(new MeshStandardMaterial({ color: '#123456' })),
  )
  assert.notEqual(
    materialKey(new MeshStandardMaterial({ color: '#123456' })),
    materialKey(new MeshStandardMaterial({ color: '#123457' })),
  )
})

// A three-level synthetic tile set: one root, four children, sixteen grandchildren.
function tileset() {
  const region = (w, s, e, n) => [w, s, e, n, 40, 120].map((v, i) => (i < 4 ? v * (Math.PI / 180) : v))
  const [x, y, z] = geodeticToEcef(0.05, 51.51, 45)
  const T = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]
  const tile = (w, s, size, level, path) => ({
    boundingVolume: { region: region(w, s, w + size, s + size) },
    geometricError: level < 2 ? 400 / 4 ** level : 0,
    content: { uri: 'tiles/' + path + '.glb' },
    children:
      level < 2
        ? [0, 1, 2, 3].map((i) => tile(w + (i % 2) * (size / 2), s + Math.floor(i / 2) * (size / 2), size / 2, level + 1, path + i))
        : [],
  })
  return { asset: { version: '1.1' }, root: { ...tile(0.03, 51.49, 0.04, 0, 'r'), transform: T } }
}

const settle = () => new Promise((r) => setTimeout(r, 0))

test('Batched cells keep the replacement rule and free evicted tiles', async () => {
  const frame = localFrame(DOCKLANDS)
  const rand = rng(11)
  const disposed = new Set()
  const vertsOf = new Map()
  const gov = createGovernor({ tier: 'desktop', mem: Infinity, vertices: 1500 })
  const s = cellStreamer({
    base: '/t/',
    cells: [{ key: '8-256-201', repo: 'moglob-1.1' }],
    frame,
    maxSSE: 16,
    governor: gov,
    fetchJSON: async () => tileset(),
    fetchBuffer: async () => new ArrayBuffer(8),
    parse: async (buffer, url) => {
      const g = triangleSoup(99, rand)
      g.addEventListener('dispose', () => disposed.add(url))
      const group = new Group()
      group.add(new Mesh(g, new MeshStandardMaterial({ color: '#aa9977' })))
      vertsOf.set(group, 99)
      return group
    },
  })
  const batch = createMeshBatcher({ source: s.root, name: 'Cells', grid: 2000 })
  const live = new Set()
  const nodes = () => {
    const out = []
    const walk = (n) => {
      out.push(n)
      n.kids.forEach(walk)
    }
    if (s.sets[0].root) walk(s.sets[0].root)
    return out
  }
  const isAncestor = (a, b) => a.kids.some((k) => k === b || isAncestor(k, b))
  // Fly in and out over the tile set, with a vertex cap that cannot hold all tiles.
  const path = []
  for (let i = 0; i < 30; i++) {
    const t = i / 29
    const lon = 0.035 + 0.03 * Math.abs(Math.sin(t * 7))
    const lat = 51.495 + 0.03 * t
    const h = 45 + 30 + 4000 * Math.abs(Math.cos(t * 5))
    path.push(frame.toLocal(lon, lat, h))
  }
  let checks = 0
  for (const eye of path)
    for (let r = 0; r < 3; r++) {
      s.update(eye, 800)
      batch.update()
      for (const m of batch.root.children)
        if (!live.has(m.geometry)) {
          live.add(m.geometry)
          m.geometry.addEventListener('dispose', () => live.delete(m.geometry))
        }
      const drawn = nodes().filter((n) => n.object?.visible)
      const members = batch.members()
      // The batch draws exactly the tiles the streamer chose.
      assert.deepEqual(new Set(members), new Set(drawn.map((n) => n.object)))
      // REPLACE: no drawn tile has a drawn ancestor.
      for (const a of drawn) for (const b of drawn) assert.ok(!isAncestor(a, b), 'parent and child drawn together')
      // Every member's vertices are in the batch, once.
      const merged = batch.root.children.reduce((t, m) => t + m.geometry.attributes.position.count, 0)
      assert.equal(merged, drawn.length * 99)
      // Only the batch's current meshes hold geometry; replaced batches were disposed.
      assert.equal(live.size, batch.root.children.length)
      checks++
      await settle()
    }
  assert.ok(checks > 50)
  assert.ok(s.stats.evicted > 0, 'the cap forced evictions')
  // Evicted tiles freed their geometry and are not in the batch.
  for (const n of nodes()) if (!n.object && n.uri && disposed.has(n.uri)) assert.ok(!batch.members().some((m) => m === n.object))
  assert.ok(disposed.size > 0)
  s.dispose()
  batch.update()
  assert.equal(batch.root.children.length, 0)
  assert.equal(live.size, 0)
  batch.dispose()
})
