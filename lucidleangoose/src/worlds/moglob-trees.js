// The evocative tree layer of #moglob: illustrative SDF tree forms
// (nature-forms.js, baked to meshes at three levels and a far proxy) placed in
// OpenStreetMap parks, woods and scrub (moglob-greens.js), standing on the
// terrain (groundAt). Draws: one instanced mesh per form and level, at most
// FORMS x LEVELS (28). Each update picks the trees to draw nearest first,
// gives each the level its distance asks for, and demotes or drops trees so
// the drawn vertices stay inside the layer's cap: a share of the shared
// vertex budget (vertex-budget.js, pool "trees"), half of it reserved and
// half used only while the other pools leave room. Docs and measurements: docs/sdf-nature-20261214.md
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Uint32BufferAttribute,
  Vector3,
} from 'three'
import { FORMS, LEVELS, bakeForm, formGeometry } from './nature-forms.js'
import { mergeMeshes } from '../engine/mesh-batch.js'

/**
 * Styles: lod (default: three baked levels as instances, and past 600 m the
 * far proxies merged into one mesh per 200 m chunk); instanced (the same
 * levels, the far proxies as instances); blob (the far proxy only, as
 * instances: the fewest vertices); fine (the nearest level only: a ceiling).
 */
export const TREE_STYLES = ['lod', 'instanced', 'blob', 'fine']

/**
 * ?trees=0|1 (default 1), ?treeshare=<0..1> (share of the vertex budget),
 * ?treefar=<m> (farthest tree drawn); all three for measurement. style: one of
 * TREE_STYLES, for measurement in Node (scripts/trees-dawn.mjs), not a URL key:
 * the app draws 'lod' (?treestyle was removed on 2026-12-15: no look flags).
 */
export function treeOptions(hash = globalThis.location?.hash ?? '', lite = false, { style: asked } = {}) {
  const q = new URLSearchParams(hash.split('?')[1] ?? '')
  const style = TREE_STYLES.includes(asked) ? asked : 'lod'
  return {
    on: q.get('trees') !== '0' && q.get('trees') !== 'off',
    style,
    share: Math.min(1, Math.max(0, Number(q.get('treeshare')) || (lite ? 0.08 : 0.12))),
    far: Number(q.get('treefar')) || (lite ? 1000 : 1800),
    maxInstances: lite ? 6000 : 24000,
    lite,
  }
}

/**
 * Far thinning: past THIN_FROM metres a tree drawn as the far proxy is kept
 * when its hash is under FAR_KEEP, and the kept ones are drawn wider by
 * 1 / sqrt(FAR_KEEP), so the canopy covers about the same ground with 40 %
 * of the far trees (the far proxies were most of the cost: docs/sdf-nature-20261214.md).
 */
export const THIN_FROM = 600,
  FAR_KEEP = 0.4
export const FAR_WIDEN = 1 / Math.sqrt(FAR_KEEP)
export const thinHash = (i) => (Math.imul(i + 1, 2654435761) >>> 0) / 4294967296

/**
 * Tint of one tree from its tone (0..1): small shifts of lightness and
 * warmth, and one tree in ten golden (early autumn), one in twenty a cool
 * dark green. Multiplies the bake's vertex colours.
 */
export function toneTint(t) {
  if (t > 0.9) return [1.32, 1.08, 0.55]
  if (t < 0.05) return [0.78, 0.92, 0.95]
  return [0.86 + 0.24 * t, 0.9 + 0.16 * t, 0.84 + 0.1 * (1 - t)]
}

/** Level distances (metres) for a style; past the last, no tree. */
export function levelRanges(style, far) {
  if (style === 'blob') return [0, 0, 0, far]
  if (style === 'fine') return [far, far, far, far]
  return [Math.min(far, 40), Math.min(far, 140), Math.min(far, 600), far]
}

/**
 * Pick the trees to draw. Pure: no three.js objects.
 *   trees   placeTrees output; verts[form][level] vertex counts
 *   eye     [x, y, z] metres; ranges from levelRanges
 *   cap     largest drawn vertex total; maxInstances largest tree count
 *   visible optional (x, z, radius) -> bool (frustum test)
 *   chunks  optional chunkTrees(trees) result, to skip far chunks fast
 *   thin    far thinning (THIN_FROM, FAR_KEEP) for trees at the last level
 * Returns { lists: [form][level] -> index array, vertices, instances, dropped, demoted }.
 */
