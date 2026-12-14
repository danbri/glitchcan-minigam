// Streams Moglob building cells (3D Tiles 1.1: tileset.json per level-8 cell,
// glTF tiles with KHR_mesh_quantization and EXT_mesh_gpu_instancing) into a
// local frame in metres. REPLACE refinement by screen-space error, a fetch
// limit and a resident-vertex budget with least-recently-used eviction, after
// londat docklands/globe/places.js and docklands/governor.js.
// Plan and limits: docs/convergence-plan-20261214.md.
import { Group } from 'three'
import { DOCKLANDS, Y_UP_TO_Z_UP, cellBox, localFrame, mul4 } from '../engine/geo-frame.js'

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
const R2D = 180 / Math.PI

/** URL of a cell folder. `base` is the root that holds moglob-1.1/, moglob-1.2/... */
export function cellURL(base, repo, key) {
  return base + repo + '/data/cells/' + key + '/'
}

/** Accept either the org root or one repository URL ("…/moglob-1.2/") as base. */
export function tileRoot(base) {
  let b = base.endsWith('/') ? base : base + '/'
  const m = /^(.*\/)?moglob-\d+\.\d+\/$/.exec(b)
  if (m) b = m[1] ?? './'
  return b
}

// Region (radians, heights above the ellipsoid) -> bounding sphere in the frame.
function sphereOf(region, frame) {
  const [w, s, e, n, h0, h1] = region
  const pts = []
  for (const lon of [w, e]) for (const lat of [s, n]) for (const h of [h0, h1]) pts.push(frame.toLocal(lon * R2D, lat * R2D, h))
  const c = [0, 1, 2].map((i) => pts.reduce((sum, p) => sum + p[i], 0) / pts.length)
  const rad = Math.max(...pts.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])))
  return { c, rad }
}

/**
 * options:
 *   base       root URL of the tile repositories (default https://moglob.github.io/)
 *   cells      [{ key: '8-255-201', repo: 'moglob-1.1' }, ...]
 *   frame      localFrame (default: the Docklands model frame)
 *   maxSSE     pixels of screen-space error before a tile is replaced by its children
 *   maxVertices resident vertex budget (instances count as one vertex each)
 *   maxFetch   requests in flight
 *   loadRadius metres from the eye within which a cell's tileset.json is read
 *   fetchJSON, fetchBuffer, parse(arrayBuffer, url) -> Promise<Object3D>  (injectable for tests)
 *   onChange   called when the drawn set changes
 *   budget     optional shared vertex budget (engine/vertex-budget.js): the
 *              streamer reports to its pool "cells" and checks the total
 *              against budget.max in place of maxVertices
 */
