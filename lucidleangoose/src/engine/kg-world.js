// The knowledge graph (knowledge-graph.js) joined to what a world draws, for the
// world tools (webmcp-world.js): which building is at a point, which named
// things are in view and not hidden, and the occlusion grid (kg-occlusion.js).
// Drawn geometry it reads, through two small hooks:
//   world.londonMap = { data, context }  (worlds/london.js: map.json and
//     context.json, the footprints of the London world, decimetres; drawn from
//     QUAY 3.8 m to 3.8 m + height); in #moglob also world.londonMap.gap
//     (worlds/moglob.js: the gap.json rows drawn, each with its ground)
//   holder.userData.cell = <cell key>    (worlds/moglob-cells.js: each loaded
//     tile; level-13 tiles carry _FEATURE_ID_0 = the row of the cell's features.json)
// All positions here are scene-frame metres (x east, y above ODN, z south).
// Design and limits: docs/knowledge-graph-20261214.md
import { Matrix4, Raycaster, Vector3 } from 'three'
import { KG_FILES, createGraphIndex, inRing, loadGraphs } from './knowledge-graph.js'
import { heightGrid } from './kg-occlusion.js'

export const QUAY = 3.8
const SCALE = 0.1

/** Footprints of the London world with a 100 m bucket grid; key london-map:<i> or london-context:<i>. */
function londonFootprints(londonMap) {
  if (!londonMap) return null
  const list = []
  const add = (key, h, floor, raw, ground = QUAY) => {
    const ring = raw.map((v) => v / 10)
    let x0 = Infinity,
      x1 = -Infinity,
      z0 = Infinity,
      z1 = -Infinity
    for (let k = 0; k < ring.length; k += 2) {
      x0 = Math.min(x0, ring[k])
      x1 = Math.max(x1, ring[k])
      z0 = Math.min(z0, ring[k + 1])
      z1 = Math.max(z1, ring[k + 1])
    }
    list.push({ key, ring, top: ground + h, bottom: ground + floor, ground, bb: [x0, z0, x1, z1] })
  }
  londonMap.data?.buildings?.forEach((b, i) => add('london-map:' + i, b[0], b[1], b[4]))
  londonMap.context?.buildings?.forEach((b, i) => add('london-context:' + i, b[0], b[1], b[2]))
  londonMap.gap?.forEach((g) => add(g.key, g.h, g.floor, g.ring, g.ground))
  const grid = new Map()
  list.forEach((f, i) => {
    for (let gx = Math.floor(f.bb[0] / 100); gx <= Math.floor(f.bb[2] / 100); gx++)
      for (let gz = Math.floor(f.bb[1] / 100); gz <= Math.floor(f.bb[3] / 100); gz++) {
        const k = gx + ',' + gz
        if (!grid.has(k)) grid.set(k, [])
        grid.get(k).push(i)
      }
  })
  const rings = (polys) => (polys ?? []).map((p) => p.map((r) => r.map((v) => v / 10)))
  return {
    list,
    /** The tallest footprint that holds x, z. */
    at(x, z) {
      let best = null
      for (const i of grid.get(Math.floor(x / 100) + ',' + Math.floor(z / 100)) ?? []) {
        const f = list[i]
        if (x < f.bb[0] || x > f.bb[2] || z < f.bb[1] || z > f.bb[3] || !inRing(f.ring, x, z)) continue
        if (!best || f.top > best.top) best = f
      }
      return best
    },
    land: rings(londonMap.data?.land),
    parks: rings(londonMap.data?.parks),
  }
}
const inPolys = (polys, x, z) =>
  polys.some(([outer, ...holes]) => inRing(outer, x, z) && !holes.some((h) => inRing(h, x, z)))

/**
 * The graph of one open world. options: { worldId, toLocal(lon, lat) -> [x, y, z], base, page, fetchJSON, files }.
 * Returns { ready(): Promise<index|null>, ... } built lazily.
 */