export function selectTrees(trees, verts, eye, { ranges, cap, maxInstances = Infinity, visible = null, chunks = null, thin = false }) {
  const far = ranges[ranges.length - 1]
  const far2 = far * far
  const lists = verts.map((row) => row.map(() => []))
  let candidates = []
  const consider = (i) => {
    const dx = trees.x[i] - eye[0],
      dz = trees.z[i] - eye[2]
    const d2 = dx * dx + dz * dz
    if (d2 > far2) return
    // Near trees always count; the frustum test only thins farther ones.
    if (visible && d2 > 900 && !visible(trees.x[i], trees.z[i], trees.height[i])) return
    candidates.push(Math.floor(Math.sqrt(d2)) * 2 ** 20 + i)
  }
  if (chunks) {
    for (const c of chunks.list) {
      const dx = Math.max(0, Math.abs(c.cx - eye[0]) - c.half),
        dz = Math.max(0, Math.abs(c.cz - eye[2]) - c.half)
      if (dx * dx + dz * dz > far2) continue
      if (visible && dx * dx + dz * dz > 900 && !visible(c.cx, c.cz, c.half * 1.5 + 25)) continue
      for (const i of c.items) consider(i)
    }
  } else for (let i = 0; i < trees.count; i++) consider(i)
  candidates = Float64Array.from(candidates).sort()
  const eyeH = eye[1]
  let vertices = 0,
    instances = 0,
    dropped = 0,
    demoted = 0
  for (const key of candidates) {
    const i = key % 2 ** 20
    const d = Math.hypot(Math.floor(key / 2 ** 20), eyeH)
    if (instances >= maxInstances) {
      dropped++
      continue
    }
    let want = ranges.findIndex((r) => d <= r)
    if (want < 0) continue
    if (thin && d > THIN_FROM && want === ranges.length - 1 && thinHash(i) >= FAR_KEEP) continue
    const f = trees.form[i]
    let level = want
    while (level < ranges.length && vertices + verts[f][level] > cap) level++
    if (level >= ranges.length) {
      dropped++
      continue
    }
    if (level !== want) demoted++
    lists[f][level].push(i)
    vertices += verts[f][level]
    instances++
  }
  return { lists, vertices, instances, dropped, demoted }
}

/** Group trees in square chunks (metres) for a fast distance and frustum test. */
export function chunkTrees(trees, size = 200) {
  const map = new Map()
  for (let i = 0; i < trees.count; i++) {
    const ci = Math.floor(trees.x[i] / size),
      cj = Math.floor(trees.z[i] / size)
    const key = ci + ',' + cj
    if (!map.has(key)) map.set(key, { cx: (ci + 0.5) * size, cz: (cj + 0.5) * size, half: size / 2, items: [] })
    map.get(key).items.push(i)
  }
  return { size, list: [...map.values()] }
}

// Side planes of a view-projection matrix (column-major, three.js), valid for
// any depth convention: left, right, bottom, top.
function sidePlanes(m) {
  const e = m.elements
  const row = (r) => [e[r], e[4 + r], e[8 + r], e[12 + r]]
  const r0 = row(0),
    r1 = row(1),
    r3 = row(3)
  return [
    r3.map((v, k) => v + r0[k]),
    r3.map((v, k) => v - r0[k]),
    r3.map((v, k) => v + r1[k]),
    r3.map((v, k) => v - r1[k]),
  ].map(([a, b, c, d]) => {
    const l = Math.hypot(a, b, c) || 1
    return [a / l, b / l, c / l, d / l]
  })
}

/**
 * The layer. trees: placeTrees output; groundAt(x, z) metres; budget: the
 * shared vertex budget (optional); options from treeOptions.
 */
