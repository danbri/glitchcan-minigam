// Streams Moglob building cells (3D Tiles 1.1: tileset.json per level-8 cell,
// glTF tiles with KHR_mesh_quantization and EXT_mesh_gpu_instancing) into a
// local frame in metres. REPLACE refinement by screen-space error, a fetch
// limit, and memory under the governor (engine/governor.js: pool "cells" for
// tile geometry, pool "cell-index" for the tileset trees), after londat
// docklands/globe/places.js and docklands/governor.js.
// Plan and limits: docs/convergence-plan-20261214.md.
import { Group } from 'three'
import { DOCKLANDS, Y_UP_TO_Z_UP, cellBox, localFrame, mul4 } from '../engine/geo-frame.js'
import { createGovernor, geometryBytes } from '../engine/governor.js'
import { DRAW, SPLIT, replaceAction } from '../engine/tile-plan.js'

// Draw batch chunk size in metres (docs/draw-calls-20261214.md, section 8).
export const CHUNK = 32000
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
 *   governor   optional memory governor (engine/governor.js), in place of budget
 *   chunk      metres: tiles go to draw batch chunks of this size (holder.userData.batchChunk)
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
  governor = null,
  chunk = CHUNK,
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
      nodes: 0,
      used: 0,
    }
  })
  const loaded = new Set()
  const gov =
    governor ?? budget?.governor ?? createGovernor({ tier: 'desktop', mem: Infinity, vertices: maxVertices })
  let inflight = 0,
    frameNo = 0,
    resident = 0,
    residentBytes = 0,
    lastEye = [0, 0, 0],
    disposed = false
  const far = (c) => Math.hypot(lastEye[0] - c[0], lastEye[2] - c[2])
  // Idle tiles for the governor: loaded, not drawn or wanted in this frame, never one on screen.
  const pool = gov.pool('cells', {
    kind: 'geometry',
    idle: () =>
      [...loaded]
        .filter((n) => n.used !== frameNo)
        .map((n) => ({
          bytes: n.bytes,
          age: frameNo - n.used,
          distance: far(n.c),
          visible: n.object.visible,
          free: () => {
            const b = n.bytes
            release(n)
            onChange()
            return b
          },
        })),
    stats: () => ({ tiles: loaded.size, drawn: stats.drawn }),
  })
  // Tileset trees (a GUESS of 300 bytes a node in JS): a cell far out of reach with no tile loaded can go and be read again.
  const NODE_BYTES = 300
  const indexPool = gov.pool('cell-index', {
    kind: 'cache',
    idle: () =>
      sets
        .filter((s) => s.state === 'ready' && far(s.c) - s.rad > loadRadius && ![...loaded].some((n) => n.set === s))
        .map((s) => ({
          bytes: s.nodes * NODE_BYTES,
          age: frameNo - s.used,
          distance: far(s.c),
          visible: false,
          free: () => {
            const b = s.nodes * NODE_BYTES
            s.root = null
            s.state = null
            s.nodes = 0
            tellIndex()
            return b
          },
        })),
    stats: () => ({ tilesets: sets.filter((s) => s.state === 'ready').length }),
  })
  const tell = () => pool.report({ bytes: residentBytes, vertices: resident })
  const tellIndex = () => indexPool.report({ bytes: sets.reduce((t, s) => t + s.nodes * NODE_BYTES, 0) })
  const stats = { tilesets: 0, loaded: 0, drawn: 0, requested: 0, failed: 0, evicted: 0, vertices: 0 }

  function build(t, parentW, set, depth = 0, parent = null) {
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
      bytes: 0,
      used: 0,
    }
    // Unit: the highest tile whose ancestors have no content. Tiles of two units
    // never replace each other, so the draw batch may update them apart.
    node.unit = parent && parent.unit === parent && !parent.uri ? node : (parent?.unit ?? node)
    node.kids = (t.children ?? []).map((k) => build(k, W, set, depth + 1, node))
    set.nodes++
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
    residentBytes -= node.bytes
    node.object = null
    node.verts = node.bytes = 0
    node.state = null
    loaded.delete(node)
    stats.evicted++
    tell()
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
      holder.userData.cell = node.set.key // knowledge graph: _FEATURE_ID_0 rows of this cell's features.json
      // Draw batch chunk (engine/mesh-batch.js): a square of `chunk` metres around the unit's centre.
      const u = node.unit.c
      holder.userData.batchChunk = Number.isFinite(chunk) ? Math.floor(u[0] / chunk) + ':' + Math.floor(u[2] / chunk) : 'all'
      holder.add(object)
      holder.visible = false
      root.add(holder)
      node.object = holder
      node.verts = count(holder)
      node.bytes = geometryBytes(holder)
      resident += node.verts
      residentBytes += node.bytes
      tell()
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
      set.nodes = 0
      set.root = build(json.root, null, set)
      set.state = 'ready'
      set.used = frameNo
      stats.tilesets++
      tellIndex()
    } catch (error) {
      set.state = 'failed'
      if (!disposed) console.warn('Moglob cell', set.key, error)
    } finally {
      if (!disposed) onChange()
    }
  }

  // REPLACE refinement (lean/Tiles.lean). A tile can draw once its content is in.
  // Absent: a failed load or an empty leaf, nothing to show there. Coverable: the
  // tile, or its descendants down to the first content, can be shown at once.
  const drawable = (n) => !!n.uri && n.state === 'ready'
  const absent = (n) => n.state === 'failed' || (!n.uri && !n.kids.length)
  const coverable = (n) => absent(n) || drawable(n) || (n.kids.length > 0 && n.kids.every(coverable))
  /**
   * Choose and request tiles for an eye position (frame metres) and a
   * projection factor K = viewport height / (2 tan(fov / 2)).
   */
  function update(eye, K) {
    if (disposed) return
    frameNo++
    lastEye = eye
    const sseMax = maxSSE * gov.qualityScale()
    const want = []
    const drawn = []
    for (const set of sets) {
      const d = Math.hypot(eye[0] - set.c[0], eye[2] - set.c[2]) - set.rad
      if (!set.state && d < loadRadius) openSet(set)
      if (set.state === 'ready') {
        set.used = frameNo
        select(set.root)
      }
    }
    // The first tiles with content at or below n: keep the loaded ones, ask for the rest.
    function frontier(n, priority, ask) {
      if (!n.uri) {
        for (const k of n.kids) frontier(k, priority, ask)
      } else if (n.state === 'ready') n.used = frameNo
      else if (ask && !n.state) want.push({ node: n, priority })
    }
    function select(n) {
      const d = Math.max(1, Math.hypot(eye[0] - n.c[0], eye[1] - n.c[1], eye[2] - n.c[2]) - n.rad)
      const sse = (n.err * K) / d
      const refine = n.kids.length > 0 && (!n.uri || (sse > sseMax && !(n.within && d > n.within)))
      const canSplit = n.kids.length > 0 && n.kids.every(coverable)
      // Proved rule (Tiles.cellsNew): split when the children can cover at once and
      // the tile wants refining or cannot draw (an evicted parent keeps its children).
      const action = replaceAction(false, canSplit, refine, drawable(n))
      if (action === SPLIT) {
        if (!refine && n.uri && !n.state && pool.room()) want.push({ node: n, priority: sse })
        for (const k of n.kids) select(k)
        return
      }
      if (refine) {
        const ask = !n.uri || pool.room()
        for (const k of n.kids) frontier(k, sse, ask)
      }
      if (action === DRAW) {
        n.used = frameNo
        drawn.push(n)
      } else if (n.uri && !n.state) want.push({ node: n, priority: sse * 2 })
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
    stats.drawn = drawn.length
    tell()
    gov.enforce()
    stats.loaded = loaded.size
    stats.vertices = resident
    if (changed) onChange()
  }

  function dispose() {
    disposed = true
    for (const n of [...loaded]) release(n)
    pool.dispose()
    indexPool.dispose()
    stats.loaded = stats.drawn = stats.vertices = 0
  }

  return {
    root,
    update,
    dispose,
    stats,
    credits: () => [...new Set(sets.map((s) => s.credit).filter(Boolean))],
    sets,
    governor: gov,
  }
}
