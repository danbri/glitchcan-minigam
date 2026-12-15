// The terrain layer: a height pyramid of patches in the geodetic quadtree
// (WorldCRS84Quad, the tile scheme of the height data), chosen by screen-space
// error, placed in any local frame of geo-frame.js (ENU or the Docklands model
// frame) with the Earth's curvature computed in doubles, skirts to hide the
// cracks between levels, memory and vertices under the governor (governor.js),
// and groundAt(x, z) that answers from the same data as the drawn ground.
// After londat docklands/globe/terrain.js (patches, skirts, SSE) and
// docklands/globe/base-tiles.js (height tiles); independent of the camera and
// of the origin: patches are meshes in frame metres, each placed at its own
// centre (float32 offsets from a double-precision centre).
// With `globe: true` the pyramid covers the whole body from level 2 down, so
// the layer draws the Earth as a globe from orbit and the same patches at
// street level (docs/globe-frame-20261214.md).
// Design, measurements and limits: docs/terrain-20261214.md.
import { BufferAttribute, BufferGeometry, Group, Mesh, MeshStandardMaterial } from 'three'
import { tileAt, tileBounds, tileHeight } from './terrain-dem.js'
import { createGovernor } from './governor.js'

const A = 6378137,
  F = 1 / 298.257223563
const E2 = F * (2 - F),
  B = A * (1 - F),
  EP2 = (A * A - B * B) / (B * B)
const R2D = 180 / Math.PI
const horizon = (h) => Math.sqrt(Math.max(0, h) * (2 * A + Math.max(0, h)))

/** ECEF metres -> [lon, lat (degrees), h (metres above the ellipsoid)] (Bowring, then one refinement). */
export function ecefToGeodetic([X, Y, Z]) {
  const p = Math.hypot(X, Y)
  const lon = Math.atan2(Y, X)
  const th = Math.atan2(Z * A, p * B)
  let lat = Math.atan2(Z + EP2 * B * Math.sin(th) ** 3, p - E2 * A * Math.cos(th) ** 3)
  for (let k = 0; k < 2; k++) {
    const N = A / Math.sqrt(1 - E2 * Math.sin(lat) ** 2)
    const h = p / Math.cos(lat) - N
    lat = Math.atan2(Z, p * (1 - (E2 * N) / (N + h)))
  }
  const N = A / Math.sqrt(1 - E2 * Math.sin(lat) ** 2)
  const h = Math.abs(lat) < 1.5 ? p / Math.cos(lat) - N : Z / Math.sin(lat) - N * (1 - E2)
  return [lon * R2D, lat * R2D, h]
}

/**
 * Local frame point -> geodetic, through the inverse of frame.matrix(). The
 * model frame's x and z rows carry the grid's scale factor (a^2 + b^2 is not
 * 1), so the full 3 x 3 inverse is used, not the transpose.
 */
const inverses = new WeakMap()
export function localToGeodetic(frame, [x, y, z]) {
  let inv = inverses.get(frame)
  if (!inv) {
    const m = frame.matrix()
    // Rows r_i = (m[i], m[4 + i], m[8 + i]) map ECEF to local axis i.
    const r = [0, 1, 2].map((i) => [m[i], m[4 + i], m[8 + i]])
    const cross = (p, q) => [
      p[1] * q[2] - p[2] * q[1],
      p[2] * q[0] - p[0] * q[2],
      p[0] * q[1] - p[1] * q[0],
    ]
    const c0 = cross(r[1], r[2]),
      c1 = cross(r[2], r[0]),
      c2 = cross(r[0], r[1])
    const det = r[0][0] * c0[0] + r[0][1] * c0[1] + r[0][2] * c0[2]
    // Inverse: columns c0, c1, c2 over det.
    inv = { c: [c0, c1, c2].map((c) => c.map((v) => v / det)), t: [m[12], m[13], m[14]] }
    if (typeof frame === 'object') inverses.set(frame, inv)
  }
  const d = [x - inv.t[0], y - inv.t[1], z - inv.t[2]]
  const [c0, c1, c2] = inv.c
  return ecefToGeodetic([0, 1, 2].map((k) => c0[k] * d[0] + c1[k] * d[1] + c2[k] * d[2]))
}