export function createTreeLayer({ trees, groundAt, budget = null, governor = null, options = treeOptions() }) {
  const root = new Group()
  root.name = 'Moglob trees (illustrative SDF forms)'
  // The shared vertex cap: a vertexBudget, or the memory governor (governor.js,
  // pool kind 'geometry'; no idle items, so the governor never frees trees).
  if (!budget && governor) {
    const g = governor.pool('trees', { kind: 'geometry' })
    budget = {
      get max() {
        return governor.budgets.vertices
      },
      total: () => governor.vertices(),
      pool: () => ({ set: (n) => g.report({ vertices: n }), get: () => g.vertices }),
    }
  }
  const pool = budget?.pool('trees')
  const t0 = performance.now()
  const bakes = FORMS.map((form) => LEVELS.map((_, level) => bakeForm(form, level)))
  const bakeMs = performance.now() - t0
  const verts = bakes.map((row) => row.map((b) => b.positions.length / 3))
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 })
  material.name = 'SDF tree bake'
  // Crown shading and wind (gpu-mesh.js kind 28): sway in form metres per metre squared of height.
  material.userData = { foliage: true, sway: 0.0032 }
  // The merged far chunks: the same shading, no wind (their vertices are in layer metres).
  const farMaterial = material.clone()
  farMaterial.userData = { foliage: true, sway: 0 }
  const geometries = bakes.map((row) => row.map(formGeometry))
  const meshes = FORMS.map(() => LEVELS.map(() => null))
  const chunks = chunkTrees(trees)
  const ranges = levelRanges(options.style, options.far)
  const groundY = new Float32Array(trees.count).fill(NaN)
  let groundVersion = 0,
    lastGround = 0
  const lastEye = [Infinity, 0, Infinity]
  const lastDir = new Vector3()
  let forced = true
  const state = { vertices: 0, instances: 0, dropped: 0, demoted: 0, draws: 0, cap: 0, updateMs: 0, updates: 0, merged: 0, mergedTrees: 0 }
  // Far chunks: the proxies of all trees of a chunk in one mesh (one draw, no
  // per-instance work), rebuilt when the ground changed.
  const merge = options.style === 'lod'
  const thin = options.style !== 'fine'
  const PROXY = LEVELS.length - 1
  const chunkMeshes = new Map()
  let farMesh = null,
    lastFarStamp = ''
  const tmpN = new Vector3()

  function capacityMesh(f, l, n) {
    let mesh = meshes[f][l]
    if (mesh && mesh.instanceMatrix.count >= n) return mesh
    const size = Math.max(64, 2 ** Math.ceil(Math.log2(n)))
    if (mesh) {
      root.remove(mesh)
      mesh.dispose()
    }
    mesh = new InstancedMesh(geometries[f][l], material, size)
    mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(size * 3), 3)
    mesh.name = 'Trees · ' + FORMS[f].name + ' · L' + l
    // This layer culls and picks levels itself; three's cached instance
    // bounds would be stale after each update.
    mesh.frustumCulled = false
    mesh.count = 0
    root.add(mesh)
    meshes[f][l] = mesh
    return mesh
  }

  const m = new Matrix4(),
    q = new Quaternion(),
    up = new Vector3(0, 1, 0),
    p = new Vector3(),
    s = new Vector3(),
    tint = new Color()
  // Heights are cached per tree with the terrain version they were read at;
  // after a terrain change they are read again nearest first, a bounded
  // number per update, and older heights stand in until then.
  const groundStamp = new Uint32Array(trees.count)
  function ground(i, allowance) {
    if (groundStamp[i] !== groundVersion + 1 && (allowance > 0 || Number.isNaN(groundY[i]))) {
      groundY[i] = groundAt(trees.x[i], trees.z[i])
      groundStamp[i] = groundVersion + 1
      return [groundY[i], 1]
    }
    return [groundY[i], 0]
  }

  function buildChunk(c, allowance) {
    const items = c.items.filter((i) => !thin || thinHash(i) < FAR_KEEP)
    let n = 0
    for (const i of items) n += verts[trees.form[i]][PROXY]
    const pos = new Float32Array(n * 3),
      nor = new Float32Array(n * 3),
      col = new Float32Array(n * 3)
    const idx = []
    let v = 0,
      reads = 0
    for (const i of items) {
      const f = trees.form[i],
        b = bakes[f][PROXY]
      const [y, read] = ground(i, allowance - reads)
      reads += read
      const h = trees.height[i] / FORMS[f].height,
        wide = h * (0.9 + 0.25 * trees.tone[i]) * (thin ? FAR_WIDEN : 1)
      const cos = Math.cos(trees.yaw[i]),
        sin = Math.sin(trees.yaw[i])
      const [tr, tg, tb] = toneTint(trees.tone[i])
      for (const k of b.indices) idx.push(v + k)
      for (let k = 0; k < b.positions.length; k += 3, v++) {
        // The instance transform (Matrix4.compose of moglob trees): rotate about y, then scale.
        const x = b.positions[k] * wide,
          yy = b.positions[k + 1] * h,
          z = b.positions[k + 2] * wide
        pos[3 * v] = trees.x[i] + cos * x + sin * z
        pos[3 * v + 1] = y - 0.15 + yy
        pos[3 * v + 2] = trees.z[i] - sin * x + cos * z
        tmpN.set(b.normals[k] / wide, b.normals[k + 1] / h, b.normals[k + 2] / wide).normalize()
        nor[3 * v] = cos * tmpN.x + sin * tmpN.z
        nor[3 * v + 1] = tmpN.y
        nor[3 * v + 2] = -sin * tmpN.x + cos * tmpN.z
        col[3 * v] = b.colors[k] * tr
        col[3 * v + 1] = b.colors[k + 1] * tg
        col[3 * v + 2] = b.colors[k + 2] * tb
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(pos, 3))
    g.setAttribute('normal', new Float32BufferAttribute(nor, 3))
    g.setAttribute('color', new Float32BufferAttribute(col, 3))
    g.setIndex(new Uint32BufferAttribute(new Uint32Array(idx), 1))
    g.computeBoundingSphere()
    return { geometry: g, vertices: n, reads, trees: items.length }
  }

  /**
   * eye: [x, y, z] metres in the layer's frame; viewProjection: optional
   * Matrix4 from layer metres to clip space (for the frustum test).
   */
  function update(eye, viewProjection = null, dir = null) {
    if (!options.on) return false
    const moved = Math.hypot(eye[0] - lastEye[0], eye[1] - lastEye[1], eye[2] - lastEye[2])
    const turned = dir ? lastDir.angleTo(dir) : 0
    const others = budget ? budget.total() - (pool?.get() ?? 0) : 0
    // Half the share is reserved (the cell streamer sees it in the total and
    // loads less); the other half only while the other pools leave room.
    const limit = budget
      ? Math.max((options.share / 2) * budget.max, Math.min(options.share * budget.max, budget.max * 0.95 - others))
      : 400_000
    const capChanged = Math.abs(limit - state.cap) > 0.05 * Math.max(limit, 1)
    if (!forced && !capChanged && moved < Math.max(3, 0.02 * Math.abs(eye[1])) && turned < 0.06) return false
    forced = false
    const started = performance.now()
    lastEye.splice(0, 3, ...eye)
    if (dir) lastDir.copy(dir)
    let visible = null
    if (viewProjection) {
      const planes = sidePlanes(viewProjection)
      // Tested at 20 m above the frame's zero with a 30 m margin: trees
      // stand between about 0 and 60 m here, and are at most 25 m tall.
      visible = (x, z, r) => {
        for (const [a, b, c, d] of planes) if (a * x + b * 20 + c * z + d < -r - 30) return false
        return true
      }
    }
    // With merging, chunks wholly past the third range are drawn merged.
    let near = chunks
    const far = []
    if (merge) {
      near = { list: [] }
      for (const c of chunks.list) {
        const d = Math.hypot(Math.max(0, Math.abs(c.cx - eye[0]) - c.half), Math.max(0, Math.abs(c.cz - eye[2]) - c.half))
        if (d > ranges[PROXY - 1]) far.push([d, c])
        else near.list.push(c)
      }
      far.sort((a, b) => a[0] - b[0])
    }
    const pick = selectTrees(trees, verts, eye, { ranges, cap: limit, maxInstances: options.maxInstances, visible, chunks: near, thin })
    // At most 3,000 height reads an update (groundAt walks the terrain pyramid).
    let budgetGround = 3000
    // Far chunks, nearest first, while the cap allows; at most 6 built an update.
    let mergedVerts = 0,
      merged = 0,
      mergedTrees = 0,
      built = 0
    const shown = new Set()
    for (const [d, c] of far) {
      if (d > ranges[PROXY]) break
      if (visible && !visible(c.cx, c.cz, c.half * 1.5 + 25)) continue
      const key = c.cx + ',' + c.cz
      let rec = chunkMeshes.get(key)
      const stale = !rec || rec.version !== groundVersion
      if (stale && (built >= 6 || budgetGround <= 0) && !rec) continue
      const n = rec?.vertices ?? c.items.reduce((t, i) => t + (!thin || thinHash(i) < FAR_KEEP ? verts[trees.form[i]][PROXY] : 0), 0)
      if (pick.vertices + mergedVerts + n > limit) break
      if (stale && built < 6 && budgetGround > 0) {
        const next = buildChunk(c, budgetGround)
        budgetGround -= next.reads
        built++
        if (rec) {
          rec.mesh.geometry.dispose()
          rec.mesh.geometry = next.geometry
        } else {
          // Kept off the scene: the shown chunks are drawn as one merged mesh (farMesh).
          rec = { mesh: new Mesh(next.geometry, material) }
          rec.mesh.name = 'Trees · far chunk ' + key
          chunkMeshes.set(key, rec)
        }
        rec.vertices = next.vertices
        rec.trees = next.trees
        rec.version = groundVersion
      }
      shown.add(key)
      mergedVerts += rec.vertices
      mergedTrees += rec.trees
      merged++
    }
    for (const [key, rec] of chunkMeshes) {
      rec.mesh.visible = shown.has(key)
      // Chunks well past the far range are freed.
      const [cx, cz] = key.split(',').map(Number)
      if (!rec.mesh.visible && Math.hypot(cx - eye[0], cz - eye[2]) > ranges[PROXY] * 1.3 + 300) {
        root.remove(rec.mesh)
        rec.mesh.geometry.dispose()
        chunkMeshes.delete(key)
      }
    }
    // All shown far chunks in one draw, rebuilt when the set or a chunk changes.
    const farStamp = [...shown].sort().map((k) => k + '@' + chunkMeshes.get(k).mesh.geometry.uuid).join(';')
    if (farStamp !== lastFarStamp) {
      lastFarStamp = farStamp
      if (farMesh) {
        root.remove(farMesh)
        farMesh.geometry.dispose()
        farMesh = null
      }
      if (shown.size) {
        const identity = new Matrix4()
        farMesh = new Mesh(mergeMeshes([...shown].map((k) => ({ mesh: chunkMeshes.get(k).mesh, matrix: identity }))), farMaterial)
        farMesh.name = 'Trees · far chunks (merged)'
        root.add(farMesh)
      }
    }
    let draws = 0
    const far2 = (i) => (trees.x[i] - eye[0]) ** 2 + (trees.z[i] - eye[2]) ** 2 + eye[1] ** 2 > THIN_FROM ** 2
    for (let f = 0; f < FORMS.length; f++)
      for (let l = 0; l < LEVELS.length; l++) {
        const list = pick.lists[f][l]
        if (!list.length) {
          if (meshes[f][l]) meshes[f][l].count = 0
          continue
        }
        const mesh = capacityMesh(f, l, list.length)
        const scale = 1 / FORMS[f].height
        for (let k = 0; k < list.length; k++) {
          const i = list[k]
          const [y, read] = ground(i, budgetGround)
          budgetGround -= read
          const h = trees.height[i] * scale
          const wide = (0.9 + 0.25 * trees.tone[i]) * (thin && l === PROXY && far2(i) ? FAR_WIDEN : 1)
          p.set(trees.x[i], y - 0.15, trees.z[i])
          q.setFromAxisAngle(up, trees.yaw[i])
          s.set(h * wide, h, h * wide)
          m.compose(p, q, s)
          mesh.setMatrixAt(k, m)
          // Tone: a little lighter or warmer per tree, never far from the bake.
          tint.setRGB(...toneTint(trees.tone[i]))
          mesh.setColorAt(k, tint)
        }
        mesh.count = list.length
        mesh.instanceMatrix.needsUpdate = true
        mesh.instanceColor.needsUpdate = true
        draws++
      }
    // Heights or chunks left stale: more on the next update.
    if (budgetGround <= 0 || built >= 6) forced = true
    pool?.set(pick.vertices + mergedVerts)
    Object.assign(state, {
      vertices: pick.vertices + mergedVerts,
      instances: pick.instances,
      merged,
      mergedTrees,
      dropped: pick.dropped,
      demoted: pick.demoted,
      draws: draws + (merged ? 1 : 0),
      cap: Math.round(limit),
      updateMs: performance.now() - started,
      updates: state.updates + 1,
    })
    return true
  }

  return {
    root,
    update,
    verts,
    bakeMs,
    ranges,
    /** The terrain changed: heights are read again (nearest first). */
    groundChanged() {
      groundVersion++
      const now = performance.now()
      if (now - lastGround > 500) {
        lastGround = now
        forced = true
      }
    },
    setVisible(v) {
      root.visible = v
      if (!v) pool?.set(0)
      else forced = true
    },
    stats() {
      const levels = LEVELS.map((_, l) => meshes.reduce((t, row) => t + (row[l]?.count ?? 0), 0))
      return {
        style: options.style,
        trees: trees.count,
        ...state,
        levels,
        templateVertices: verts.flat().reduce((a, b) => a + b, 0),
        bakeMs: Math.round(bakeMs),
        groundVersion,
      }
    },
    dispose() {
      for (const rec of chunkMeshes.values()) rec.mesh.geometry.dispose()
      chunkMeshes.clear()
      farMesh?.geometry.dispose()
      for (const row of meshes) for (const mesh of row) mesh?.dispose()
      for (const row of geometries) for (const g of row) g.dispose()
      material.dispose()
      farMaterial.dispose()
      pool?.set(0)
    },
  }
}
