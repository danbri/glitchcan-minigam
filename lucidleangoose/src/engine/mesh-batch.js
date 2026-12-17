// Draw-call batching for streamed layers (Moglob cells, terrain patches).
// The source layer keeps choosing what is drawn by setting `visible` on the
// direct children of its root (one child = one item: a cell tile holder, a
// terrain patch). The batcher hides the source root from the renderer and
// draws the visible items merged, per spatial chunk: one mesh per material
// and one InstancedMesh per instanced geometry and material. Each chunk has
// its own bounds (the renderer culls it), is updated whole between two frames
// (a time budget spreads changed chunks over frames), and rewrites only the
// vertex ranges of items that came. The rule for the layer's replacement
// (a parent and its children never drawn together, no holes) is at
// createMeshBatcher. Why and measurements: docs/draw-calls-20261214.md.
import {
  BufferAttribute,
  BufferGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  Sphere,
  Vector3,
} from 'three'

const MERGED = ['position', 'normal', 'color', 'uv']
const SIZE = { position: 3, normal: 3, color: 4, uv: 2 }
const DEFAULT = { position: 0, normal: 0, color: 1, uv: 0 }

/** A key that is equal for materials the renderer draws the same way. */
export function materialKey(m) {
  const hex = (c) => (c?.getHexString ? c.getHexString() : '')
  return [
    m.type,
    hex(m.color),
    hex(m.emissive),
    m.emissiveIntensity ?? 1,
    m.vertexColors ? 1 : 0,
    m.roughness ?? '',
    m.metalness ?? '',
    m.transparent ? 1 : 0,
    m.opacity,
    m.side,
    m.depthWrite ? 1 : 0,
    m.depthTest ? 1 : 0,
    m.alphaTest || 0,
    m.blending,
    m.fog ? 1 : 0,
    m.map?.uuid ?? '',
    m.userData?.nightLit ? 1 : 0,
    m.userData?.emitter ?? '',
    // a shader material draws its own way, and the WebGPU mesh pass picks its look by the name (gpu-facade.js
    // classifyFacade): two shader materials with the same plain properties are different materials
    m.isShaderMaterial ? m.name + '|' + m.vertexShader.length + '|' + m.fragmentShader.length : '',
  ].join('|')
}

const signatures = new WeakMap()
/** Content signature of a small geometry (instanced templates are merged by content, not by object). */
export function geometrySignature(g) {
  let s = signatures.get(g)
  if (s) return s
  const p = g.attributes.position
  const parts = [p.count, g.index?.count ?? -1]
  if (p.count <= 256) {
    for (let i = 0; i < p.count; i++) parts.push(p.getX(i).toFixed(4), p.getY(i).toFixed(4), p.getZ(i).toFixed(4))
    if (g.index) for (let i = 0; i < g.index.count; i++) parts.push(g.index.getX(i))
    s = parts.join(',')
  } else s = 'g' + g.uuid
  signatures.set(g, s)
  return s
}

// Attributes the mesh renderer (gpu-mesh.js) reads beyond MERGED: a mesh with
// any of them is drawn as a copy of its own. Others (for example glTF feature
// ids) are not drawn, so they do not stop a merge.
const DRAWN_EXTRA = ['wall', 'paving', 'trait', 'panel', 'skinIndex', 'skinWeight']
const mergeable = (o) => !Array.isArray(o.material) && !DRAWN_EXTRA.some((a) => o.geometry.attributes[a])
const plain = (o) => o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && mergeable(o)

/**
 * Merge plain meshes into one geometry. parts: [{ mesh, matrix (to batch space) }].
 * Positions and normals transformed in doubles, stored as float32.
 */