export function worldGraph(world, { worldId, toLocal, base = '/', page, fetchJSON, files } = {}) {
  let loading = null
  let index = null
  let errors = []
  let foot = null
  let gridCache = null

  function ready() {
    if (index) return Promise.resolve(index)
    if (!loading)
      loading = loadGraphs(files ?? KG_FILES[worldId] ?? [], { base, page, fetchJSON }).then(
        ({ graphs, errors: e }) => {
          errors = e
          if (!graphs.length) return null
          index = createGraphIndex(graphs, toLocal)
          return index
        },
      )
    return loading
  }
  // Rebuilt once when #moglob's gap footprints arrive (after the first call).
  const footprints = () => {
    if (!foot || foot.gap !== world.londonMap?.gap) {
      foot = londonFootprints(world.londonMap)
      if (foot) foot.gap = world.londonMap.gap
    }
    return foot
  }
  // Ground under a scene-frame point, metres above ODN.
  const groundAt = (x, z) => (world.groundAt ? world.groundAt(x * SCALE, z * SCALE) / SCALE : QUAY)

  // ---------- Moglob cell tiles that are drawn now, as [holder, cell key]
  function cellHolders() {
    const root = world.moglob?.streamer?.root
    if (!root) return []
    return root.children.filter((h) => h.visible && h.userData?.cell)
  }
  const toFrame = new Matrix4()
  // The matrix from a cell mesh to scene-frame metres (the streamer root sits in a 0.1 group).
  function frameMatrix(mesh) {
    const root = world.moglob.streamer.root
    root.updateWorldMatrix(true, false)
    mesh.updateWorldMatrix(true, false)
    return toFrame.copy(root.matrixWorld).invert().multiply(mesh.matrixWorld)
  }

  /**
   * The occlusion grid round the eye, cached while the eye stays within 250 m
   * and the drawn cell tiles do not change.
   */
  function grid(eye, half) {
    const holders = cellHolders()
    const sig =
      holders.length +
      ':' +
      (world.moglob?.streamer?.stats?.loaded ?? 0) +
      ':' +
      (footprints()?.list.length ?? 0)
    if (
      gridCache &&
      gridCache.sig === sig &&
      gridCache.half >= half &&
      Math.hypot(eye[0] - gridCache.eye[0], eye[2] - gridCache.eye[2]) < 250
    )
      return gridCache.grid
    const t0 = globalThis.performance?.now?.() ?? Date.now()
    const cell = Math.max(4, Math.round(half / 750))
    const G = heightGrid({ cx: eye[0], cz: eye[2], half, cell, groundAt })
    for (const f of footprints()?.list ?? []) G.addPolygon(f.ring, f.top)
    // Moglob cell tiles: roofs of meshes, boxes of the compact blocks
    const a = new Vector3(),
      b = new Vector3(),
      c = new Vector3(),
      n = new Vector3(),
      e1 = new Vector3(),
      e2 = new Vector3(),
      im = new Matrix4(),
      wm = new Matrix4()
    const box = [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0.5, 0.5],
      [-0.5, 0.5],
    ]
    for (const holder of holders) {
      holder.traverse((o) => {
        if (!o.isMesh || !o.geometry?.attributes?.position) return
        const M = frameMatrix(o)
        if (o.isInstancedMesh) {
          for (let i = 0; i < o.count; i++) {
            o.getMatrixAt(i, im)
            wm.multiplyMatrices(M, im)
            const ring = []
            for (const [u, v] of box) {
              a.set(u, 0, v).applyMatrix4(wm)
              ring.push(a.x, a.z)
            }
            const top = b.set(0, 1, 0).applyMatrix4(wm).y
            if (!G.inside(ring[0], ring[1])) continue
            G.stats.boxes++
            G.addPolygon(ring, top)
          }
          return
        }
        const pos = o.geometry.attributes.position
        const idx = o.geometry.index
        const count = idx ? idx.count : pos.count
        for (let t = 0; t + 2 < count; t += 3) {
          const ia = idx ? idx.getX(t) : t,
            ib = idx ? idx.getX(t + 1) : t + 1,
            ic = idx ? idx.getX(t + 2) : t + 2
          a.fromBufferAttribute(pos, ia).applyMatrix4(M)
          if (!G.inside(a.x, a.z)) continue
          b.fromBufferAttribute(pos, ib).applyMatrix4(M)
          c.fromBufferAttribute(pos, ic).applyMatrix4(M)
          n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a))
          const L = n.length()
          if (!L || Math.abs(n.y / L) < 0.6) continue
          G.addTriangle(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
        }
      })
    }
    G.seal()
    G.stats.build_ms = Math.round((globalThis.performance?.now?.() ?? Date.now()) - t0)
    G.stats.cell_tiles = holders.length
    gridCache = { sig, eye: eye.slice(), half, grid: G }
    return G
  }

  /** The drawn building at x, z: a London world footprint, or a Moglob cell tile (ray down). */
  function drawnAt(x, z) {
    const f = footprints()?.at(x, z)
    if (f) return { key: f.key, top_m: f.top, ground_m: f.ground, source: 'london' }
    const holders = cellHolders()
    if (!holders.length) return null
    const ray = new Raycaster(new Vector3(x * SCALE, 2000, z * SCALE), new Vector3(0, -1, 0), 0, 5000)
    let best = null
    for (const h of holders) {
      for (const hit of ray.intersectObject(h, true)) {
        if (!best || hit.distance < best.hit.distance) best = { hit, holder: h }
        break
      }
    }
    if (!best) return null
    const { hit, holder } = best
    const top = hit.point.y / SCALE
    const feat = hit.object.geometry?.attributes?._feature_id_0
    if (feat && hit.face) {
      const row = Math.round(feat.getX(hit.face.a))
      return { key: 'cell:' + holder.userData.cell + '#' + row, top_m: top, source: 'cell' }
    }
    return {
      key: null,
      top_m: top,
      source: 'cell',
      unnamed:
        hit.instanceId != null
          ? 'a compact block box (unnamed building)'
          : 'a building outline (unnamed)',
      cell: holder.userData.cell,
    }
  }

  /** Water, park or land at x, z where the London world has its extract. */
  function surfaceAt(x, z) {
    const F = footprints()
    if (!F || !F.land.length) return null
    if (!F.extract) {
      // the box the land polygons cover (the London world's extract)
      const e = (F.extract = [Infinity, Infinity, -Infinity, -Infinity])
      for (const [outer] of F.land)
        for (let k = 0; k < outer.length; k += 2) {
          e[0] = Math.min(e[0], outer[k])
          e[1] = Math.min(e[1], outer[k + 1])
          e[2] = Math.max(e[2], outer[k])
          e[3] = Math.max(e[3], outer[k + 1])
        }
    }
    const [ex0, ez0, ex1, ez1] = F.extract
    if (x < ex0 || x > ex1 || z < ez0 || z > ez1) return null
    if (!inPolys(F.land, x, z)) return { water: true }
    if (inPolys(F.parks, x, z)) return { park: true }
    return { land: true }
  }

  return {
    ready,
    get index() {
      return index
    },
    get errors() {
      return errors
    },
    grid,
    drawnAt,
    surfaceAt,
    groundAt,
    footprints,
    cellHolders,
  }
}
