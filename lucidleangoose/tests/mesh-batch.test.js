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
  ShaderMaterial,
  Object3D,
  Vector3,
} from 'three'
import { createMeshBatcher, materialKey, mergeMeshes } from '../src/engine/mesh-batch.js'
import { DOCKLANDS, geodeticToEcef, localFrame } from '../src/engine/geo-frame.js'
import { cellStreamer } from '../src/worlds/moglob-cells.js'
import { createGovernor } from '../src/engine/governor.js'
import { DRAW, SPLIT, replaceAction } from '../src/engine/tile-plan.js'
import { tileVectors } from './tile-vectors.js'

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
  // The drawn part only (a batch keeps spare capacity past the draw range).
  const end = Math.min(g.drawRange.start + g.drawRange.count, g.index ? g.index.count : p.count)
  const idx = g.index ? Array.from(g.index.array.subarray(g.drawRange.start, end)) : [...Array(p.count).keys()]
  const each = (m) => {
    for (const i of idx) out.push(new Vector3(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(m))
  }
  if (mesh.isInstancedMesh) {
    const im = new Matrix4()
    for (let k = 0; k < mesh.count; k++) {
      mesh.getMatrixAt(k, im)
      // A zero matrix is a freed slot of a batch (no area, not drawn).
      if (im.elements.every((e) => e === 0)) continue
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
  const batch = createMeshBatcher({ source, name: 'Test', grid: 2000, budgetMs: Infinity })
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
    assert.ok(batch.stats.meshes <= 3 * batch.stats.chunks, JSON.stringify(batch.stats))
    assert.equal(source.visible, false)
  }
  assert.ok(batch.stats.chunks < 30)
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
  // Drift City's two facades differ only by name (the mesh pass draws one with Life boards, the other in stone):
  // merged as one, a whole chunk took the first one's look
  const shader = (name) => new ShaderMaterial({ name, vertexShader: 'void main(){}', fragmentShader: 'void main(){}' })
  assert.notEqual(materialKey(shader('Drift City facade')), materialKey(shader('Drift City stone facade')))
  assert.equal(materialKey(shader('Drift City facade')), materialKey(shader('Drift City facade')))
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
  const batch = createMeshBatcher({ source: s.root, name: 'Cells', grid: 2000, budgetMs: Infinity })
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
      assert.equal(batch.stats.vertices, drawn.length * 99)
      const indexed = batch.root.children.reduce((t, m) => t + m.geometry.drawRange.count, 0)
      assert.equal(indexed, drawn.length * 99)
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

// --- Time-sliced chunks keep the proved replacement rule ----------------------
// The 40 trees of tests/tile-vectors.js (generated from lean/Tiles.lean) as one
// streamed layer: the rule of tile-plan.js chooses the drawn tiles of each tree
// every frame while tiles load, evict and change their refine wish at random.
// Roots span chunks (batchChunk null, the coarse chunk); every subtree under a
// root goes to one chunk, several trees share a chunk. The batch updates one
// chunk a frame (budgetMs 0). At every frame: no drawn tile with a drawn
// ancestor; every chunk holds the layer's choice of one recent frame whose
// coarse tiles are the ones drawn now; no hole that choice did not have; the
// merged vertices are the drawn tiles' vertices, once. Run twice: roots with
// no batchCovers (a coarse change updates every changed chunk), and roots that
// name their chunks (only the changed chunks under the changed roots go along).
function timeSlicedVectors({ covers }) {
  const rand = rng(23)
  const trees = tileVectors.map(({ nodes }, t) => {
    const byPath = new Map()
    for (const [path, children, skip, absent, drawable, refine] of nodes)
      byPath.set(path, { t, path, id: t + ':' + path, children, skip: !!skip, absent: !!absent, drawable: !!drawable, refine: !!refine })
    for (const n of byPath.values())
      n.kids = Array.from({ length: n.children }, (_, i) => byPath.get(n.path === '' ? String(i) : n.path + '.' + i))
    return byPath
  })
  const all = trees.flatMap((tree) => [...tree.values()])
  const above = (a, b) => a.t === b.t && (a.path === '' || b.path === a.path || b.path.startsWith(a.path + '.'))
  const chunkOf = (n) => (n.path === '' ? '*' : (n.t % 7) + '/' + n.path.split('.')[0])
  const coverable = (n) => n.absent || n.drawable || (n.kids.length > 0 && n.kids.every(coverable))
  function select(n, out) {
    const a = replaceAction(n.skip, n.kids.length > 0 && n.kids.every(coverable), n.refine, n.drawable)
    if (a === SPLIT) for (const k of n.kids) select(k, out)
    else if (a === DRAW) out.add(n.id)
    return out
  }
  const source = new Group()
  const holders = new Map() // node id -> holder (a loaded tile)
  const nodeOf = new Map() // holder -> node
  let verts = 1
  function load(n) {
    const holder = new Group()
    holder.userData.batchChunk = n.path === '' ? null : chunkOf(n)
    if (covers && n.path === '') holder.userData.batchCovers = (key) => key.startsWith((n.t % 7) + '/')
    const count = 3 * (verts++ % 17 + 1)
    holder.add(new Mesh(triangleSoup(count, rand, [n.t * 100, 0, n.path.length * 10]), new MeshStandardMaterial({ color: '#aa9977' })))
    holder.userData.count = count
    source.add(holder)
    holders.set(n.id, holder)
    nodeOf.set(holder, n)
  }
  function evict(n) {
    const h = holders.get(n.id)
    h.removeFromParent()
    h.traverse((o) => o.geometry?.dispose())
    holders.delete(n.id)
  }
  for (const n of all) if (n.drawable) load(n)
  const batch = createMeshBatcher({ source, name: 'Vectors', budgetMs: 0 })
  const keys = new Set(all.map(chunkOf))
  const K = keys.size
  const history = [] // per frame: the drawn ids
  let spread = 0,
    behind = 0,
    barriersBefore = 0,
    checks = 0
  const frames = 400
  for (let frame = 0; frame < frames + K + 2; frame++) {
    if (frame < frames)
      for (const n of all) {
        const r = rand()
        if (r < 0.04) n.refine = !n.refine
        else if (r < 0.07) {
          n.drawable = !n.drawable
          if (n.drawable) load(n)
          else evict(n)
        } else if (r < 0.075) n.absent = !n.absent
        else if (r < 0.077) n.skip = !n.skip
      }
    const drawn = new Set()
    for (const tree of trees) select(tree.get(''), drawn)
    for (const [id, h] of holders) h.visible = drawn.has(id)
    history.push(drawn)
    batch.update()
    if (batch.stats.barriers === barriersBefore) assert.ok(batch.stats.rebuilt <= 1, 'one chunk a frame')
    barriersBefore = batch.stats.barriers
    if (batch.stats.pending) spread++
    const members = batch.members().map((h) => nodeOf.get(h))
    const ids = new Set(members.map((n) => n.id))
    if (ids.size !== drawn.size || [...ids].some((id) => !drawn.has(id))) behind++
    // No drawn tile with a drawn ancestor.
    for (const a of members) for (const b of members) if (a !== b) assert.ok(!above(a, b), `${a.id} over ${b.id}`)
    // The merged vertices are the members' vertices, once.
    assert.equal(batch.stats.vertices, batch.members().reduce((t, h) => t + h.userData.count, 0))
    // Each chunk: the layer's choice of a frame no more than K back, with the coarse tiles over it drawn now
    // (with covers: the roots of its trees; without: every root).
    const over = (k) => (id) => id.endsWith(':') && (!covers || k.startsWith((Number(id.split(':')[0]) % 7) + '/'))
    const at = (f, k) => [...history[f]].filter((id) => chunkOf(all.find((n) => n.id === id) ?? { path: '', t: 0 }) === k)
    const frameOf = new Map()
    for (const k of keys) {
      const mine = members.filter((n) => chunkOf(n) === k).map((n) => n.id).sort().join(',')
      let found = -1
      for (let f = history.length - 1; f >= Math.max(0, history.length - 1 - K) && found < 0; f--) {
        const sameCoarse = [...history[f]].filter(over(k)).sort().join(',') === [...ids].filter(over(k)).sort().join(',')
        if (sameCoarse && at(f, k).sort().join(',') === mine) found = f
      }
      assert.ok(found >= 0, `chunk ${k} at frame ${frame} holds no recent choice of the layer`)
      frameOf.set(k, found)
    }
    // No hole that the layer's choice of that frame did not have.
    for (const n of all) {
      if (n.kids.length || n.path === '') continue
      const f = frameOf.get(chunkOf(n))
      const coveredThen = [...history[f]].some((id) => {
        const d = all.find((m) => m.id === id)
        return above(d, n)
      })
      if (coveredThen) assert.ok(members.some((m) => above(m, n)), `hole at ${n.id}, frame ${frame}`)
    }
    checks++
  }
  // Settled: once the layer stops changing, the batch draws exactly its choice.
  assert.deepEqual(new Set(batch.members().map((h) => nodeOf.get(h).id)), history[history.length - 1])
  assert.equal(batch.stats.pending, 0)
  // The test exercised the slicing: chunks waited, the batch was behind the layer, coarse changes forced barriers.
  assert.ok(spread > 50, 'spread ' + spread)
  assert.ok(behind > 50, 'behind ' + behind)
  assert.ok(batch.stats.barriers > 5, 'barriers ' + batch.stats.barriers)
  assert.ok(checks === frames + K + 2)
  const forced = batch.stats.forced
  batch.dispose()
  return { forced, barriers: batch.stats.barriers }
}

test('Time-sliced batch chunks keep the replacement rule on the Lean tile vectors', () => {
  const all = timeSlicedVectors({ covers: false })
  const some = timeSlicedVectors({ covers: true })
  // Same random run: naming the covered chunks takes fewer chunks along per barrier.
  assert.ok(some.forced / some.barriers < all.forced / all.barriers, JSON.stringify({ all, some }))
})

test('Compact blocks can reuse visible slots without making other geometry order-independent', async () => {
  const { compactMesh } = await import('../src/worlds/moglob-compact.js')
  const source = new Group(), tile = new Group()
  source.add(tile)
  const data = { drop: 0, boxes: [{ E: 4, N: 10, ground: 0, angle: 0.1, long: 2, h: 4, short: 2 }] }
  const a = compactMesh(data), b = compactMesh(data), ordered = compactMesh(data)
  ordered.geometry.userData = {}
  tile.add(a, b, ordered)
  const batch = createMeshBatcher({ source, name: 'cells', grid: 2000, budgetMs: Infinity })
  batch.update()
  const meshes = batch.root.children.filter(m => m.isInstancedMesh)
  assert.equal(meshes.length, 2)
  assert.equal(meshes.find(m => m.geometry.userData.unorderedInstances).count, 2)
  assert.equal(meshes.find(m => !m.geometry.userData.unorderedInstances).count, 1)
  batch.dispose()
})
