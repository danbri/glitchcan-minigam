// Draw-call batching for streamed layers (Moglob cells, terrain patches).
// The source layer keeps choosing what is drawn by setting `visible` on the
// direct children of its root (one child = one item: a cell tile holder, a
// terrain patch). The batcher hides the source root from the renderer and
// draws the visible items merged: per spatial group, one mesh per material and
// one InstancedMesh per instanced geometry and material. A group is rebuilt in
// the same update in which its visible members change, so the merged meshes
// hold exactly the visible items: the layer's replacement rule (a parent and
// its children never drawn together, no holes) is kept as the layer decides
// it. Why and measurements: docs/draw-calls-20261214.md.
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
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i)
      const k = 3 * (base + i)
      arrays.position[k] = e[0] * x + e[4] * y + e[8] * z + e[12]
      arrays.position[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]
      arrays.position[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]
    }
    const nrm = g.attributes.normal
    if (nrm) {
      normalMatrix.copy(matrix).invert().transpose()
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
    if (g.index) for (let i = 0; i < g.index.count; i++) index[at++] = g.index.getX(i) + base
    else for (let i = 0; i < n; i++) index[at++] = base + i
    base += n
  }
  const geometry = new BufferGeometry()
  for (const a of has) geometry.setAttribute(a, new BufferAttribute(arrays[a], SIZE[a]))
  geometry.setIndex(new BufferAttribute(index, 1))
  geometry.computeBoundingSphere()
  return geometry
}

/** Merge instanced meshes of one template geometry into one InstancedMesh's data. */
export function mergeInstances(parts) {
  const count = parts.reduce((t, { mesh }) => t + mesh.count, 0)
  const matrices = new Float32Array(count * 16)
  const colours = parts.some(({ mesh }) => mesh.instanceColor) ? new Float32Array(count * 3).fill(1) : null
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
        colours[3 * k] = mesh.instanceColor.getX(i)
        colours[3 * k + 1] = mesh.instanceColor.getY(i)
        colours[3 * k + 2] = mesh.instanceColor.getZ(i)
      }
    }
  }
  return { count, matrices, colours }
}

/**
 * options:
 *   source    the layer's root (an Object3D whose direct children are the items)
 *   name      for the batch root and its meshes
 *   grid      metres: items with factor x radius under grid share a grid cell of this size (power of
 *             two); Infinity (the default): one group for the whole layer
 *   factor    a larger item groups with others in cells of factor x its radius (power-of-two sizes)
 *   onBytes   optional (bytes, vertices) -> void: the merged copies, for a memory pool
 * Returns { root, update() -> true when a group was rebuilt, stats, groups, dispose }.
 * Call update() after the layer's own update, in the same frame.
 */