// Linear colours by height above the geoid and slope (no land cover yet: a stated simplification).
function groundColour(H, slope, out, k) {
  const t = Math.min(1, Math.max(0, H / 120))
  let r = 0.085 + 0.05 * t,
    g = 0.105 + 0.035 * t,
    b = 0.07 + 0.02 * t
  if (H <= 0.5) {
    // Box means at or under the geoid: river, marsh or the sea.
    r = 0.06
    g = 0.085
    b = 0.1
  }
  const rock = Math.min(1, Math.max(0, (slope - 0.25) * 3))
  out[k] = r + (0.16 - r) * rock
  out[k + 1] = g + (0.15 - g) * rock
  out[k + 2] = b + (0.13 - b) * rock
}

/**
 * Ground cover of a height region (its base.json `cover`, scripts/build-dem-region.mjs): `volcanic` is bare scoria
 * and ash above `bare_above_m` (dark, browner on steep slopes where scoria lies loose, a little lighter on gentle
 * ash flats), blended into groundColour over the 120 m below it, and fresh dark ash round the vents (`vents`:
 * { lon, lat, radius_m }, the openings of placed caves), darkest at the rim. Linear albedo, a judgement from
 * photographs of Stromboli's summit, not a measurement.
 */
export function coverColour(cover, H, slope, lon, lat, vents, out, k) {
  groundColour(H, slope, out, k)
  const bare = Math.min(1, Math.max(0, (H - cover.bare_above_m + 120) / 120))
  if (!(bare > 0)) return
  const steep = Math.min(1, Math.max(0, (slope - 0.3) * 2))
  let r = 0.1 - 0.02 * steep,
    g = 0.092 - 0.03 * steep,
    b = 0.085 - 0.035 * steep
  for (const v of vents ?? []) {
    const d = Math.hypot((lon - v.lon) * Math.cos(v.lat * (Math.PI / 180)) * 111320, (lat - v.lat) * 110574)
    const ash = Math.min(1, Math.max(0, (v.radius_m * 4 - d) / (v.radius_m * 3)))
    r += (0.055 - r) * ash
    g += (0.046 - g) * ash
    b += (0.043 - b) * ash
  }
  out[k] += (r - out[k]) * bare
  out[k + 1] += (g - out[k + 1]) * bare
  out[k + 2] += (b - out[k + 2]) * bare
}

/**
 * Pure patch geometry: `seg` x `seg` cells over the tile's bounds plus four
 * skirts. heightAt(lon, lat) -> metres above the geoid; geoid(lon, lat) ->
 * metres; positions are float32 offsets from `centre` (frame metres, doubles).
 * hole: { x0, x1, z0, z1, y } a frame rectangle another layer draws: vertices
 * inside it drop to hole.y and triangles wholly inside are left out. With
 * hole.band, only points within that many metres of the frame's y = 0 count
 * (on a globe the far side of the body passes under the same x, z).
 * cover: a region's ground cover (coverColour) for this patch, or null; vents: discs it darkens.
 * wetLevel: a water plane's frame y; the result's `wet` lists frame boxes
 * [x0, z0, x1, z1] (runs of cells along a row) of the drawn cells with a
 * corner under it (where the water plane may show through), or null.
 */