export function cellStreamer({
  base = 'https://moglob.github.io/',
  cells = [],
  frame = localFrame(DOCKLANDS),
  maxSSE = 24,
  maxVertices = 1_500_000,
  maxFetch = 4,
  loadRadius = 40000,
  fetchJSON = (url) =>
    fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(Error(url + ' ' + r.status)))),
  fetchBuffer = (url) =>
    fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(Error(url + ' ' + r.status)))),
  parse,
  onChange = () => {},
  budget = null,
} = {}) {
  const root = new Group()
  root.name = 'Moglob cells'
  const toLocal = frame.matrix()
  const sets = cells.map(({ key, repo }) => {
    const [z, x, y] = key.split('-').map(Number)
    const [w, s, e, n] = cellBox(z, x, y)
    const c = frame.toLocal((w + e) / 2, (s + n) / 2)
    const corner = frame.toLocal(w, s)
    return {
      key,
      repo,
      url: cellURL(tileRoot(base), repo, key),
      c,
      rad: Math.hypot(corner[0] - c[0], corner[2] - c[2]),
      state: null,
      root: null,
      credit: null,
    }
  })
  const loaded = new Set()
  const pool = budget?.pool('cells')
  const limit = () => budget?.max ?? maxVertices
  const total = () => (pool?.set(resident), budget ? budget.total() : resident)
  let inflight = 0,
    frameNo = 0,
    resident = 0,
    disposed = false
  const stats = { tilesets: 0, loaded: 0, drawn: 0, requested: 0, failed: 0, evicted: 0, vertices: 0 }

  function build(t, parentW, set, depth = 0) {
    const W = t.transform ? mul4(parentW ?? IDENTITY, t.transform) : parentW
    const uri = t.content?.uri ?? t.content?.url
    const { c, rad } = t.boundingVolume?.region
      ? sphereOf(t.boundingVolume.region, frame)
      : { c: [0, 0, 0], rad: Infinity }
    const node = {
      set,
      depth,
      err: t.geometricError ?? 0,
      within: t.extras?.refine_within_m ?? 0,
      uri: uri ? set.url + uri : null,
      M: mul4(toLocal, mul4(W ?? IDENTITY, Y_UP_TO_Z_UP)),
      c,
      rad,
      kids: [],
      state: null,
      object: null,
      verts: 0,
      used: 0,
    }
    node.kids = (t.children ?? []).map((k) => build(k, W, set, depth + 1))
    return node
  }

  function count(object) {
    let n = 0
    object.traverse((o) => {
      const g = o.geometry
      if (!g?.attributes?.position) return
      n += g.attributes.position.count
      if (o.isInstancedMesh) n += o.count
    })
    return n
  }

  function release(node) {
    if (!node.object) return
    node.object.removeFromParent()
    node.object.traverse((o) => {
      o.geometry?.dispose()
      for (const m of [o.material].flat()) m?.dispose?.()
    })
    resident -= node.verts
    node.object = null
    node.verts = 0
    node.state = null
    loaded.delete(node)
    stats.evicted++
  }

  async function load(node) {
    node.state = 'loading'
    inflight++
    stats.requested++
    try {
      const buffer = await fetchBuffer(node.uri)
      if (disposed) return
      const object = await parse(buffer, node.uri)
      if (disposed) {
        object.traverse((o) => o.geometry?.dispose())
        return
      }
      const holder = new Group()
      holder.matrixAutoUpdate = false
      holder.matrix.fromArray(node.M)
      holder.add(object)
      holder.visible = false
      root.add(holder)
      node.object = holder
      node.verts = count(holder)
      resident += node.verts
      node.state = 'ready'
      loaded.add(node)
    } catch (error) {
      node.state = 'failed'
      stats.failed++
      if (!disposed) console.warn('Moglob tile', node.uri, error)
    } finally {
      inflight--
      if (!disposed) onChange()
    }
  }

  async function openSet(set) {
    set.state = 'loading'
    try {
      const json = await fetchJSON(set.url + 'tileset.json')
      if (disposed) return
      set.credit = json.asset?.extras?.credit ?? null
      set.root = build(json.root, null, set)
      set.state = 'ready'
      stats.tilesets++
    } catch (error) {
      set.state = 'failed'
      if (!disposed) console.warn('Moglob cell', set.key, error)
    } finally {
      if (!disposed) onChange()
    }
  }

  const ready = (n) => !n.uri || n.state === 'ready' || n.state === 'failed'

  /**
   * Choose and request tiles for an eye position (frame metres) and a
   * projection factor K = viewport height / (2 tan(fov / 2)).
   */
  function update(eye, K) {
    if (disposed) return
    frameNo++
    const want = []
    const drawn = []
    for (const set of sets) {
      const d = Math.hypot(eye[0] - set.c[0], eye[2] - set.c[2]) - set.rad
      if (!set.state && d < loadRadius) openSet(set)
      if (set.state === 'ready') select(set.root)
    }
    function select(n) {
      const d = Math.max(1, Math.hypot(eye[0] - n.c[0], eye[1] - n.c[1], eye[2] - n.c[2]) - n.rad)
      const sse = (n.err * K) / d
      const refine = n.kids.length > 0 && (!n.uri || (sse > maxSSE && !(n.within && d > n.within)))
      if (refine) {
        const kidsReady = n.kids.every(ready)
        for (const k of n.kids) if (k.state === 'ready') k.used = frameNo
        if (kidsReady) {
          for (const k of n.kids) select(k)
          return
        }
        if (total() < limit() || !n.uri)
          for (const k of n.kids) if (k.uri && !k.state) want.push({ node: k, priority: sse })
      }
      if (!n.uri) return
      if (n.state === 'ready') {
        n.used = frameNo
        drawn.push(n)
      } else if (!n.state) want.push({ node: n, priority: sse * 2 })
    }
    want.sort((a, b) => b.priority - a.priority)
    for (const { node } of want) {
      if (inflight >= maxFetch) break
      if (!node.state) load(node)
    }
    let changed = false
    const shown = new Set(drawn)
    for (const n of loaded) {
      const visible = shown.has(n)
      if (n.object.visible !== visible) {
        n.object.visible = visible
        changed = true
      }
    }
    if (total() > limit()) {
      const idle = [...loaded].filter((n) => n.used !== frameNo).sort((a, b) => a.used - b.used)
      for (const n of idle) {
        if (total() <= limit() * 0.85) break
        release(n)
        changed = true
      }
    }
    stats.loaded = loaded.size
    stats.drawn = drawn.length
    stats.vertices = resident
    pool?.set(resident)
    if (changed) onChange()
  }

  function dispose() {
    disposed = true
    for (const n of [...loaded]) release(n)
    stats.loaded = stats.drawn = stats.vertices = 0
  }

  return {
    root,
    update,
    dispose,
    stats,
    credits: () => [...new Set(sets.map((s) => s.credit).filter(Boolean))],
    sets,
  }
}