export function createMeshBatcher({ source, name = 'Batch', grid = Infinity, factor = 2, onBytes = null } = {}) {
  const root = new Group()
  root.name = name + ' (batched)'
  root.matrixAutoUpdate = false
  const groups = new Map()
  const itemInfo = new WeakMap()
  const stats = { groups: 0, meshes: 0, items: 0, rebuilt: 0, rebuilds: 0, vertices: 0, bytes: 0, standalone: 0, buildMs: 0, maxBuildMs: 0 }
  const rel = new Matrix4()

  // Matrix of o in the source root's space (its parents' local matrices, in doubles).
  function toSource(o, out) {
    out.identity()
    for (let p = o; p && p !== source; p = p.parent) {
      if (p.matrixAutoUpdate) p.updateMatrix()
      out.premultiply(p.matrix)
    }
    return out
  }

  // An item's leaf meshes and its bounding sphere (cached per item and geometry set).
  function info(item) {
    const leaves = []
    item.traverse((o) => {
      if ((o.isMesh || o.isInstancedMesh) && o.geometry?.attributes?.position?.count) leaves.push(o)
    })
    const stamp = leaves.map((o) => o.geometry.uuid + ':' + (o.isInstancedMesh ? o.count + ':' + o.instanceMatrix.version : '')).join(',')
    let i = itemInfo.get(item)
    if (i && i.stamp === stamp) return i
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
    i = { stamp, leaves, centre: c, radius: r }
    itemInfo.set(item, i)
    return i
  }

  function groupKey(i) {
    if (!Number.isFinite(grid)) return 'all'
    const b = Math.max(Math.ceil(Math.log2(grid)), Math.ceil(Math.log2(Math.max(1, i.radius * factor))))
    const size = 2 ** b
    // Half a cell off the frame origin, so the busy centre is not on a cell corner.
    return b + ':' + Math.floor(i.centre.x / size + 0.5) + ':' + Math.floor(i.centre.z / size + 0.5)
  }

  function free(group) {
    for (const o of group.meshes) {
      o.removeFromParent()
      o.geometry.dispose()
      if (o.isInstancedMesh) o.dispose()
      o.material.dispose?.()
    }
    group.meshes = []
    group.bytes = group.vertices = 0
  }

  const bytesOf = (g) =>
    Object.values(g.attributes).reduce((t, a) => t + a.array.byteLength, 0) + (g.index?.array.byteLength ?? 0)

  // One item's parts in a group's space (relative to the group's anchor),
  // cached per item, its geometry set and the anchor: a rebuild only copies.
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
        const k = geometrySignature(o.geometry) + '#' + materialKey(o.material)
        const { count, matrices, colours } = mergeInstances([{ mesh: o, matrix }])
        const list = c.instanced.get(k) ?? []
        list.push({ from: o, count, matrices, colours, sphere: instanceSphere(o.geometry, matrices, count) })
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

  function concat(geoms) {
    const names = new Set()
    let vertices = 0,
      indices = 0
    for (const g of geoms) {
      for (const a of Object.keys(g.attributes)) names.add(a)
      vertices += g.attributes.position.count
      indices += g.index.count
    }
    const out = new BufferGeometry()
    for (const a of names) {
      const array = new Float32Array(vertices * SIZE[a]).fill(DEFAULT[a])
      let at = 0
      for (const g of geoms) {
        if (g.attributes[a]) array.set(g.attributes[a].array, at)
        at += g.attributes.position.count * SIZE[a]
      }
      out.setAttribute(a, new BufferAttribute(array, SIZE[a]))
    }
    const index = new Uint32Array(indices)
    let at = 0,
      base = 0
    for (const g of geoms) {
      const src = g.index.array
      if (base === 0) index.set(src, at)
      else for (let i = 0; i < src.length; i++) index[at + i] = src[i] + base
      at += src.length
      base += g.attributes.position.count
    }
    out.setIndex(new BufferAttribute(index, 1))
    out.boundingSphere = unionOf(geoms.map((g) => g.boundingSphere))
    return out
  }

  function build(group, items) {
    free(group)
    if (!group.anchor) {
      // Fixed for the group's life, so cached parts stay valid; 4 km steps.
      const c = info(items[0]).centre
      group.anchor = new Vector3(Math.round(c.x / 4096) * 4096, Math.round(c.y / 4096) * 4096, Math.round(c.z / 4096) * 4096)
      group.akey = group.anchor.toArray().join(',')
    }
    const centre = group.anchor
    const plains = new Map(),
      instanced = new Map(),
      alone = []
    for (const it of items) {
      const c = partsOf(it, centre, group.akey)
      for (const [k, list] of c.plains) plains.set(k, (plains.get(k) ?? []).concat(list))
      for (const [k, list] of c.instanced) instanced.set(k, (instanced.get(k) ?? []).concat(list))
      alone.push(...c.alone)
    }
    const add = (mesh, from) => {
      mesh.name = name + ' · ' + (from.material.name || from.name || 'merged')
      mesh.renderOrder = from.renderOrder
      mesh.castShadow = from.castShadow
      mesh.receiveShadow = from.receiveShadow
      mesh.position.copy(centre)
      mesh.updateMatrix()
      mesh.matrixAutoUpdate = false
      root.add(mesh)
      group.meshes.push(mesh)
      group.bytes += bytesOf(mesh.geometry) + (mesh.isInstancedMesh ? mesh.instanceMatrix.array.byteLength : 0)
    }
    for (const list of plains.values()) {
      const geometry = concat(list.map((p) => p.g))
      group.vertices += geometry.attributes.position.count
      add(new Mesh(geometry, list[0].from.material.clone()), list[0].from)
    }
    for (const list of instanced.values()) {
      const count = list.reduce((t, p) => t + p.count, 0)
      const matrices = new Float32Array(count * 16)
      const colours = list.some((p) => p.colours) ? new Float32Array(count * 3).fill(1) : null
      let at = 0
      for (const p of list) {
        matrices.set(p.matrices, at * 16)
        if (colours && p.colours) colours.set(p.colours, at * 3)
        at += p.count
      }
      const from = list[0].from
      // Made empty, then given the merged matrices (the constructor would fill count identities).
      const mesh = new InstancedMesh(from.geometry.clone(), from.material.clone(), 0)
      mesh.instanceMatrix = new InstancedBufferAttribute(matrices, 16)
      mesh.count = count
      if (colours) mesh.instanceColor = new InstancedBufferAttribute(colours, 3)
      mesh.frustumCulled = from.frustumCulled
      // The merged instances span the whole group: the renderer culls them one by one.
      mesh.userData.cullInstances = true
      mesh.boundingSphere = unionOf(list.map((p) => p.sphere))
      group.vertices += count
      add(mesh, from)
    }
    // Anything else (skinned, multi-material, drawn extra attributes): a copy of its own.
    for (const { from, matrix } of alone) {
      const copy = from.clone()
      copy.geometry = from.geometry.clone()
      copy.material = Array.isArray(from.material) ? from.material.map((m) => m.clone()) : from.material.clone()
      matrix.decompose(copy.position, copy.quaternion, copy.scale)
      copy.applyMatrix4(new Matrix4().makeTranslation(centre.x, centre.y, centre.z))
      copy.updateMatrix()
      copy.matrixAutoUpdate = false
      root.add(copy)
      group.meshes.push(copy)
      group.bytes += bytesOf(copy.geometry)
      stats.standalone++
    }
  }

  function update() {
    const t0 = globalThis.performance?.now() ?? 0
    source.visible = false
    const shown = new Map()
    for (const item of source.children) {
      if (!item.visible) continue
      const i = info(item)
      if (!i.leaves.length) continue
      const k = groupKey(i)
      if (!shown.has(k)) shown.set(k, [])
      shown.get(k).push(item)
    }
    let rebuilt = 0
    for (const [k, group] of groups)
      if (!shown.has(k)) {
        free(group)
        groups.delete(k)
        rebuilt++
      }
    for (const [k, items] of shown) {
      const stamp = items.map((it) => it.uuid + '/' + info(it).stamp).join(';')
      let group = groups.get(k)
      if (group && group.stamp === stamp) continue
      if (!group) groups.set(k, (group = { meshes: [], bytes: 0, vertices: 0 }))
      build(group, items)
      group.stamp = stamp
      group.items = items
      rebuilt++
    }
    stats.groups = groups.size
    stats.items = [...shown.values()].reduce((t, l) => t + l.length, 0)
    stats.meshes = [...groups.values()].reduce((t, g) => t + g.meshes.length, 0)
    stats.vertices = [...groups.values()].reduce((t, g) => t + g.vertices, 0)
    // The merged meshes and the cached parts of the shown items (CPU copies).
    stats.bytes = [...groups.values()].reduce((t, g) => t + g.bytes, 0)
    for (const g of groups.values()) for (const it of g.items ?? []) stats.bytes += parts.get(it)?.bytes ?? 0
    stats.rebuilt = rebuilt
    if (rebuilt) {
      stats.buildMs = (globalThis.performance?.now() ?? 0) - t0
      stats.maxBuildMs = Math.max(stats.maxBuildMs, stats.buildMs)
    }
    stats.rebuilds += rebuilt
    if (rebuilt) onBytes?.(stats.bytes, 0)
    return rebuilt > 0
  }

  /** The items each group draws now (for tests and checks). */
  const members = () => [...groups.values()].flatMap((g) => g.items ?? [])

  function dispose() {
    for (const g of groups.values()) free(g)
    groups.clear()
    root.removeFromParent()
    source.visible = true
    onBytes?.(0, 0)
  }

  return { root, update, stats, groups, members, dispose }
}