export function mergeMeshes(parts) {
  let vertices = 0,
    indices = 0
  const has = new Set(['position', 'normal'])
  for (const { mesh } of parts) {
    const g = mesh.geometry
    vertices += g.attributes.position.count
    indices += g.index ? g.index.count : g.attributes.position.count
    for (const a of MERGED) if (g.attributes[a]) has.add(a)
    if (mesh.material.vertexColors) has.add('color')
  }
  const arrays = {}
  for (const a of has) arrays[a] = new Float32Array(vertices * SIZE[a]).fill(DEFAULT[a])
  const index = new Uint32Array(indices)
  const normalMatrix = new Matrix4()
  const v = new Vector3()
  let base = 0,
    at = 0
  for (const { mesh, matrix } of parts) {
    const g = mesh.geometry
    const n = g.attributes.position.count
    const e = matrix.elements
    const pos = g.attributes.position
    // Plain float arrays are read directly (the same numbers as getX, without its checks).
    const direct = (a) => !a.isInterleavedBufferAttribute && !a.normalized && a.itemSize === 3 && a.array instanceof Float32Array
    const P = arrays.position
    if (direct(pos)) {
      const src = pos.array
      for (let i = 0, k = 3 * base; i < n; i++, k += 3) {
        const x = src[3 * i],
          y = src[3 * i + 1],
          z = src[3 * i + 2]
        P[k] = e[0] * x + e[4] * y + e[8] * z + e[12]
        P[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]
        P[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]
      }
    } else
      for (let i = 0; i < n; i++) {
        const x = pos.getX(i),
          y = pos.getY(i),
          z = pos.getZ(i)
        const k = 3 * (base + i)
        P[k] = e[0] * x + e[4] * y + e[8] * z + e[12]
        P[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]
        P[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]
      }
    const nrm = g.attributes.normal
    if (nrm) {
      normalMatrix.copy(matrix).invert().transpose()
      if (direct(nrm)) {
        // Vector3.transformDirection, inline: the upper 3 x 3, then normalised.
        const m = normalMatrix.elements,
          src = nrm.array,
          N = arrays.normal
        for (let i = 0, k = 3 * base; i < n; i++, k += 3) {
          const x0 = src[3 * i],
            y0 = src[3 * i + 1],
            z0 = src[3 * i + 2]
          const x = m[0] * x0 + m[4] * y0 + m[8] * z0,
            y = m[1] * x0 + m[5] * y0 + m[9] * z0,
            z = m[2] * x0 + m[6] * y0 + m[10] * z0
          const inv = 1 / (Math.sqrt(x * x + y * y + z * z) || 1)
          N[k] = x * inv
          N[k + 1] = y * inv
          N[k + 2] = z * inv
        }
      } else
        for (let i = 0; i < n; i++) {
          v.set(nrm.getX(i), nrm.getY(i), nrm.getZ(i)).transformDirection(normalMatrix)
          v.toArray(arrays.normal, 3 * (base + i))
        }
    }
    for (const a of ['color', 'uv']) {
      const src = g.attributes[a]
      if (!src || !arrays[a]) continue
      const size = SIZE[a]
      for (let i = 0; i < n; i++) {
        const k = size * (base + i)
        arrays[a][k] = src.getX(i)
        if (size > 1) arrays[a][k + 1] = src.getY(i)
        if (size > 2 && src.itemSize > 2) arrays[a][k + 2] = src.getZ(i)
        if (size > 3 && src.itemSize > 3) arrays[a][k + 3] = src.getW(i)
      }
    }
    if (g.index && !g.index.isInterleavedBufferAttribute) {
      const src = g.index.array
      for (let i = 0, c = g.index.count; i < c; i++) index[at++] = src[i] + base
    } else if (g.index) for (let i = 0; i < g.index.count; i++) index[at++] = g.index.getX(i) + base
    else for (let i = 0; i < n; i++) index[at++] = base + i
    base += n
  }
  const geometry = new BufferGeometry()
  for (const a of has) geometry.setAttribute(a, new BufferAttribute(arrays[a], SIZE[a]))
  geometry.setIndex(new BufferAttribute(index, 1))
  geometry.computeBoundingSphere()
  return geometry
}

/**
 * Merge instanced meshes of one template geometry into one InstancedMesh's data. Instance colours keep a fourth
 * component when a part has one (data for the shader, for example a tower's Life board, titan-city-plan.js
 * lifeCode); parts without it get 1 there. colourSize: 0 (no colours), 3 or 4.
 */
export function mergeInstances(parts) {
  const count = parts.reduce((t, { mesh }) => t + mesh.count, 0)
  const matrices = new Float32Array(count * 16)
  const size = parts.some(({ mesh }) => mesh.instanceColor?.itemSize === 4) ? 4 : 3
  const colours = parts.some(({ mesh }) => mesh.instanceColor) ? new Float32Array(count * size).fill(1) : null
  let k = 0
  for (const { mesh, matrix } of parts) {
    const a = matrix.elements,
      src = mesh.instanceMatrix.array
    for (let i = 0; i < mesh.count; i++, k++) {
      // matrix x instance (column-major), inline: tiles hold tens of thousands of boxes.
      const o = 16 * i,
        d = 16 * k
      for (let c = 0; c < 4; c++) {
        const b0 = src[o + 4 * c],
          b1 = src[o + 4 * c + 1],
          b2 = src[o + 4 * c + 2],
          b3 = src[o + 4 * c + 3]
        for (let r = 0; r < 4; r++) matrices[d + 4 * c + r] = a[r] * b0 + a[4 + r] * b1 + a[8 + r] * b2 + a[12 + r] * b3
      }
      if (colours && mesh.instanceColor) {
        colours[size * k] = mesh.instanceColor.getX(i)
        colours[size * k + 1] = mesh.instanceColor.getY(i)
        colours[size * k + 2] = mesh.instanceColor.getZ(i)
        if (size === 4 && mesh.instanceColor.itemSize === 4) colours[size * k + 3] = mesh.instanceColor.getW(i)
      }
    }
  }
  return { count, matrices, colours, colourSize: colours ? size : 0 }
}

// Copy n instance colours from src (stride ss) at `from` to dst (stride ds) at `to`; a fourth component the source
// lacks stays as dst has it (filled with 1).
function copyColours(dst, ds, src, ss, from, to, n) {
  if (ds === ss) dst.set(src.subarray(from * ss, (from + n) * ss), to * ds)
  else for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) dst[(to + i) * ds + j] = src[(from + i) * ss + j]
}

// A slab: one merged plain mesh of a chunk (one material). Vertices live in
// ranges that items keep while they are drawn; a freed range is reused. Only
// the ranges written since a renderer's last upload go to the GPU again
// (geometry.userData.partial, read by gpu-mesh.js); the index is rewritten
// compactly, so the draw asks for exactly the drawn items' indices.
const LOG_MAX = 256
// Draws a merged plain mesh may take for its items in view (gpu-mesh.js).
const RUNS = 2
// Bytes a renderer writes: gpu-mesh.js interleaves 28 floats a vertex, 20 an instance.
const VERTEX_BYTES = 112,
  INSTANCE_BYTES = 80
