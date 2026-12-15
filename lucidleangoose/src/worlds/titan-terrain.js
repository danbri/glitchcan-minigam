// Titan's landscape around Drift City for the engine: a height pyramid of
// square patches in the city's local frame (metres, x east, z south), with
// heights from Drift's procedural terrainAt (src/engine/titan-gen.js), placed
// on the IAU 2015 sphere of Titan (2,575 km) through the globe frame
// (geo-frame.js: an ENU frame at the city centre, 58 N 42 E): a local point
// (x, z) of Drift's gnomonic map at height h is the frame point onSphere(x, z, h).
// Patches are chosen by screen-space error (a node's sample spacing over its
// distance), have skirts against cracks, report to the governor's terrain pool
// and give groundAt(x, z) from the same samples the patches draw.
// This is a planar quadtree, not the geodetic one of src/engine/terrain.js:
// that pyramid is tied to the WGS 84 constants and to lon/lat height tiles.
// When terrain.js takes a body (docs/globe-frame-20261214.md), the source below
// (terrainAt by lon/lat through the gnomonic frame of Drift) moves into it.
// docs/titan-world-20261214.md, section 3.
import { BufferAttribute, BufferGeometry, Group, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three'
import { BODIES } from '../engine/crs.js'
import { enuFrame, globeFrame } from '../engine/geo-frame.js'

export const TITAN_R = 2_575_000
/** Height drop of the sphere at horizontal distance d from the frame origin (m): the parabola, for estimates. */
export const curvatureDrop = (x, z) => (x * x + z * z) / (2 * TITAN_R)
/** Drift City centre: the origin of Drift's local frame (titan-gen.js GEO), IAU_2015:60600. */
export const CITY_LON = 42,
  CITY_LAT = 58

/**
 * The globe frame of the Titan worlds: an ENU frame (x east, y up, z south)
 * at the city centre on the IAU 2015 sphere (geo-frame.js), and its globe at
 * `scale` world units a metre. Drift's local (x, z) is the gnomonic map of this
 * frame's tangent plane, so the frame and Drift's map agree at the origin and
 * a point of the map is on the ray from the centre through (x, 0, z).
 */
export function titanGlobe(scale = 0.1) {
  return globeFrame(enuFrame(CITY_LON, CITY_LAT, 0, BODIES.titan), { scale })
}

/**
 * Frame metres of Drift's local point (x east, z south of the city centre)
 * at height h above the sphere: the gnomonic map, exact (no parabola).
 */
export function onSphere(x, z, h = 0, out = [0, 0, 0]) {
  const R = TITAN_R
  const k = (R + h) / Math.sqrt(x * x + R * R + z * z)
  out[0] = x * k
  out[1] = R * k - R
  out[2] = z * k
  return out
}
/** Frame point (metres) -> Drift's local [x, z] and the height above the sphere. */
export function fromSphere(p) {
  const R = TITAN_R
  const y = p[1] + R
  const r = Math.hypot(p[0], y, p[2])
  return { x: (p[0] * R) / y, z: (p[2] * R) / y, h: r - R }
}
const Y = new Vector3(0, 1, 0),
  upV = new Vector3()
/** The rotation from frame +y to the sphere's up under Drift's local (x, z). */
export function tiltAt(x, z, out = new Quaternion()) {
  return out.setFromUnitVectors(Y, upV.set(x, TITAN_R, z).normalize())
}

const LEAF = 832 // 32 Drift blocks of 26 m: the leaves sample Drift's own corner lattice
const SEG = 32

/** Vertex colour of Titan ground (linear RGB) from height, water, dryness and elevation. */
export function titanGround(H, W, dry, elev, slope, out = [0, 0, 0]) {
  if (W > H + 0.05) {
    // liquid methane and ethane: near black, a little brown and blue
    out[0] = 0.028
    out[1] = 0.03
    out[2] = 0.034
    return out
  }
  const s = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
  }
  // tholin sand (dry, low), ice rock (high), dark organic mud (wet), city floor near 0
  const sand = [0.34, 0.17, 0.075],
    mud = [0.1, 0.075, 0.05],
    ice = [0.45, 0.4, 0.36],
    rock = [0.2, 0.15, 0.12]
  const wet = 1 - s(0.36, 0.58, dry)
  const high = s(60, 420, H)
  for (let i = 0; i < 3; i++) {
    let c = sand[i] + (mud[i] - sand[i]) * wet
    c = c + (rock[i] - c) * Math.min(1, slope * 1.6)
    c = c + (ice[i] - c) * high * (0.4 + 0.6 * s(0.58, 0.7, elev))
    out[i] = c
  }
  return out
}