export function patchGeometry({ bounds, seg = 32, frame, heightAt, geoid, skirt = 10, hole = null, wetLevel = null, openings = null, cover = null, vents = null }) {
  const [w, s, e, n] = bounds
  const n1 = seg + 1,
    grid = n1 * n1,
    nv = grid + 4 * n1
  const cl = (w + e) / 2,
    cb = (s + n) / 2
  const centre = frame.toLocal(cl, cb, heightAt(cl, cb) + geoid(cl, cb))
  const P = new Float64Array(nv * 3),
    H = new Float32Array(nv),
    inside = new Uint8Array(nv),
    open = openings?.length ? new Uint8Array(nv) : null
  // openings: geodetic discs { lon, lat, radius_m } where the ground is open (a way down into a placed scene below
  // the terrain): every triangle with a corner inside is left out, so the opening is at least the disc.
  const inOpening = (lon, lat) =>
    openings.some((o) => Math.hypot((lon - o.lon) * Math.cos(o.lat * (Math.PI / 180)) * 111320, (lat - o.lat) * 110574) < o.radius_m)
  const inHole = (p) =>
    hole && p[0] > hole.x0 && p[0] < hole.x1 && p[2] > hole.z0 && p[2] < hole.z1 && !(Math.abs(p[1]) > hole.band)
  let yMin = Infinity,
    yMax = -Infinity
  const put = (k, lon, lat, drop) => {
    const h = heightAt(lon, lat)
    const p = frame.toLocal(lon, lat, h + geoid(lon, lat))
    if (inHole(p)) {
      p[1] = hole.y
      inside[k] = 1
    }
    if (open && inOpening(lon, lat)) open[k] = 1
    p[1] -= drop
    P[3 * k] = p[0]
    P[3 * k + 1] = p[1]
    P[3 * k + 2] = p[2]
    H[k] = h
    yMin = Math.min(yMin, p[1])
    yMax = Math.max(yMax, p[1])
  }
  for (let j = 0; j <= seg; j++)
    for (let i = 0; i <= seg; i++) put(j * n1 + i, w + ((e - w) * i) / seg, n - ((n - s) * j) / seg, 0)
  // Skirts: north, south, west, east edges again, dropped by `skirt` metres.
  const edges = [(q) => q, (q) => seg * n1 + q, (q) => q * n1, (q) => q * n1 + seg]
  edges.forEach((top, side) => {
    for (let q = 0; q <= seg; q++) {
      const k = grid + side * n1 + q,
        t = top(q)
      for (let c = 0; c < 3; c++) P[3 * k + c] = P[3 * t + c]
      P[3 * k + 1] -= skirt
      H[k] = H[t]
      inside[k] = inside[t]
      if (open) open[k] = open[t]
    }
  })
  // Cells drawn with a corner under the water plane (a corner dropped into the
  // hole counts: the cell dips there), as boxes of runs along each row.
  let wet = null
  if (wetLevel != null)
    for (let j = 0; j < seg; j++) {
      let box = null
      for (let i = 0; i <= seg; i++) {
        const ks = i < seg ? [j * n1 + i, j * n1 + i + 1, (j + 1) * n1 + i, (j + 1) * n1 + i + 1] : null
        const isWet = ks && !ks.every((k) => inside[k]) && ks.some((k) => P[3 * k + 1] < wetLevel)
        if (isWet) {
          box ??= [Infinity, Infinity, -Infinity, -Infinity]
          for (const k of ks) {
            box[0] = Math.min(box[0], P[3 * k])
            box[1] = Math.min(box[1], P[3 * k + 2])
            box[2] = Math.max(box[2], P[3 * k])
            box[3] = Math.max(box[3], P[3 * k + 2])
          }
        } else if (box) {
          ;(wet ??= []).push(box)
          box = null
        }
      }
    }
  const pos = new Float32Array(nv * 3)
  for (let k = 0; k < nv; k++) for (let c = 0; c < 3; c++) pos[3 * k + c] = P[3 * k + c] - centre[c]
  // Up of the ellipsoid in the frame: the normal where the grid has none (a pole row).
  const upAt = (lon, lat) => {
    const a = frame.toLocal(lon, lat, 0),
      b = frame.toLocal(lon, lat, 1000)
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = Math.hypot(d[0], d[1], d[2])
    return [d[0] / l, d[1] / l, d[2] / l]
  }
  // Normals from the grid (central differences in frame metres; one-sided at edges).
  const nrm = new Float32Array(nv * 3),
    col = new Float32Array(nv * 3)
  const id = (i, j) => Math.min(seg, Math.max(0, j)) * n1 + Math.min(seg, Math.max(0, i))
  for (let j = 0; j <= seg; j++)
    for (let i = 0; i <= seg; i++) {
      const a = id(i + 1, j),
        b = id(i - 1, j),
        c = id(i, j + 1),
        d = id(i, j - 1)
      const ux = P[3 * a] - P[3 * b],
        uy = P[3 * a + 1] - P[3 * b + 1],
        uz = P[3 * a + 2] - P[3 * b + 2]
      const vx = P[3 * c] - P[3 * d],
        vy = P[3 * c + 1] - P[3 * d + 1],
        vz = P[3 * c + 2] - P[3 * d + 2]
      // i runs east, j runs south: up = v x u.
      let nx = vy * uz - vz * uy,
        ny = vz * ux - vx * uz,
        nz = vx * uy - vy * ux
      const l = Math.hypot(nx, ny, nz)
      if (l > 1e-9 * (Math.hypot(ux, uy, uz) * Math.hypot(vx, vy, vz) + 1e-30)) {
        nx /= l
        ny /= l
        nz /= l
      } else [nx, ny, nz] = upAt(w + ((e - w) * i) / seg, n - ((n - s) * j) / seg)
      const k = j * n1 + i
      nrm.set([nx, ny, nz], 3 * k)
      const slope = Math.sqrt(Math.max(0, 1 - ny * ny)) / Math.max(0.05, ny)
      if (cover) coverColour(cover, H[k], slope, w + ((e - w) * i) / seg, n - ((n - s) * j) / seg, vents, col, 3 * k)
      else groundColour(H[k], slope, col, 3 * k)
    }
  edges.forEach((top, side) => {
    for (let q = 0; q <= seg; q++) {
      const k = grid + side * n1 + q,
        t = top(q)
      for (let c = 0; c < 3; c++) {
        nrm[3 * k + c] = nrm[3 * t + c]
        col[3 * k + c] = col[3 * t + c]
      }
    }
  })
  const index = []
  const tri = (a, b, c) => {
    if (open && (open[a] || open[b] || open[c])) return
    if (!(inside[a] && inside[b] && inside[c])) index.push(a, b, c)
  }
  for (let j = 0; j < seg; j++)
    for (let i = 0; i < seg; i++) {
      const a = j * n1 + i,
        b = a + 1,
        c = a + n1,
        d = c + 1
      tri(a, c, b)
      tri(b, c, d)
    }
  edges.forEach((top, side) => {
    const base = grid + side * n1
    for (let q = 0; q < seg; q++) {
      const a = top(q),
        b = top(q + 1),
        c = base + q,
        d = base + q + 1
      // Both windings: a skirt is seen from either side.
      tri(a, c, b)
      tri(b, c, d)
      tri(a, b, c)
      tri(b, d, c)
    }
  })
  return {
    position: pos,
    normal: nrm,
    color: col,
    index: Uint32Array.from(index),
    centre,
    yMin,
    yMax,
    wet,
    vertices: nv,
  }
}