let slabBase = 0
function createSlab(names, material, from, anchor, label) {
  const geometry = new BufferGeometry()
  const slab = {
    names: new Set(names),
    cap: 0,
    icap: 0,
    top: 0,
    live: 0,
    free: [], // [start, count], sorted by start
    entries: new Map(), // item -> [{ start, count, g }]
    geometry,
    partial: { base: ++slabBase, version: 0, floor: 0, log: [], vertexCount: 0, indexCount: 0 },
    refill: false,
    written: 0,
  }
  geometry.userData.partial = slab.partial
  geometry.userData.maxRuns = RUNS
  const mesh = new Mesh(geometry, material.clone())
  mesh.name = label + ' · ' + (from.material.name || from.name || 'merged')
  mesh.renderOrder = from.renderOrder
  mesh.castShadow = from.castShadow
  mesh.receiveShadow = from.receiveShadow
  mesh.position.copy(anchor)
  mesh.updateMatrix()
  mesh.matrixAutoUpdate = false
  slab.mesh = mesh
  return slab
}

// Only ordinary growth preserves both row numbers and the packed layout.
function resizeSlab(slab, cap, compact) {
  const old = slab.geometry.attributes
  const grow = slab.cap > 0 && cap > slab.cap && !compact
  const arrays = {}
  for (const a of slab.names) arrays[a] = new Float32Array(cap * SIZE[a]).fill(DEFAULT[a])
  if (compact) {
    let at = 0
    for (const list of slab.entries.values())
      for (const e of list) {
        for (const a of slab.names) arrays[a].set(old[a].array.subarray(e.start * SIZE[a], (e.start + e.count) * SIZE[a]), at * SIZE[a])
        e.start = at
        at += e.count
      }
    slab.top = at
    slab.free = []
  } else for (const a of slab.names) if (old[a]) arrays[a].set(old[a].array.subarray(0, Math.min(old[a].array.length, cap * SIZE[a])))
  for (const a of slab.names) slab.geometry.setAttribute(a, new BufferAttribute(arrays[a], SIZE[a]))
  // Three's WebGL renderer owns separate attribute buffers. Start tracking
  // their edits only after it has uploaded these arrays. The WebGPU stage
  // reads the slab log directly and never calls BufferAttribute.onUpload.
  slab.glUploaded = false
  slab.geometry.attributes.position.onUpload(() => { slab.glUploaded = true })
  slab.cap = cap
  slab.refill = true
  if (!grow) {
    slab.partial.base = ++slabBase
    slab.partial.log = []
    slab.partial.floor = ++slab.partial.version
  }
}

function allocRange(slab, n) {
  for (let i = 0; i < slab.free.length; i++) {
    const f = slab.free[i]
    if (f[1] < n) continue
    const start = f[0]
    f[0] += n
    f[1] -= n
    if (!f[1]) slab.free.splice(i, 1)
    return start
  }
  if (slab.top + n > slab.cap) resizeSlab(slab, Math.max(slab.top + n, Math.ceil(slab.cap * 1.5), 1024), false)
  const start = slab.top
  slab.top += n
  return start
}

function freeRange(slab, start, count) {
  const f = slab.free
  let i = 0
  while (i < f.length && f[i][0] < start) i++
  f.splice(i, 0, [start, count])
  // Merge with the neighbours; a range at the top lowers the top.
  if (i + 1 < f.length && f[i][0] + f[i][1] === f[i + 1][0]) f.splice(i, 2, [f[i][0], f[i][1] + f[i + 1][1]])
  if (i > 0 && f[i - 1][0] + f[i - 1][1] === f[i][0]) f.splice(i - 1, 2, [f[i - 1][0], f[i - 1][1] + f[i][1]])
  const last = f[f.length - 1]
  if (last && last[0] + last[1] === slab.top) {
    slab.top = last[0]
    f.pop()
  }
}

function slabAdd(slab, item, list) {
  // A part with an attribute the slab lacks: add it (one full upload).
  for (const { g } of list)
    for (const a of MERGED)
      if (g.attributes[a] && !slab.names.has(a)) {
        slab.names.add(a)
        if (slab.cap) resizeSlab(slab, slab.cap, false)
      }
  const out = []
  for (const { g } of list) {
    const n = g.attributes.position.count
    const start = allocRange(slab, n)
    const attrs = slab.geometry.attributes
    for (const a of slab.names) {
      const dst = attrs[a].array,
        size = SIZE[a]
      if (g.attributes[a]) dst.set(g.attributes[a].array, start * size)
      else dst.fill(DEFAULT[a], start * size, (start + n) * size)
      if (slab.glUploaded) {
        const attr = attrs[a]
        // A culled slab can change many times between draws. Keep pending
        // edits until Three consumes them, bounding the list while hidden.
        if (attr.updateRanges.length >= LOG_MAX) {
          attr.clearUpdateRanges()
          attr.addUpdateRange(0, slab.top * size)
        } else attr.addUpdateRange(start * size, n * size)
        attr.needsUpdate = true
      }
    }
    const p = slab.partial
    p.log.push({ v: ++p.version, start, count: n })
    if (p.log.length > LOG_MAX) {
      p.log = []
      p.floor = p.version
    }
    slab.written += n * VERTEX_BYTES
    slab.live += n
    out.push({ start, count: n, g })
  }
  slab.entries.set(item, out)
}

function slabRemove(slab, item) {
  const list = slab.entries.get(item)
  if (!list) return
  for (const e of list) {
    freeRange(slab, e.start, e.count)
    slab.live -= e.count
  }
  slab.entries.delete(item)
}