/**
 * Drift's liquid colour (scene.wgsl terrainSurf, linear RGB) into out at o: deep near-black over 14 m of depth from
 * a brown shallow; teal in the deserts' oases, murkier in swamps. t: terrainAt [ground, water, dryness, elevation].
 */
export function liquidColour(gen, t, out, o = 0) {
  const depth = t[1] - t[0]
  const w = gen.biomeW(t[2], t[3])
  const swampy = w.swp * w.mid
  let deep = [0.006, 0.005, 0.004],
    shallow = [0.09, 0.055, 0.025]
  if (w.des > 0.3) (deep = [0.01, 0.03, 0.03]), (shallow = [0.05, 0.25, 0.22])
  if (swampy > 0.3) (deep = [0.03, 0.022, 0.012]), (shallow = [0.1, 0.07, 0.03])
  const k = Math.min(1, Math.max(0, depth / 14)),
    f = k * k * (3 - 2 * k)
  for (let i = 0; i < 3; i++) out[o + i] = shallow[i] + (deep[i] - shallow[i]) * f
  return out
}

/**
 * gen: a Drift generator (createDriftGen()). Options: radius (m) of the
 * covered square's half side, maxSSE (px), governor (its terrain pool),
 * material, onChange.
 */
export function createTitanTerrain(gen, { root: rootSize = LEAF * 32, maxSSE = 4, governor = null, material = null, liquid = null, onChange = () => {}, budgetMs = 4, name = 'Titan terrain' } = {}) {
  const group = new Group()
  group.name = name
  const mat = material ?? new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, name: 'titan terrain' })
  // The lakes and seas: Drift's liquid surface (scene.wgsl terrainSurf: near-black glass, rough 0.004, a strong
  // Fresnel reflection) as their own mesh over the same vertices; the ground mesh leaves those triangles out.
  const liquidMat = liquid ?? new MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0, name: 'titan liquid' })
  const nodes = new Map()
  const pool = governor?.pool('titan-terrain', { kind: 'geometry' }) ?? null
  const stats = { drawn: 0, meshes: 0, built: 0, pending: 0, vertices: 0, triangles: 0, maxLevel: 0, buildMs: 0 }
  let resident = 0,
    bytes = 0,
    disposed = false
  const half = rootSize / 2
  const maxLevel = Math.round(Math.log2(rootSize / LEAF))
  // Drift's drawn surface: the bilinear surface between 26 m block corners (terrSurfAt), and water.
  const sample = (x, z) => gen.terrainAt(x, z)
  const surface = (x, z) => gen.terrSurfAt(x, z)
  const nrmV = new Vector3(),
    tq = new Quaternion()

  function node(L, i, j) {
    const k = L + '/' + i + '/' + j
    let n = nodes.get(k)
    if (!n) {
      const size = rootSize / 2 ** L
      const x0 = -half + i * size,
        z0 = -half + j * size
      n = { k, L, i, j, size, x0, z0, cx: x0 + size / 2, cz: z0 + size / 2, mesh: null, used: -1, err: null }
      nodes.set(k, n)
    }
    return n
  }

  // A patch's drawn height at (x, z): the leaves sit on Drift's 26 m corners, where its surface is
  // max(ground, water) exactly; coarser patches take the bilinear surface.
  function patchHeight(n, x, z, t = null) {
    if (n.L === maxLevel) {
      t ??= sample(x, z)
      return Math.max(t[0], t[1], 0)
    }
    return Math.max(surface(x, z), 0)
  }

  function build(n) {
    const t0 = performance.now()
    const n1 = SEG + 1,
      grid = n1 * n1,
      nv = grid + 4 * n1
    const pos = new Float32Array(nv * 3),
      nrm = new Float32Array(nv * 3),
      col = new Float32Array(nv * 3)
    const Y = new Float64Array(grid),
      info = new Array(grid)
    const step = n.size / SEG
    // the patch's anchor: its centre on the sphere at the surface height (positions relative to it in doubles)
    const anchor = onSphere(n.cx, n.cz, Math.max(0, surface(n.cx, n.cz)))
    const P = [0, 0, 0]
    for (let j = 0; j <= SEG; j++)
      for (let i = 0; i <= SEG; i++) {
        const x = n.x0 + i * step,
          z = n.z0 + j * step
        const t = sample(x, z)
        const k = j * n1 + i
        Y[k] = patchHeight(n, x, z, t)
        info[k] = t
        onSphere(x, z, Y[k], P)
        pos[3 * k] = P[0] - anchor[0]
        pos[3 * k + 1] = P[1] - anchor[1]
        pos[3 * k + 2] = P[2] - anchor[2]
      }
    const c = [0, 0, 0]
    for (let j = 0; j <= SEG; j++)
      for (let i = 0; i <= SEG; i++) {
        const k = j * n1 + i
        // Centred differences everywhere: on an edge the height one step outside the patch, from the same
        // surface, so two neighbouring patches share the edge's normal and slope colour (one-sided differences
        // drew a shading seam on every patch edge, plainest at x = 0 where the root's halves meet).
        const px = n.x0 + i * step,
          pz = n.z0 + j * step
        const xl = i > 0 ? Y[j * n1 + i - 1] : patchHeight(n, px - step, pz),
          xr = i < SEG ? Y[j * n1 + i + 1] : patchHeight(n, px + step, pz)
        const zu = j > 0 ? Y[(j - 1) * n1 + i] : patchHeight(n, px, pz - step),
          zd = j < SEG ? Y[(j + 1) * n1 + i] : patchHeight(n, px, pz + step)
        const dx = (xr - xl) / (2 * step),
          dz = (zd - zu) / (2 * step)
        // the slope's normal in the tangent plane, turned to the sphere's up there
        const l = Math.hypot(dx, 1, dz)
        nrmV.set(-dx / l, 1 / l, -dz / l).applyQuaternion(tiltAt(n.x0 + i * step, n.z0 + j * step, tq))
        nrm[3 * k] = nrmV.x
        nrm[3 * k + 1] = nrmV.y
        nrm[3 * k + 2] = nrmV.z
        const t = info[k]
        titanGround(t[0], t[1], t[2], t[3], Math.hypot(dx, dz), c)
        // The city floor: Drift's paving (scene.wgsl: 0.23, 0.22, 0.21) and its dark roads (0.032) a quarter of each
        // 26 m lot, as their mean; it was 0.085, which left the market's street near black by day.
        const x = n.x0 + i * step,
          z = n.z0 + j * step
        const city = gen.citySdf(x, z)
        if (city < 30) {
          const f = Math.min(1, Math.max(0, (30 - city) / 60))
          for (let q = 0; q < 3; q++) c[q] += ([0.18, 0.17, 0.16][q] - c[q]) * f
        }
        col.set(c, 3 * k)
      }
    // Skirts: the four edges again, 2 % of the patch lower.
    const skirt = Math.min(400, 6 + n.size * 0.02)
    const edges = [(q) => q, (q) => SEG * n1 + q, (q) => q * n1, (q) => q * n1 + SEG]
    edges.forEach((top, side) => {
      for (let q = 0; q <= SEG; q++) {
        const k = grid + side * n1 + q,
          t = top(q)
        // down the sphere's radius under the edge vertex
        const ex = n.x0 + (t % n1) * step,
          ez = n.z0 + Math.floor(t / n1) * step
        onSphere(ex, ez, Y[t] - skirt, P)
        pos.set([P[0] - anchor[0], P[1] - anchor[1], P[2] - anchor[2]], 3 * k)
        nrm.set(nrm.subarray(3 * t, 3 * t + 3), 3 * k)
        col.set(col.subarray(3 * t, 3 * t + 3), 3 * k)
      }
    })
    const idx = [],
      wetIdx = []
    // a vertex under liquid (Drift: water above the ground by more than 1 cm) and its liquid colour
    const wet = new Uint8Array(grid)
    let lcol = null
    for (let k = 0; k < grid; k++) {
      const t = info[k]
      if (t[1] > t[0] + 0.01) {
        wet[k] = 1
        lcol ??= new Float32Array(nv * 3)
        liquidColour(gen, t, lcol, 3 * k)
      }
    }
    for (let j = 0; j < SEG; j++)
      for (let i = 0; i < SEG; i++) {
        const a = j * n1 + i,
          b = a + 1,
          d = a + n1,
          e = d + 1
        ;(wet[a] && wet[d] && wet[b] ? wetIdx : idx).push(a, d, b)
        ;(wet[b] && wet[d] && wet[e] ? wetIdx : idx).push(b, d, e)
      }
    const wind = [false, true, true, false]
    edges.forEach((top, side) => {
      for (let q = 0; q < SEG; q++) {
        const a = top(q),
          b = top(q + 1),
          sa = grid + side * n1 + q,
          sb = sa + 1
        if (wind[side]) idx.push(a, b, sa, b, sb, sa)
        else idx.push(a, sa, b, b, sa, sb)
      }
    })
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(pos, 3))
    g.setAttribute('normal', new BufferAttribute(nrm, 3))
    g.setAttribute('color', new BufferAttribute(col, 3))
    g.setIndex(new BufferAttribute(new Uint32Array(idx), 1))
    g.computeBoundingSphere()
    const mesh = new Mesh(g, mat)
    mesh.name = 'Titan terrain ' + n.k
    mesh.position.fromArray(anchor)
    mesh.renderOrder = -3
    mesh.userData.reflect = false
    if (wetIdx.length) {
      // the liquid: the same positions and normals, its own colours and triangles
      const lg = new BufferGeometry()
      lg.setAttribute('position', g.attributes.position)
      lg.setAttribute('normal', g.attributes.normal)
      lg.setAttribute('color', new BufferAttribute(lcol, 3))
      lg.setIndex(new BufferAttribute(new Uint32Array(wetIdx), 1))
      lg.boundingSphere = g.boundingSphere
      const lm = new Mesh(lg, liquidMat)
      lm.name = 'Titan liquid ' + n.k
      lm.renderOrder = -3
      lm.userData.reflect = false
      lm.userData.liquid = true
      mesh.add(lm)
    }
    n.mesh = mesh
    n.verts = nv
    n.tris = (idx.length + wetIdx.length) / 3
    n.wet = wetIdx.length / 3
    n.bytes = pos.byteLength * 3 + (idx.length + wetIdx.length) * 4 + (lcol ? lcol.byteLength : 0)
    n.ymin = anchor[1] - skirt
    resident += nv
    bytes += n.bytes
    group.add(mesh)
    stats.built++
    stats.buildMs += performance.now() - t0
    return mesh
  }

  function release(n) {
    if (!n.mesh) return
    n.mesh.removeFromParent()
    n.mesh.geometry.dispose()
    for (const c of n.mesh.children) c.geometry?.dispose()
    n.mesh = null
    resident -= n.verts
    bytes -= n.bytes
  }

  // A node's error: the relief its spacing cannot hold, estimated from the
  // spread of heights at the children's extra samples (computed once).
  function errorOf(n) {
    if (n.L >= maxLevel) return 0
    if (n.err == null) {
      const s = n.size / SEG
      let worst = 0
      for (let k = 0; k < 64; k++) {
        const u = ((k % 8) + 0.5) / 8,
          v = (Math.floor(k / 8) + 0.5) / 8
        const x = n.x0 + u * n.size,
          z = n.z0 + v * n.size
        // the coarse grid's bilinear value against the surface between its posts
        const gx = Math.floor((x - n.x0) / s),
          gz = Math.floor((z - n.z0) / s)
        const xa = n.x0 + gx * s,
          za = n.z0 + gz * s
        const fx = (x - xa) / s,
          fz = (z - za) / s
        const a = surface(xa, za),
          b = surface(xa + s, za),
          c = surface(xa, za + s),
          d = surface(xa + s, za + s)
        const lerp = (a + (b - a) * fx) * (1 - fz) + (c + (d - c) * fx) * fz
        worst = Math.max(worst, Math.abs(surface(x, z) - lerp))
      }
      n.err = Math.max(worst, (s * s) / (8 * TITAN_R), 0.002 * s)
    }
    return n.err
  }

  let frameNo = 0
  /** Choose patches for an eye (frame metres) and K = viewport height / (2 tan(fov / 2)). */
  function update(eye, K) {
    if (disposed) return []
    frameNo++
    // the governor's tier and quality step scale the error allowed (quest: 2 x, docs/titan-world-20261214.md section 8)
    const sseMax = maxSSE * (governor?.sseScale?.() ?? 1)
    const drawn = []
    const visit = (n) => {
      const dx = Math.max(0, Math.abs(eye[0] - n.cx) - n.size / 2),
        dz = Math.max(0, Math.abs(eye[2] - n.cz) - n.size / 2)
      const d = Math.max(1, Math.hypot(dx, dz, Math.max(0, eye[1] - 600)))
      const sse = (errorOf(n) * K) / d
      if (n.L < maxLevel && (sse > sseMax || d < n.size * 0.6))
        for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) visit(node(n.L + 1, 2 * n.i + a, 2 * n.j + b))
      else {
        n.used = frameNo
        drawn.push(n)
      }
    }
    visit(node(0, 0, 0))
    let change = false
    // Build the missing patches nearest first within budgetMs (at least one), so a jump spreads its patches over
    // frames (docs/titan-world-20261214.md, section 8). A patch not built yet is covered by its built children or
    // else by its nearest built ancestor (which then stands in for its whole subtree); with neither it is built now.
    const t0 = performance.now()
    const dist = (n) => Math.hypot(Math.max(0, Math.abs(eye[0] - n.cx) - n.size / 2), Math.max(0, Math.abs(eye[2] - n.cz) - n.size / 2))
    const missing = drawn.filter((n) => !n.mesh).sort((a, b) => dist(a) - dist(b))
    let builtNow = 0
    for (const n of missing) {
      if (builtNow && performance.now() - t0 >= budgetMs) break
      build(n)
      builtNow++
      change = true
    }
    const below = (n) => {
      if (n.mesh) return [n]
      if (n.L >= maxLevel) return null
      const out = []
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const c = nodes.get(n.L + 1 + '/' + (2 * n.i + a) + '/' + (2 * n.j + b))
        const r = c ? below(c) : null
        if (!r) return null
        out.push(...r)
      }
      return out
    }
    const parentOf = (n) => (n.L ? nodes.get(n.L - 1 + '/' + (n.i >> 1) + '/' + (n.j >> 1)) : null)
    let pending = 0
    const stand = new Set()
    const shownList = []
    for (const n of drawn) {
      if (n.mesh) {
        shownList.push(n)
        continue
      }
      pending++
      const r = below(n)
      if (r) {
        shownList.push(...r)
        continue
      }
      let a = parentOf(n)
      while (a && !a.mesh) a = parentOf(a)
      if (a) stand.add(a)
      else (build(n), shownList.push(n), (change = true), pending--)
    }
    const under = (n) => {
      for (let a = parentOf(n); a; a = parentOf(a)) if (stand.has(a)) return true
      return false
    }
    const shown = new Set([...shownList.filter((n) => !under(n)), ...stand])
    for (const n of shown) n.used = frameNo
    stats.pending = pending
    for (const n of nodes.values())
      if (n.mesh) {
        const v = shown.has(n)
        if (n.mesh.visible !== v) (n.mesh.visible = v), (change = true)
        if (!v && frameNo - n.used > 240) release(n)
      }
    const list = [...shown]
    stats.drawn = list.length
    stats.meshes = [...nodes.values()].filter((n) => n.mesh).length
    stats.vertices = list.reduce((s, n) => s + n.verts, 0)
    stats.triangles = list.reduce((s, n) => s + n.tris, 0)
    stats.liquid = list.reduce((s, n) => s + (n.wet ?? 0), 0)
    stats.maxLevel = list.reduce((m, n) => Math.max(m, n.L), 0)
    pool?.report({ bytes, vertices: resident })
    if (change) onChange()
    return list
  }

  /** Height (metres above the sphere) of Drift's drawn surface under local x, z. */
  const heightAt = (x, z) => Math.max(0, surface(x, z))
  /** Ground (frame y, metres, on the sphere) under local x, z: Drift's drawn surface. */
  const groundAt = (x, z) => onSphere(x, z, heightAt(x, z))[1]

  return {
    root: group,
    update,
    groundAt,
    heightAt,
    stats,
    get resident() {
      return resident
    },
    dispose() {
      disposed = true
      for (const n of nodes.values()) release(n)
      pool?.dispose()
    },
  }
}