// Draw batch chunk level (docs/draw-calls-20261214.md, section 8).
export const CHUNK_LEVEL = 8
/** Metres from the eye within which the patches over an opening are refined to its fine_level. */
export const FINE_REACH = 2500

/**
 * options:
 *   frame      a geo-frame.js localFrame (ENU or a model frame); positions in its metres
 *   source     a terrain-dem.js worldBaseSource
 *   geoid      (lon, lat) -> metres (terrain-dem.js geoidSampler)
 *   maxSSE     pixels of geometric error before a patch is replaced by its four children
 *   maxVertices resident vertex budget of the terrain (or of `budget`, when shared)
 *   budget     optional shared budget (vertex-budget.js); the terrain reports to its pool "terrain"
 *   governor   optional memory governor (governor.js; pool "terrain", kind geometry); in place of budget
 *   radius     metres from the eye beyond which no patch is drawn
 *   rootLevel  quadtree level of the roots (tiles of 180 / 2^level degrees)
 *   chunkLevel draw batch chunks (mesh-batch.js): the patches under one tile of this level
 *   hole       { x0, x1, z0, z1, y, ground } a frame rectangle drawn by another layer (ground: its ground height)
 *   openings   [{ lon, lat, radius_m, min_level, fine_level }] geodetic discs left open (no triangle with a corner
 *              inside) in patches of min_level or finer: a way down into content below the ground (a placed scene's
 *              cave); within FINE_REACH of the eye the patches over a disc are refined to fine_level
 *   covers     [{ bounds: [w, s, e, n], ground, bare_above_m }] ground covers of height regions (coverColour)
 *   onChange   called when the drawn set or a patch changes
 *   globe      cover the whole body: roots at `globeLevel`, levels above the
 *              data split by geometry (relief `fallback` and the chord sag),
 *              patches culled beyond the horizon; within `radius` of the eye
 *              every patch is refined to rootLevel or finer, as without it
 *   fallback   (lon, lat) -> metres above the geoid where no data tile is loaded (default 0)
 *   wetLevel   a water plane's frame y: waterBoxes() gives where it shows through the drawn patches
 */