// After adds and removes: compact if half the capacity is holes, then the
// index (drawn items only, in order), the draw range and the bounds.
function slabFinish(slab) {
  if (slab.cap > 4096 && slab.live < slab.cap / 2) resizeSlab(slab, Math.max(1024, Math.ceil(slab.live * 1.25)), true)
  let total = 0
  for (const list of slab.entries.values()) for (const e of list) total += e.g.index.count
  const g = slab.geometry
  if (!g.index || total > slab.icap) {
    slab.icap = Math.max(total, Math.ceil(slab.icap * 1.5), 1024)
    g.setIndex(new BufferAttribute(new Uint32Array(slab.icap), 1))
  }
  const index = g.index.array
  let at = 0
  const sphere = new Sphere().makeEmpty()
  // Items in the index sorted along x then z (a coarse grid), each a range
  // with its bounds: the renderer draws the ranges in view in RUNS runs.
  const order = []
  for (const list of slab.entries.values()) for (const e of list) order.push(e)
  const cellOf = (e) => Math.floor(e.g.boundingSphere.center.z / 2000) * 4096 + Math.floor(e.g.boundingSphere.center.x / 2000)
  order.sort((a, b) => cellOf(a) - cellOf(b))
  const ranges = []
  for (const e of order) {
    const src = e.g.index.array
    if (e.start === 0) index.set(src, at)
    else for (let i = 0; i < src.length; i++) index[at + i] = src[i] + e.start
    ranges.push({ start: at, count: src.length, sphere: e.g.boundingSphere })
    at += src.length
    sphere.union(e.g.boundingSphere)
  }
  g.userData.ranges = ranges
  g.index.version++
  slab.partial.vertexCount = slab.top
  slab.partial.indexCount = total
  g.setDrawRange(0, total)
  g.boundingSphere = sphere
  if (slab.refill) slab.written = slab.top * VERTEX_BYTES
  slab.refill = false
  slab.written += total * 4
}

/**
 * options:
 *   source    the layer's root (an Object3D whose direct children are the items)
 *   name      for the batch root and its meshes
 *   chunk key of an item: item.userData.batchChunk when the layer sets it (a string; null: the item
 *             spans chunks, see "coarse" below), else chunkOf(item), else by grid
 *   grid      metres: items with factor x radius under grid share a grid cell of this size (power of
 *             two); Infinity (the default): one chunk for the whole layer
 *   factor    a larger item groups with others in cells of factor x its radius (power-of-two sizes)
 *   budgetMs  chunk updates per update(): always one, then more while the time spent is under budgetMs
 *             (default 2; Infinity: every changed chunk at once, as before)
 *   onBytes   optional (bytes, vertices) -> void: the merged copies, for a memory pool
 * Returns { root, update() -> true when a chunk changed, stats, chunks, members, dispose }.
 * Call update() after the layer's own update, in the same frame.
 *
 * The replacement rule. A chunk is updated whole inside one update(), so the
 * renderer sees a chunk either as it was or as the layer chose it in that
 * frame. Chunks are updated oldest change first, so none is more than
 * (changed chunks) frames behind. A layer that sets batchChunk keeps each
 * independent subtree of its tile tree inside one chunk (a parent and its
 * children share a chunk); items that span chunks get null and go to the
 * coarse chunk '*': when it changes, every changed chunk is updated in that
 * same frame (a barrier). A coarse item may name the chunks that can hold its
 * descendants (userData.batchCovers(key) -> boolean); when every coarse item
 * added or removed does, the barrier takes along only the changed chunks under
 * them. Then every chunk holds the layer's choice of one frame with the coarse
 * items over it that it holds now: no parent with a child, and no hole that the
 * layer's own choice did not have. Tested in tests/mesh-batch.test.js.
 */