export function createTerrain({
  frame,
  source,
  geoid = () => 0,
  maxSSE = 3,
  maxVertices = 300_000,
  budget = null,
  governor = null,
  radius = 45_000,
  rootLevel = 7,
  chunkLevel = CHUNK_LEVEL,
  seg = 32,
  hole = null,
  openings = null,
  covers = null,
  material = null,
  onChange = () => {},
  globe = false,
  globeLevel = 2,
  fallback = () => 0,
  wetLevel = null,
} = {}) {
  const root = new Group()
  root.name = 'Terrain'
  const mat =
    material ??
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, name: 'terrain' })
  const nodes = new Map()
  const gov =
    governor ?? budget?.governor ?? createGovernor({ tier: 'desktop', mem: Infinity, vertices: maxVertices })
  let resident = 0,
    residentBytes = 0,
    frameNo = 0,
    lastEye = [0, 0, 0],
    disposed = false
  // Idle patches for the governor: meshes not drawn in this frame, never one on screen.
  const idle = () => {
    const out = []
    for (const n of nodes.values())
      if (n.mesh && n.used !== frameNo)
        out.push({
          bytes: n.bytes,
          age: frameNo - n.used,
          distance: Math.hypot(lastEye[0] - n.C[0], lastEye[2] - n.C[2]),
          visible: n.mesh.visible,
          free: () => {
            const b = n.bytes
            release(n)
            changed()
            return b
          },
        })
    return out
  }
  // A fifth of the vertex cap is kept for the terrain: other pools cannot fill it (a GUESS of the share; street view settles under 150,000).
  const pool = gov.pool('terrain', {
    kind: 'geometry',
    idle,
    stats: () => ({ patches: stats.meshes }),
    reserve: () => Math.min(150_000, 0.2 * gov.budgets.vertices),
  })
  const tell = () => pool.report({ bytes: residentBytes, vertices: resident })
  const stats = { drawn: 0, meshes: 0, built: 0, evicted: 0, vertices: 0, maxLevel: 0 }
  const changed = () => {
    if (!disposed) onChange()
  }

  function node(L, x, y) {
    const k = L + '/' + x + '/' + y
    let n = nodes.get(k)
    if (!n) {
      const b = tileBounds(L, x, y)
      const cl = (b[0] + b[2]) / 2,
        cb = (b[1] + b[3]) / 2
      const C = frame.toLocal(cl, cb, geoid(cl, cb))
      let r = 0
      for (const lo of [b[0], cl, b[2]])
        for (const la of [b[1], cb, b[3]]) {
          const p = frame.toLocal(lo, la, geoid(lo, la))
          r = Math.max(r, Math.hypot(p[0] - C[0], p[1] - C[1], p[2] - C[2]))
        }
      const spacing = ((((b[3] - b[1]) * Math.PI) / 180) * A) / seg
      n = {
        k,
        L,
        x,
        y,
        b,
        C,
        // Above the data levels on a globe the relief (up to 9 km) is in the bound too.
        r: r + (globe && L < source.minLevel ? 9000 : 400),
        spacing,
        residual: null,
        mesh: null,
        dataL: -2,
        verts: 0,
        bytes: 0,
        used: 0,
      }
      nodes.set(k, n)
    }
    return n
  }

  const kidsOf = (n) => [
    node(n.L + 1, 2 * n.x, 2 * n.y),
    node(n.L + 1, 2 * n.x + 1, 2 * n.y),
    node(n.L + 1, 2 * n.x, 2 * n.y + 1),
    node(n.L + 1, 2 * n.x + 1, 2 * n.y + 1),
  ]
  // A child level only helps where it has data of its own; on a globe, levels
  // above the data split by geometry alone.
  // An opening refines the patches over it to its fine_level, past the data (heights from the deepest tile), so
  // that the hole is about the disc: at level 16 a cell is about 9 by 7 m at Stromboli, where a level-12 cell is
  // 150 m and would open far more than the disc or nothing. Only within FINE_REACH of the eye.
  const overDisc = (n, o) => {
    const dLat = o.radius_m / 110574,
        dLon = o.radius_m / (111320 * Math.cos((o.lat * Math.PI) / 180))
    return o.lon + dLon > n.b[0] && o.lon - dLon < n.b[2] && o.lat + dLat > n.b[1] && o.lat - dLat < n.b[3]
  }
  const fineOver = (n) => !!openings?.some((o) => n.L < (o.fine_level ?? 0) && overDisc(n, o))
  const canSplit = (n) =>
    fineOver(n) ||
    (n.L < source.maxLevel &&
      ((globe && n.L + 1 < source.minLevel) || kidsOf(n).some((k) => source.has(k.L, k.x, k.y))))
  // The tile whose heights a node draws: its own, else the deepest loaded ancestor.
  const dataOf = (n) => source.deepest((n.b[0] + n.b[2]) / 2, (n.b[1] + n.b[3]) / 2, n.L)
  const ownReady = (n) => {
    const s = source.state(n.L, n.x, n.y)
    return s === 'ready' || s === 'none' || s === 'failed'
  }

  // Geometric error of drawing `n` in place of its children: the largest
  // difference between the children's samples and the heights n draws
  // (measured once the children's data are in; an estimate before).
  function errorOf(n) {
    if (!canSplit(n)) return 0
    // Above the data: the chord sag, or what a coarser grid cannot hold of the relief and its colours
    // (a GUESS: 12 % of the spacing, so a patch splits when its vertices are about 25 px apart).
    if (globe && n.L + 1 < source.minLevel) return Math.max(0.12 * n.spacing, (n.spacing * n.spacing) / (8 * A))
    // A chord across a patch cell sags below the curved surface by spacing^2 / 8R.
    if (n.residual != null) return Math.max(n.residual, (n.spacing * n.spacing) / (8 * A))
    const kids = kidsOf(n)
    const settled = (s) => s === 'ready' || s === 'none' || s === 'failed'
    const own = source.state(n.L, n.x, n.y)
    // No requests here: visit() asks for the children only where the estimate calls for them.
    const tiles = kids.map((k) =>
      source.state(k.L, k.x, k.y) === 'ready' ? source.tile(k.L, k.x, k.y) : null,
    )
    if (!settled(own) || !kids.every((k) => settled(source.state(k.L, k.x, k.y))))
      return n.spacing * 0.12
    const parent = dataOf(n)
    let worst = 0
    for (const t of tiles) {
      if (!t) continue
      const d = (t.b[2] - t.b[0]) / 32
      // Every sample: the children's even samples fall on the parent's own posts.
      for (let j = 1; j <= 33; j++)
        for (let i = 1; i <= 33; i++) {
          const lon = t.b[0] + (i - 1) * d,
            lat = t.b[3] - (j - 1) * d
          const hp = parent ? tileHeight(parent.h, parent.b, lon, lat) : globe ? fallback(lon, lat) : 0
          worst = Math.max(worst, Math.abs(t.h[j * 35 + i] - hp))
        }
    }
    n.residual = worst
    return Math.max(worst, (n.spacing * n.spacing) / (8 * A))
  }

  function release(n) {
    if (!n.mesh) return
    n.mesh.removeFromParent()
    n.mesh.geometry.dispose()
    n.mesh = null
    resident -= n.verts
    residentBytes -= n.bytes
    n.verts = n.bytes = 0
    n.dataL = -2
    stats.evicted++
    tell()
  }

  function build(n) {
    const t = dataOf(n)
    const dataL = t ? t.L : -1
    if (n.mesh && n.dataL === dataL) return n.mesh
    const heightAt = t ? (lon, lat) => tileHeight(t.h, t.b, lon, lat) : globe ? fallback : () => 0
    // Openings only in the finest patches (a coarse cell would open far more than the disc).
    const open = openings?.filter((o) => n.L >= (o.min_level ?? 12))
    // A patch past the data (no tile of its own), next to an opening it does not cover (a sibling made by the
    // opening's refinement), has no more to show than its data's cells: draw it with that many (a quarter of the
    // grid a level, at least 4; docs/squibb-chamber-20261215.md, section 5).
    const past = t && !source.has(n.L, n.x, n.y) ? n.L - t.L : 0
    const sibling = (o) => {
      const w = n.b[2] - n.b[0],
        h = n.b[3] - n.b[1]
      return n.L <= (o.fine_level ?? 0) && !overDisc(n, o) && overDisc({ b: [n.b[0] - w, n.b[1] - h, n.b[2] + w, n.b[3] + h] }, o)
    }
    n.seg = past > 0 && openings?.some(sibling) && !openings.some((o) => overDisc(n, o)) ? Math.max(4, seg >> past) : seg
    const g = patchGeometry({
      bounds: n.b,
      seg: n.seg,
      frame,
      heightAt,
      geoid,
      skirt: Math.min(300, 4 + n.spacing * (seg / n.seg) * 0.08),
      hole,
      wetLevel,
      openings: open?.length ? open : null,
      cover: covers?.find((c) => c.ground === 'volcanic' && c.bounds[0] < n.b[2] && c.bounds[2] > n.b[0] && c.bounds[1] < n.b[3] && c.bounds[3] > n.b[1]) ?? null,
      vents: openings,
    })
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(g.position, 3))
    geometry.setAttribute('normal', new BufferAttribute(g.normal, 3))
    geometry.setAttribute('color', new BufferAttribute(g.color, 3))
    geometry.setIndex(new BufferAttribute(g.index, 1))
    geometry.computeBoundingSphere()
    if (n.mesh) {
      n.mesh.geometry.dispose()
      n.mesh.geometry = geometry
    } else {
      n.mesh = new Mesh(geometry, mat)
      n.mesh.name = 'Terrain ' + n.k
      // Draw batch chunk (engine/mesh-batch.js): the ancestor at chunkLevel; a coarser patch spans chunks (null).
      const up = n.L - chunkLevel
      n.mesh.userData.batchChunk = up >= 0 ? chunkLevel + '/' + (n.x >> up) + '/' + (n.y >> up) : null
      // A coarser patch's descendants are in the chunks under it: a change of it takes only those along.
      if (up < 0)
        n.mesh.userData.batchCovers = (key) => {
          const [L, x, y] = key.split('/').map(Number)
          return L === chunkLevel && x >> -up === n.x && y >> -up === n.y
        }
      n.mesh.renderOrder = -3
      root.add(n.mesh)
      resident += g.vertices
      n.verts = g.vertices
      n.bytes = g.position.byteLength + g.normal.byteLength + g.color.byteLength + g.index.byteLength
      residentBytes += n.bytes
      tell()
    }
    n.mesh.position.set(g.centre[0], g.centre[1], g.centre[2])
    n.mesh.updateMatrix()
    n.dataL = dataL
    n.yMin = g.yMin
    n.yMax = g.yMax
    n.wet = g.wet
    stats.built++
    return n.mesh
  }

  /**
   * Choose patches for an eye (frame metres) and K = viewport height / (2 tan(fov / 2)).
   * Returns the drawn nodes (a disjoint cover: a patch is never drawn with its replacement).
   */
  function update(eye, K) {
    if (disposed) return []
    frameNo++
    lastEye = eye
    source.frame()
    const drawn = []
    const [lon, lat, alt] = localToGeodetic(frame, eye)
    // Roots: the level-rootLevel tiles within `radius` of the eye (a box in degrees, then by distance);
    // on a globe, every tile of globeLevel.
    const L0 = globe ? globeLevel : rootLevel
    let x0, x1, y0, y1
    if (globe) {
      ;[x0, y0, x1, y1] = [0, 0, 2 ** (L0 + 1) - 1, 2 ** L0 - 1]
    } else {
      const s = 180 / 2 ** rootLevel
      const dLat = (radius / A) * R2D + s,
        dLon = dLat / Math.max(0.1, Math.cos((lat * Math.PI) / 180))
      ;[x0, y1] = tileAt(rootLevel, lon - dLon, lat - dLat)
      ;[x1, y0] = tileAt(rootLevel, lon + dLon, lat + dLat)
    }
    // On a globe, above 4 km (globe-camera.js GLOBE_FROM), the reach grows with the eye's height
    // to its horizon plus that of a 9 km summit.
    const reach = globe && alt > 4000 ? Math.max(radius, horizon(alt) + horizon(9000)) : radius
    stats.reach = reach
    const gap = (n) =>
      globe
        ? Math.hypot(eye[0] - n.C[0], eye[1] - n.C[1], eye[2] - n.C[2]) - n.r
        : Math.hypot(eye[0] - n.C[0], eye[2] - n.C[2]) - n.r
    const far = (n) => gap(n) > reach
    function visit(n) {
      if (far(n)) return
      const d = Math.max(1, Math.hypot(eye[0] - n.C[0], eye[1] - n.C[1], eye[2] - n.C[2]) - n.r)
      const sse = (errorOf(n) * K) / d
      // On a globe, the levels above rootLevel near the eye always split (the cover of the old roots).
      const near = (globe && n.L < rootLevel && gap(n) < radius) || (gap(n) < FINE_REACH && fineOver(n))
      if ((near || sse > maxSSE * gov.qualityScale()) && canSplit(n)) {
        const kids = kidsOf(n).filter((k) => !far(k))
        // Ask for the children's data; split only when every child can draw at once.
        for (const k of kids) source.tile(k.L, k.x, k.y, changed)
        const ready = kids.every(ownReady)
        if (ready && (kids.every((k) => k.mesh) || pool.room())) {
          for (const k of kids) visit(k)
          return
        }
      }
      if (!ownReady(n)) source.tile(n.L, n.x, n.y, changed)
      if (!dataOf(n) && source.has(n.L, n.x, n.y) && source.state(n.L, n.x, n.y) !== 'failed') return
      n.used = frameNo
      drawn.push(n)
    }
    for (let x = x0; x <= x1; x++)
      for (let y = y0; y <= y1; y++) {
        const r = node(L0, x, y)
        if (!ownReady(r)) source.tile(r.L, r.x, r.y, changed)
        visit(r)
      }
    let change = false
    for (const n of drawn) {
      const before = n.mesh?.geometry
      build(n)
      if (n.mesh.geometry !== before) change = true
    }
    const shown = new Set(drawn)
    for (const n of nodes.values())
      if (n.mesh) {
        const v = shown.has(n)
        if (n.mesh.visible !== v) {
          n.mesh.visible = v
          change = true
        }
      }
    tell()
    gov.enforce()
    // Forget bookkeeping for nodes unused for a long time (no meshes).
    if (nodes.size > 6000)
      for (const [k, n] of nodes) if (!n.mesh && frameNo - n.used > 600) nodes.delete(k)
    stats.drawn = drawn.length
    stats.meshes = [...nodes.values()].filter((n) => n.mesh).length
    stats.vertices = resident
    stats.maxLevel = drawn.reduce((m, n) => Math.max(m, n.L), 0)
    if (change) changed()
    return drawn
  }

  /** Metres above the geoid at lon, lat from the finest loaded data. */
  const heightAt = (lon, lat) => source.height(lon, lat)

  /**
   * Ground height (frame y, metres) under frame x, z: the finest loaded data,
   * the geoid and the Earth's curvature; inside `hole`, hole.ground.
   */
  function groundAt(x, z) {
    if (hole && x > hole.x0 && x < hole.x1 && z > hole.z0 && z < hole.z1) return hole.ground ?? hole.y
    // Fixed point: the frame point (x, y, z) whose geodetic height is the ground's.
    let y = 0
    for (let k = 0; k < 6; k++) {
      const [lon, lat] = localToGeodetic(frame, [x, y, z])
      const q = frame.toLocal(lon, lat, heightAt(lon, lat) + geoid(lon, lat))[1]
      if (Math.abs(q - y) < 1e-5) return q
      y = q
    }
    return y
  }

  /** The drawn surface's height at frame x, z (triangle of the drawn patch), or null where none is drawn. */
  function drawnAt(x, z) {
    for (const n of nodes.values()) {
      if (!n.mesh?.visible) continue
      const g = n.mesh.geometry,
        P = g.attributes.position.array,
        I = g.index.array,
        c = n.mesh.position
      const lx = x - c.x,
        lz = z - c.z
      const grid = ((n.seg ?? seg) + 1) * ((n.seg ?? seg) + 1)
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t],
          b = I[t + 1],
          d = I[t + 2]
        if (a >= grid || b >= grid || d >= grid) continue
        const ax = P[3 * a],
          az = P[3 * a + 2],
          bx = P[3 * b],
          bz = P[3 * b + 2],
          dx = P[3 * d],
          dz = P[3 * d + 2]
        const det = (bz - dz) * (ax - dx) + (dx - bx) * (az - dz)
        if (!det) continue
        const u = ((bz - dz) * (lx - dx) + (dx - bx) * (lz - dz)) / det
        const v = ((dz - az) * (lx - dx) + (ax - dx) * (lz - dz)) / det
        const w = 1 - u - v
        if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue
        return c.y + u * P[3 * a + 1] + v * P[3 * b + 1] + w * P[3 * d + 1]
      }
    }
    return null
  }

  function dispose() {
    disposed = true
    for (const n of nodes.values()) release(n)
    pool.dispose()
    source.dispose?.()
    mat.dispose?.()
  }

  /** Load the height tile under lon, lat now (before placing a route or a character). */
  const ensure = (lon, lat) => source.ensure(lon, lat).then(() => changed())

  /**
   * Frame boxes [x0, z0, x1, z1] where the water plane (wetLevel) may show
   * through the terrain: of every resident patch, not only the drawn ones (a
   * draw batch may still show an earlier choice; mesh-batch.js).
   */
  const waterBoxes = () => {
    const out = []
    for (const n of nodes.values()) if (n.mesh && n.wet) for (const b of n.wet) out.push(b)
    return out
  }

  return { root, update, groundAt, drawnAt, heightAt, ensure, dispose, stats, nodes, source, governor: gov, waterBoxes }
}