export function createMeshBatcher({ source, name = 'Batch', grid = Infinity, factor = 2, chunkOf = null, budgetMs = 2, onBytes = null } = {}) {
  const root = new Group()
  root.name = name + ' (batched)'
  root.matrixAutoUpdate = false
  const chunks = new Map()
  const itemInfo = new WeakMap()
  const ids = new WeakMap()
  let revs = 0
  const stats = {
    chunks: 0,
    meshes: 0,
    items: 0,
    pending: 0,
    rebuilt: 0,
    rebuilds: 0,
    barriers: 0,
    // Chunks updated by barriers (the coarse chunk included), the time of the last barrier's update and the longest.
    forced: 0,
    lastBarrierMs: 0,
    maxBarrierMs: 0,
    vertices: 0,
    bytes: 0,
    standalone: 0,
    buildMs: 0,
    maxBuildMs: 0,
    // Of buildMs: transforming the parts of items new to their chunk (once per item).
    partsMs: 0,
    // Bytes to upload again (estimate): new ranges, indices, refilled instances.
    written: 0,
    writtenTotal: 0,
  }
  const rel = new Matrix4()
  let frameNo = 0

  // Matrix of o in the source root's space (its parents' local matrices, in doubles).
  function toSource(o, out) {
    out.identity()
    for (let p = o; p && p !== source; p = p.parent) {
      if (p.matrixAutoUpdate) p.updateMatrix()
      out.premultiply(p.matrix)
    }
    return out
  }

  // An item's leaf meshes and its bounding sphere (cached per item and geometry
  // set). Every frame visits every drawn item: the check of a cached entry
  // compares objects and numbers only (no traversal, no strings).
  const same = (i, item) => {
    if (item.children.length !== i.children) return false
    const l = i.leaves,
      g = i.geoms
    for (let k = 0; k < l.length; k++) {
      const o = l[k]
      if (o.geometry !== g[k] || (o.isInstancedMesh && (o.count !== i.counts[k] || o.instanceMatrix.version !== i.versions[k])))
        return false
    }
    return true
  }
  function info(item) {
    let i = itemInfo.get(item)
    if (i && same(i, item)) return i
    const leaves = []
    item.traverse((o) => {
      if ((o.isMesh || o.isInstancedMesh) && o.geometry?.attributes?.position?.count) leaves.push(o)
    })
    const stamp = leaves.map((o) => o.geometry.uuid + ':' + (o.isInstancedMesh ? o.count + ':' + o.instanceMatrix.version : '')).join(',')
    if (i && i.stamp === stamp) {
      i.children = item.children.length
      return i
    }
    const c = new Vector3(),
      s = new Sphere()
    let r = 0,
      n = 0
    const all = []
    for (const o of leaves) {
      const g = o.geometry
      if (o.isInstancedMesh) {
        if (!o.boundingSphere) o.computeBoundingSphere()
        s.copy(o.boundingSphere)
      } else {
        if (!g.boundingSphere) g.computeBoundingSphere()
        s.copy(g.boundingSphere)
      }
      s.applyMatrix4(toSource(o, rel))
      all.push(s.clone())
      c.add(s.center)
      n++
    }
    if (n) c.divideScalar(n)
    for (const t of all) r = Math.max(r, c.distanceTo(t.center) + t.radius)
    i = {
      stamp,
      rev: ++revs,
      leaves,
      geoms: leaves.map((o) => o.geometry),
      counts: leaves.map((o) => o.count),
      versions: leaves.map((o) => o.instanceMatrix?.version),
      children: item.children.length,
      centre: c,
      radius: r,
      key: i?.key,
    }
    if (!ids.has(item)) ids.set(item, ++revs)
    itemInfo.set(item, i)
    return i
  }

  // The chunk of an item, fixed for its life (an item never moves between chunks).
  function chunkKey(item, i) {
    if (item.userData && 'batchChunk' in item.userData) return item.userData.batchChunk ?? '*'
    if (i.key != null) return i.key
    if (chunkOf) i.key = chunkOf(item) ?? '*'
    else if (!Number.isFinite(grid)) i.key = 'all'
    else {
      const b = Math.max(Math.ceil(Math.log2(grid)), Math.ceil(Math.log2(Math.max(1, i.radius * factor))))
      const size = 2 ** b
      // Half a cell off the frame origin, so the busy centre is not on a cell corner.
      i.key = b + ':' + Math.floor(i.centre.x / size + 0.5) + ':' + Math.floor(i.centre.z / size + 0.5)
    }
    return i.key
  }

  const bytesOf = (g) =>
    Object.values(g.attributes).reduce((t, a) => t + a.array.byteLength, 0) + (g.index?.array.byteLength ?? 0)

  // One item's parts in a chunk's space (relative to the chunk's anchor),
  // cached per item, its geometry set and the anchor: an update only copies.
  const parts = new WeakMap()
  function partsOf(item, anchor, akey) {
    const i = info(item)
    let c = parts.get(item)
    if (c && c.stamp === i.stamp && c.akey === akey) return c
    const toBatch = new Matrix4().makeTranslation(-anchor.x, -anchor.y, -anchor.z)
    c = { stamp: i.stamp, akey, plains: new Map(), instanced: new Map(), alone: [] }
    for (const o of i.leaves) {
      let shown = true
      for (let p = o; p && p !== source; p = p.parent) if (!p.visible) shown = false
      if (!shown || o.count === 0) continue
      const matrix = toSource(o, new Matrix4()).premultiply(toBatch)
      if (o.isInstancedMesh && mergeable(o)) {
        const k = geometrySignature(o.geometry) + '#' + materialKey(o.material) + (o.geometry.userData.unorderedInstances ? '#unordered' : '')
        const { count, matrices, colours, colourSize } = mergeInstances([{ mesh: o, matrix }])
        const list = c.instanced.get(k) ?? []
        list.push({ from: o, count, matrices, colours, colourSize, sphere: instanceSphere(o.geometry, matrices, count) })
        c.instanced.set(k, list)
      } else if (plain(o)) {
        const k = materialKey(o.material) + '#' + o.renderOrder
        const g = mergeMeshes([{ mesh: o, matrix }])
        const list = c.plains.get(k) ?? []
        list.push({ from: o, g })
        c.plains.set(k, list)
      } else c.alone.push({ from: o, matrix })
    }
    c.bytes = 0
    for (const list of c.plains.values()) for (const p of list) c.bytes += bytesOf(p.g)
    for (const list of c.instanced.values()) for (const p of list) c.bytes += p.matrices.byteLength + (p.colours?.byteLength ?? 0)
    parts.set(item, c)
    return c
  }

  // Bounds of instances of a template (as InstancedMesh.computeBoundingSphere), once per item.
  function instanceSphere(geometry, matrices, count) {
    if (!geometry.boundingSphere) geometry.computeBoundingSphere()
    const { center: c, radius } = geometry.boundingSphere
    // A box around the instance spheres, then the sphere around the box (cheap, a little larger).
    let x0 = Infinity,
      y0 = Infinity,
      z0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity,
      z1 = -Infinity
    for (let i = 0; i < count; i++) {
      const e = matrices,
        o = 16 * i
      const x = e[o] * c.x + e[o + 4] * c.y + e[o + 8] * c.z + e[o + 12],
        y = e[o + 1] * c.x + e[o + 5] * c.y + e[o + 9] * c.z + e[o + 13],
        z = e[o + 2] * c.x + e[o + 6] * c.y + e[o + 10] * c.z + e[o + 14]
      const r =
        radius *
        Math.sqrt(
          Math.max(
            e[o] * e[o] + e[o + 1] * e[o + 1] + e[o + 2] * e[o + 2],
            e[o + 4] * e[o + 4] + e[o + 5] * e[o + 5] + e[o + 6] * e[o + 6],
            e[o + 8] * e[o + 8] + e[o + 9] * e[o + 9] + e[o + 10] * e[o + 10],
          ),
        )
      x0 = Math.min(x0, x - r)
      y0 = Math.min(y0, y - r)
      z0 = Math.min(z0, z - r)
      x1 = Math.max(x1, x + r)
      y1 = Math.max(y1, y + r)
      z1 = Math.max(z1, z + r)
    }
    if (!count) return new Sphere().makeEmpty()
    const centre = new Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    return new Sphere(centre, Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2)
  }
  const unionOf = (spheres) => spheres.reduce((u, x) => u.union(x), new Sphere().makeEmpty())

  // Instanced meshes of a chunk keep the same scheme as slabs: each item has
  // its instance ranges; a removed item's matrices become zero (no area, and
  // the renderer skips them when it culls); a freed range is reused; the
  // renderer recomputes bounds only for the logged ranges
  // (mesh.userData.partial). Compacted when half the instances are holes.
  function createInst(from, anchor) {
    // Made empty: the arrays come with the first item.
    const mesh = new InstancedMesh(from.geometry.clone(), from.material.clone(), 0)
    mesh.name = name + ' · ' + (from.material.name || from.name || 'merged')
    mesh.renderOrder = from.renderOrder
    mesh.castShadow = from.castShadow
    mesh.receiveShadow = from.receiveShadow
    mesh.frustumCulled = from.frustumCulled
    // The merged instances span the chunk: the renderer culls them one by one.
    mesh.userData.cullInstances = true
    mesh.position.copy(anchor)
    mesh.updateMatrix()
    mesh.matrixAutoUpdate = false
    // colourSize: the instance colours' components (0 none, 3, or 4 with data for the shader)
    const inst = { mesh, cap: 0, top: 0, live: 0, free: [], entries: new Map(), colourSize: 0, written: 0 }
    inst.partial = mesh.userData.partial = { base: ++slabBase, version: 0, floor: 0, log: [] }
    return inst
  }
  function instResize(inst, cap, compact) {
    const old = inst.mesh.instanceMatrix,
      oldC = inst.mesh.instanceColor
    const matrices = new Float32Array(cap * 16)
    const cs = inst.colourSize
    const colours = cs ? new Float32Array(cap * cs).fill(1) : null
    if (compact) {
      let at = 0
      for (const list of inst.entries.values())
        for (const e of list) {
          matrices.set(old.array.subarray(e.start * 16, (e.start + e.count) * 16), at * 16)
          if (colours && oldC) copyColours(colours, cs, oldC.array, oldC.itemSize, e.start, at, e.count)
          e.start = at
          at += e.count
        }
      inst.top = at
      inst.free = []
    } else if (inst.cap) {
      matrices.set(old.array.subarray(0, inst.top * 16))
      if (colours && oldC) copyColours(colours, cs, oldC.array, oldC.itemSize, 0, 0, inst.top)
    }
    const version = Math.max(old.version, oldC?.version ?? 0) + 1
    inst.mesh.instanceMatrix = new InstancedBufferAttribute(matrices, 16)
    inst.mesh.instanceMatrix.version = version
    inst.mesh.instanceColor = colours ? new InstancedBufferAttribute(colours, cs) : null
    if (colours) inst.mesh.instanceColor.version = version
    inst.cap = cap
    inst.written += inst.top * INSTANCE_BYTES
    inst.partial.base = ++slabBase
    inst.partial.log = []
    inst.partial.floor = ++inst.partial.version
  }
  function instLog(inst, start, count) {
    const p = inst.partial
    p.log.push({ v: ++p.version, start, count })
    if (p.log.length > LOG_MAX) {
      p.log = []
      p.floor = p.version
    }
  }
  function instAdd(inst, item, list) {
    const need = list.reduce((m, p) => Math.max(m, p.colours ? (p.colourSize ?? 3) : 0), 0)
    if (need > inst.colourSize) {
      inst.colourSize = need
      if (inst.cap) instResize(inst, inst.cap, false)
    }
    const out = []
    for (const p of list) {
      // First fit in the free list, else at the top (growing by half).
      let start = -1
      for (let i = 0; i < inst.free.length && start < 0; i++) {
        const f = inst.free[i]
        if (f[1] < p.count) continue
        start = f[0]
        f[0] += p.count
        f[1] -= p.count
        if (!f[1]) inst.free.splice(i, 1)
      }
      if (start < 0) {
        if (inst.top + p.count > inst.cap) instResize(inst, Math.max(inst.top + p.count, Math.ceil(inst.cap * 1.5), 256), false)
        start = inst.top
        inst.top += p.count
      }
      inst.mesh.instanceMatrix.array.set(p.matrices, start * 16)
      const cs = inst.colourSize
      if (cs) {
        const c = inst.mesh.instanceColor.array
        c.fill(1, start * cs, (start + p.count) * cs)
        if (p.colours) copyColours(c, cs, p.colours, p.colourSize ?? 3, 0, start, p.count)
      }
      instLog(inst, start, p.count)
      inst.written += p.count * INSTANCE_BYTES
      inst.live += p.count
      out.push({ start, count: p.count, sphere: p.sphere })
    }
    inst.entries.set(item, out)
  }
  function instRemove(inst, item) {
    const list = inst.entries.get(item)
    if (!list) return
    for (const e of list) {
      inst.mesh.instanceMatrix.array.fill(0, e.start * 16, (e.start + e.count) * 16)
      instLog(inst, e.start, e.count)
      inst.live -= e.count
      // Into the free list (sorted, merged; a range at the top lowers the top).
      const f = inst.free
      let i = 0
      while (i < f.length && f[i][0] < e.start) i++
      f.splice(i, 0, [e.start, e.count])
      if (i + 1 < f.length && f[i][0] + f[i][1] === f[i + 1][0]) f.splice(i, 2, [f[i][0], f[i][1] + f[i + 1][1]])
      if (i > 0 && f[i - 1][0] + f[i - 1][1] === f[i][0]) f.splice(i - 1, 2, [f[i - 1][0], f[i - 1][1] + f[i][1]])
      const last = f[f.length - 1]
      if (last && last[0] + last[1] === inst.top) {
        inst.top = last[0]
        f.pop()
      }
    }
    inst.entries.delete(item)
  }
  function instFinish(inst) {
    if (inst.top > 1024 && inst.live < inst.top / 2) instResize(inst, Math.max(256, Math.ceil(inst.live * 1.25)), true)
    const m = inst.mesh
    m.count = inst.top
    m.instanceMatrix.version++
    if (m.instanceColor) m.instanceColor.version = m.instanceMatrix.version
    const spheres = []
    for (const list of inst.entries.values()) for (const e of list) spheres.push(e.sphere)
    m.boundingSphere = unionOf(spheres)
  }

  function freeMesh(o) {
    o.removeFromParent()
    o.geometry.dispose()
    if (o.isInstancedMesh) o.dispose()
    o.material.dispose?.()
  }

  function freeChunk(chunk) {
    for (const s of chunk.slabs.values()) freeMesh(s.mesh)
    for (const inst of chunk.instanced.values()) freeMesh(inst.mesh)
    for (const list of chunk.alone.values()) for (const m of list) freeMesh(m)
    chunk.slabs.clear()
    chunk.instanced.clear()
    chunk.alone.clear()
    chunk.items = []
  }

  // Bring one chunk to the items the layer draws now: free the ranges of items
  // that left, write those that came; instanced meshes of a changed key are
  // refilled. The chunk changes as a whole, between two frames.
  function updateChunk(chunk, items) {
    if (!chunk.anchor) {
      // Fixed for the chunk's life, so cached parts stay valid; 4 km steps.
      const c = info(items[0]).centre
      chunk.anchor = new Vector3(Math.round(c.x / 4096) * 4096, Math.round(c.y / 4096) * 4096, Math.round(c.z / 4096) * 4096)
      chunk.akey = chunk.anchor.toArray().join(',')
    }
    const before = new Map(chunk.items.map((it) => [it, chunk.parts.get(it)]))
    const tp = globalThis.performance?.now() ?? 0
    const now = new Map(items.map((it) => [it, partsOf(it, chunk.anchor, chunk.akey)]))
    stats.partsMs += (globalThis.performance?.now() ?? 0) - tp
    const gone = [],
      came = []
    for (const [it, p] of before) if (now.get(it) !== p) gone.push([it, p])
    for (const [it, p] of now) if (before.get(it) !== p) came.push([it, p])
    const touchedSlabs = new Set(),
      touchedInst = new Set()
    for (const [it, p] of gone) {
      for (const k of p.plains.keys()) {
        const s = chunk.slabs.get(k)
        if (s) {
          slabRemove(s, it)
          touchedSlabs.add(k)
        }
      }
      for (const k of p.instanced.keys()) touchedInst.add(k)
      for (const m of chunk.alone.get(it) ?? []) freeMesh(m)
      chunk.alone.delete(it)
    }
    for (const [it, p] of came) {
      for (const [k, list] of p.plains) {
        let s = chunk.slabs.get(k)
        if (!s) {
          const names = new Set(['position', 'normal'])
          for (const { g } of list) for (const a of MERGED) if (g.attributes[a]) names.add(a)
          s = createSlab(names, list[0].from.material, list[0].from, chunk.anchor, name)
          chunk.slabs.set(k, s)
          root.add(s.mesh)
        }
        slabAdd(s, it, list)
        touchedSlabs.add(k)
      }
      for (const k of p.instanced.keys()) touchedInst.add(k)
      if (p.alone.length) {
        const copies = p.alone.map(({ from, matrix }) => {
          const copy = from.clone()
          copy.geometry = from.geometry.clone()
          copy.material = Array.isArray(from.material) ? from.material.map((m) => m.clone()) : from.material.clone()
          matrix.decompose(copy.position, copy.quaternion, copy.scale)
          copy.applyMatrix4(new Matrix4().makeTranslation(chunk.anchor.x, chunk.anchor.y, chunk.anchor.z))
          copy.updateMatrix()
          copy.matrixAutoUpdate = false
          root.add(copy)
          stats.standalone++
          return copy
        })
        chunk.alone.set(it, copies)
      }
    }
    for (const k of touchedSlabs) {
      const s = chunk.slabs.get(k)
      if (!s.entries.size) {
        freeMesh(s.mesh)
        chunk.slabs.delete(k)
        continue
      }
      slabFinish(s)
      stats.written += s.written
      s.written = 0
    }
    for (const k of touchedInst) {
      let inst = chunk.instanced.get(k)
      for (const [it] of gone) if (inst) instRemove(inst, it)
      for (const [it, p] of came) {
        const list = p.instanced.get(k)
        if (!list) continue
        if (!inst) {
          inst = createInst(list[0].from, chunk.anchor)
          chunk.instanced.set(k, inst)
          root.add(inst.mesh)
        }
        instAdd(inst, it, list)
      }
      if (!inst) continue
      if (!inst.entries.size) {
        freeMesh(inst.mesh)
        chunk.instanced.delete(k)
        continue
      }
      instFinish(inst)
      stats.written += inst.written
      inst.written = 0
    }
    chunk.items = items
    chunk.parts = now
    chunk.frame = frameNo
    chunk.vertices = 0
    chunk.bytes = 0
    for (const s of chunk.slabs.values()) {
      chunk.vertices += s.live
      chunk.bytes += bytesOf(s.geometry)
    }
    for (const { mesh, live } of chunk.instanced.values()) {
      chunk.vertices += live
      chunk.bytes += bytesOf(mesh.geometry) + mesh.instanceMatrix.array.byteLength + (mesh.instanceColor?.array.byteLength ?? 0)
    }
    for (const list of chunk.alone.values()) for (const m of list) chunk.bytes += bytesOf(m.geometry)
  }

  /**
   * The chunks a change of the coarse chunk must take along (the coarse chunk
   * itself included): true for every changed chunk, or a Set. An item of the
   * coarse chunk may name the chunks under it, userData.batchCovers(key) ->
   * true when that chunk can hold its descendants; then only the changed
   * chunks under the coarse items added or removed go with it.
   */
  function barrierSet(coarse, dirty) {
    const before = new Set(coarse.chunk.items),
      after = new Set(coarse.items)
    const changed = [...coarse.chunk.items.filter((it) => !after.has(it)), ...coarse.items.filter((it) => !before.has(it))]
    // A coarse item whose geometry changed (same item, new revision) changes nothing below it.
    if (changed.some((it) => typeof it.userData?.batchCovers !== 'function')) return true
    const set = new Set([coarse.chunk])
    for (const d of dirty) if (d !== coarse && changed.some((it) => it.userData.batchCovers(d.chunk.key))) set.add(d.chunk)
    return set
  }

  const stampOf = (items) => items.map((it) => ids.get(it) + '/' + info(it).rev).join(';')

  function update() {
    const t0 = globalThis.performance?.now() ?? 0
    frameNo++
    source.visible = false
    const target = new Map()
    for (const item of source.children) {
      if (!item.visible) continue
      const i = info(item)
      if (!i.leaves.length) continue
      const k = chunkKey(item, i)
      if (!target.has(k)) target.set(k, [])
      target.get(k).push(item)
    }
    // Changed chunks, oldest change first.
    const dirty = []
    for (const k of new Set([...chunks.keys(), ...target.keys()])) {
      const items = target.get(k) ?? []
      const stamp = stampOf(items)
      let chunk = chunks.get(k)
      if (!chunk) {
        if (!items.length) continue
        chunks.set(k, (chunk = { key: k, stamp: '', items: [], parts: new Map(), slabs: new Map(), instanced: new Map(), alone: new Map(), since: frameNo, vertices: 0, bytes: 0 }))
      }
      if (chunk.stamp === stamp) {
        chunk.since = null
        continue
      }
      chunk.since ??= frameNo
      dirty.push({ chunk, items, stamp })
    }
    dirty.sort((a, b) => a.chunk.since - b.chunk.since)
    // A change of the coarse chunk updates now, with it, every changed chunk
    // under a coarse item it adds or removes (see above): all changed chunks,
    // unless each such item names what it covers (userData.batchCovers).
    const coarse = dirty.find((d) => d.chunk.key === '*')
    const forced = coarse ? barrierSet(coarse, dirty) : null
    let rebuilt = 0
    stats.written = 0
    stats.partsMs = 0
    for (const d of dirty) {
      const must = forced && (forced === true || forced.has(d.chunk))
      if (!must && rebuilt && (globalThis.performance?.now() ?? 0) - t0 >= budgetMs) {
        if (!forced) break
        continue
      }
      if (forced && must) stats.forced++
      if (d.items.length) updateChunk(d.chunk, d.items)
      else {
        freeChunk(d.chunk)
        chunks.delete(d.chunk.key)
      }
      d.chunk.stamp = d.stamp
      d.chunk.since = null
      rebuilt++
    }
    if (coarse) {
      stats.barriers++
      stats.lastBarrierMs = (globalThis.performance?.now() ?? 0) - t0
      stats.maxBarrierMs = Math.max(stats.maxBarrierMs, stats.lastBarrierMs)
    }
    stats.pending = dirty.length - rebuilt
    stats.chunks = chunks.size
    let items = 0,
      meshes = 0,
      vertices = 0,
      bytes = 0
    for (const c of chunks.values()) {
      items += c.items.length
      meshes += c.slabs.size + c.instanced.size + [...c.alone.values()].reduce((t, l) => t + l.length, 0)
      vertices += c.vertices
      // The merged meshes and the cached parts of the drawn items (CPU copies).
      bytes += c.bytes
      for (const it of c.items) bytes += c.parts.get(it)?.bytes ?? 0
    }
    stats.items = items
    stats.meshes = meshes
    stats.vertices = vertices
    stats.bytes = bytes
    stats.rebuilt = rebuilt
    stats.writtenTotal += stats.written
    if (rebuilt) {
      stats.buildMs = (globalThis.performance?.now() ?? 0) - t0
      stats.maxBuildMs = Math.max(stats.maxBuildMs, stats.buildMs)
      stats.rebuilds += rebuilt
      onBytes?.(stats.bytes, 0)
    }
    return rebuilt > 0
  }

  /** The items the batch draws now (for tests and checks). */
  const members = () => [...chunks.values()].flatMap((c) => c.items)

  function dispose() {
    for (const c of chunks.values()) freeChunk(c)
    chunks.clear()
    root.removeFromParent()
    source.visible = true
    onBytes?.(0, 0)
  }

  return { root, update, stats, chunks, members, dispose }
}
